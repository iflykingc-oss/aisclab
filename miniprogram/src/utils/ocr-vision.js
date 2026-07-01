/**
 * @deprecated Use src/utils/ocr-cloud.js (recognizeProductFromCloud) instead.
 * This file called DashScope directly from the client, exposing the API key in the bundle.
 * It is kept for reference only and should not be imported in new code.
 */
const DASHSCOPE_BASE = 'https://dashscope.aliyuncs.com/compatible-mode/v1'
function getKey() { return uni.getStorageSync('dashscope_key') || '' }

/**
 * 1+N 智能全量 OCR 识别
 *
 * 通用 (1): name, price, spec, barcode
 * 动态 (N): 根据品类自动识别所有可见字段，全部归入 custom_fields[]
 *
 * 返回结构:
 * {
 *   name: string,
 *   price: number | null,
 *   category: string,
 *   tags: string[],
 *   custom_fields: [{ key: string, value: string }]
 * }
 */
export async function recognizeImage(imageBase64) {
  const key = getKey()
  if (!key) throw new Error('未配置 API Key')

  const systemPrompt = `你是一个专业的商品数字资产识别专家（DAM系统）。
请仔细识别图片中商品的所有可见信息，返回严格的 JSON 格式，不要有任何额外文字。

返回格式：
{
  "name": "商品名称（必填）",
  "price": 价格数字或null,
  "category": "品类（如：饮料、零食、肉类、蔬菜、日化、电子、服装等）",
  "tags": ["分类标签1", "分类标签2"],
  "custom_fields": [
    {"key": "字段名", "value": "字段值"}
  ]
}

custom_fields 规则：
- 通用字段（如果图片可见必须提取）：
  * 规格/净含量（key: "规格"）
  * 条形码（key: "条形码"）
  * 产地/原产地（key: "产地"）
  * 生产日期（key: "生产日期"）
  * 保质期（key: "保质期"）
  * 生产厂家/品牌（key: "品牌"）
  * 执行标准（key: "执行标准"）
- 食品/饮料类额外提取：
  * 配料表（key: "配料"）
  * 营养成分（key: "营养成分"）
  * 过敏原（key: "过敏原"）
  * 储存方式（key: "储存方式"）
  * 食用方法（key: "食用方法"）
- 电器类额外提取：
  * 额定电压（key: "电压"）
  * 额定功率（key: "功率"）
  * 型号（key: "型号"）
  * 认证信息（key: "认证"）
- 服装/纺织品额外提取：
  * 材质/面料（key: "材质"）
  * 洗涤方法（key: "洗涤"）
  * 尺码（key: "尺码"）
- 其他所有可见的商品信息也应尽量提取

只提取图片中实际可见的信息，无法确认的字段不要猜测。只返回 JSON，不要 markdown 代码块。`

  try {
    const res = await new Promise((resolve, reject) => {
      uni.request({
        url: `${DASHSCOPE_BASE}/chat/completions`,
        method: 'POST',
        header: {
          'Authorization': `Bearer ${key}`,
          'Content-Type': 'application/json'
        },
        data: {
          model: 'qwen-vl-max',
          messages: [
            { role: 'system', content: systemPrompt },
            {
              role: 'user',
              content: [
                { type: 'text', text: '请识别这个商品图片上的所有信息，按要求返回 JSON。' },
                { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${imageBase64}` } }
              ]
            }
          ],
          temperature: 0.05,
          max_tokens: 1500
        },
        success: resolve,
        fail: reject
      })
    })

    if (res.statusCode !== 200) throw new Error(`API 错误: ${res.statusCode}`)

    let content = res.data?.choices?.[0]?.message?.content || '{}'
    // Strip markdown code fences if present
    content = content.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim()

    let parsed
    try {
      parsed = JSON.parse(content)
    } catch (parseErr) {
      // Try to extract JSON object from response
      const jsonMatch = content.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        parsed = JSON.parse(jsonMatch[0])
      } else {
        throw new Error('OCR 返回格式异常，无法解析 JSON')
      }
    }

    // Normalize: ensure custom_fields is always an array of {key, value}
    if (!Array.isArray(parsed.custom_fields)) {
      parsed.custom_fields = []
    }
    parsed.custom_fields = parsed.custom_fields.filter(
      cf => cf && cf.key && String(cf.key).trim() && cf.value !== undefined && String(cf.value).trim()
    ).map(cf => ({
      key: String(cf.key).trim(),
      value: String(cf.value).trim()
    }))

    // Ensure tags is array
    if (!Array.isArray(parsed.tags)) {
      parsed.tags = parsed.category ? [parsed.category] : []
    }    return parsed

  } catch (e) {
    console.error('[ocr-vision] 识别失败:', e)
    throw e
  }
}
