/**
 * cloudbase/functions/ocr/index.js
 * ─────────────────────────────────────────────────────────────────────────────
 * OCR 识别云函数 — 调用 DashScope Qwen Vision API 识别商品图片
 *
 * 触发方式: wx.cloud.callFunction({ name: 'ocr', data: { action, data } })
 *
 * Actions:
 *   recognizeImage  — 图片 OCR 识别 → 返回结构化商品信息
 *   batchRecognize  — 批量识别（最多10张）
 */

const cloud = require('wx-server-sdk')
const https = require('https')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

// ─── DashScope OCR ────────────────────────────────────────────────────────────
const DASHSCOPE_MODEL = 'qwen3.5-omni-plus-2026-03-15'
const DASHSCOPE_URL   = 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions'

/**
 * 调用 DashScope VL 模型识别商品图片
 * @param {string} imageUrl  — 图片 URL 或 base64 data URL
 * @param {string} apiKey    — DashScope API Key
 * @returns {Promise<{name, price, tags, custom_fields}>}
 */
async function callDashScopeOCR(imageUrl, apiKey) {
  const prompt = `请识别图片中的商品信息，以JSON格式返回以下字段：
{
  "name": "商品名称（字符串）",
  "price": "价格（数字，无货币符号）",
  "tags": ["标签1", "标签2"],
  "custom_fields": [{"key": "字段名", "value": "字段值"}]
}
只返回 JSON，不要其他文字。如果无法识别某字段，留空或用 null。`

  const body = JSON.stringify({
    model: DASHSCOPE_MODEL,
    messages: [{
      role: 'user',
      content: [
        { type: 'image_url', image_url: { url: imageUrl } },
        { type: 'text',      text: prompt }
      ]
    }],
    max_tokens: 512,
  })

  return new Promise((resolve, reject) => {
    const url = new URL(DASHSCOPE_URL)
    const options = {
      hostname: url.hostname,
      path:     url.pathname,
      method:   'POST',
      headers:  {
        'Content-Type':  'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'Content-Length': Buffer.byteLength(body),
      },
    }
    const req = https.request(options, (res) => {
      let data = ''
      res.on('data', chunk => { data += chunk })
      res.on('end', () => {
        try {
          const json = JSON.parse(data)
          const text = json?.choices?.[0]?.message?.content || '{}'
          // Extract JSON from response
          const match = text.match(/\{[\s\S]*\}/)
          const result = match ? JSON.parse(match[0]) : {}
          resolve({
            name:          result.name || '',
            price:         parseFloat(result.price) || 0,
            tags:          Array.isArray(result.tags) ? result.tags : [],
            custom_fields: Array.isArray(result.custom_fields) ? result.custom_fields : [],
          })
        } catch (e) {
          reject(new Error('Failed to parse DashScope response: ' + e.message))
        }
      })
    })
    req.on('error', reject)
    req.write(body)
    req.end()
  })
}

// ─── Main handler ─────────────────────────────────────────────────────────────
exports.main = async (event, context) => {
  const { action, data = {} } = event
  // API Key from env or settings (passed from client)
  const apiKey = data.apiKey || process.env.DASHSCOPE_API_KEY || ''

  try {
    switch (action) {
      case 'recognizeImage': {
        if (!data.imageUrl) {
          return { code: 400, message: 'imageUrl is required' }
        }
        if (!apiKey) {
          return { code: 401, message: 'DashScope API Key not configured' }
        }
        const result = await callDashScopeOCR(data.imageUrl, apiKey)
        return { code: 0, data: result }
      }

      case 'batchRecognize': {
        if (!Array.isArray(data.imageUrls) || data.imageUrls.length === 0) {
          return { code: 400, message: 'imageUrls array is required' }
        }
        if (!apiKey) {
          return { code: 401, message: 'DashScope API Key not configured' }
        }
        const batch = data.imageUrls.slice(0, 10)
        const results = []
        for (const url of batch) {
          try {
            const r = await callDashScopeOCR(url, apiKey)
            results.push({ ok: true, data: r })
          } catch (e) {
            results.push({ ok: false, error: e.message })
          }
        }
        return { code: 0, data: { results, total: results.length } }
      }

      default:
        return { code: 400, message: `Unknown action: ${action}` }
    }
  } catch (err) {
    console.error('[ocr] error:', err)
    return { code: 500, message: err.message || 'Internal error' }
  }
}
