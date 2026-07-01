/**
 * @deprecated Use src/utils/ocr-cloud.js (recognizeProductFromCloud) instead.
 * This file called DashScope directly from the client, exposing the API key.
 * It is kept for reference only and should not be imported in new code.
 *
 * OCR 识别工具模块 - 真实 Qwen 多模态 API + Mock 降级
 * 
 * 架构：Qwen 多模态 API（主力） → Mock 降级（容错）
 * API Key 从本地存储读取，不硬编码
 */

const DASHSCOPE_BASE = 'https://dashscope.aliyuncs.com/compatible-mode/v1'
const DEFAULT_MODEL = 'qwen3.5-omni-plus-2026-03-15'

/**
 * 从本地存储获取 API Key
 */
function getKey() {
  return uni.getStorageSync('dashscope_key') || ''
}

/**
 * AI 开关状态
 */
function isAIEnabled() {
  return uni.getStorageSync('ai_enabled') !== false
}

/**
 * 将本地图片路径转为 base64
 * @param {string} imagePath - uni.chooseImage 返回的临时路径
 * @returns {Promise<string>} base64 字符串（不含 data:image 前缀）
 */
function imageToBase64(imagePath) {
  return new Promise((resolve, reject) => {
    // 微信小程序环境：先获取文件管理器，再读取
    const fs = uni.getFileSystemManager()
    fs.readFile({
      filePath: imagePath,
      encoding: 'base64',
      success: (res) => resolve(res.data),
      fail: (err) => reject(new Error('图片读取失败: ' + (err.errMsg || JSON.stringify(err))))
    })
  })
}

/**
 * 调用 Qwen 多模态 API 识别商品
 * @param {string} imageBase64 - 图片 base64（不含前缀）
 * @returns {Promise<{name: string, price: string, tags: string[], category: string, description: string}>}
 */
async function callQwenOCR(imageBase64) {
  const key = getKey()
  if (!key) throw new Error('未配置 API Key，请在设置页配置 DashScope Key')

  const systemPrompt = `你是一个商品识别专家。请识别图片中的商品，返回纯 JSON（不要 markdown 格式）：
{
  "name": "商品名称",
  "category": "品类（如：蔬菜/水果/肉类/乳制品/饮料/零食/日用/其他）",
  "price": 数字价格（不要加单位，如 12.5）,
  "tags": ["标签1", "标签2", "标签3"],
  "description": "一句话描述"
}
只返回 JSON 对象，不要其他文字。如果无法识别，返回 {"name": "未知商品", "category": "其他", "price": 0, "tags": [], "description": "无法识别"}`

  return new Promise((resolve, reject) => {
    uni.request({
      url: `${DASHSCOPE_BASE}/chat/completions`,
      method: 'POST',
      header: {
        'Authorization': `Bearer ${key}`,
        'Content-Type': 'application/json'
      },
      data: {
        model: DEFAULT_MODEL,
        messages: [
          { role: 'system', content: systemPrompt },
          {
            role: 'user',
            content: [
              { type: 'text', text: '请识别图片中的商品信息' },
              {
                type: 'image_url',
                image_url: { url: `data:image/jpeg;base64,${imageBase64}` }
              }
            ]
          }
        ],
        temperature: 0.1,
        max_tokens: 500
      },
      timeout: 15000,
      success: (res) => {
        if (res.statusCode !== 200) {
          reject(new Error(`API 错误: ${res.statusCode} ${JSON.stringify(res.data)}`))
          return
        }
        try {
          let content = res.data.choices?.[0]?.message?.content || '{}'
          // 清理 markdown 代码块
          content = content.replace(/```json\s*\n?|```\s*$/g, '').trim()
          const parsed = JSON.parse(content)
          resolve({
            name: parsed.name || '未知商品',
            price: String(parsed.price || 0),
            tags: parsed.tags || [],
            category: parsed.category || '其他',
            description: parsed.description || ''
          })
        } catch (e) {
          reject(new Error('API 返回解析失败: ' + e.message))
        }
      },
      fail: (err) => {
        reject(new Error('网络请求失败: ' + (err.errMsg || JSON.stringify(err))))
      }
    })
  })
}

// ─── Mock 降级数据 ──────────────────────────────────────────────────────────

const MOCK_PRODUCTS = [
  { name: '五花肉', price: '12.5', tags: ['肉类', '猪肉', '新鲜'], category: '肉类' },
  { name: '有机西红柿', price: '8.8', tags: ['蔬菜', '有机', '新鲜'], category: '蔬菜' },
  { name: '鲜牛奶', price: '15.0', tags: ['乳制品', '饮品', '冷藏'], category: '乳制品' },
  { name: '全麦面包', price: '18.5', tags: ['烘焙', '主食', '健康'], category: '烘焙' },
  { name: '鸡胸肉', price: '22.0', tags: ['肉类', '禽肉', '低脂'], category: '肉类' },
  { name: '草莓', price: '35.0', tags: ['水果', '新鲜', '当季'], category: '水果' },
  { name: '橙汁', price: '9.9', tags: ['饮品', '果汁', '瓶装'], category: '饮品' },
  { name: '鸡蛋', price: '16.8', tags: ['蛋类', '新鲜', '农场'], category: '蛋类' },
]

function mockRecognizeProduct(imagePath) {
  return new Promise((resolve) => {
    const delay = 300 + Math.floor(Math.random() * 500)
    setTimeout(() => {
      const index = (imagePath.length * 31 + imagePath.charCodeAt(imagePath.length - 1)) % MOCK_PRODUCTS.length
      const product = MOCK_PRODUCTS[Math.abs(index)]
      resolve({ ...product, description: '' })
    }, delay)
  })
}

// ─── 主入口 ───────────────────────────────────────────────────────────────────

/**
 * 识别商品信息
 * @param {string} imagePath 图片临时路径
 * @returns {Promise<{name: string, price: string, tags: string[], category: string, description: string, imagePath: string}>}
 */
export async function recognizeProduct(imagePath) {
  if (!imagePath) throw new Error('图片路径不能为空')

  // 优先使用真实 API
  if (isAIEnabled() && getKey()) {
    try {
      const base64 = await imageToBase64(imagePath)
      const result = await callQwenOCR(base64)
      return { ...result, imagePath }
    } catch (e) {
      console.warn('[ocr] Qwen API 失败，使用 Mock 降级:', e.message)
      // 降级到 Mock
    }
  }

  // Mock 降级
  const mock = await mockRecognizeProduct(imagePath)
  return { ...mock, imagePath }
}

export default { recognizeProduct }
