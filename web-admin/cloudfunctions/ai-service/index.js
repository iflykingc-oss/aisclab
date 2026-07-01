const tcb = require('@cloudbase/node-sdk')
const https = require('https')
const app = tcb.init({ env: tcb.SYMBOL_CURRENT_ENV })
const db = app.database()

const DASHSCOPE_API_KEY = process.env.DASHSCOPE_API_KEY || ''
const DASHSCOPE_URL = 'https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation'

exports.main = async (event, context) => {
  const { action, data } = event
  try {
    switch (action) {
      case 'generatePosterCopy': return await generatePosterCopy(data)
      case 'generateCopywriting': return await generateCopywriting(data)
      case 'understandImage': return await understandImage(data)
      case 'predictEffect': return await predictEffect(data)
      case 'checkCompliance': return await checkCompliance(data)
      case 'generateTable': return await generateTable(data)
      case 'extractInfo': return await extractInfo(data)
      default: return { code: 400, message: 'Unknown action: ' + action }
    }
  } catch (error) {
    return { code: 500, message: error.message }
  }
}

async function callDashScope(prompt) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify({
      model: 'qwen-turbo',
      input: { messages: [{ role: 'user', content: prompt }] },
      parameters: { result_format: 'text' }
    })
    const req = https.request(DASHSCOPE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + DASHSCOPE_API_KEY }
    }, (res) => {
      let body = ''
      res.on('data', chunk => body += chunk)
      res.on('end', () => {
        try {
          const data = JSON.parse(body)
          if (data.code) reject(new Error('AI API error: ' + data.message))
          else resolve(data.output?.text || data.output || '')
        } catch (e) { reject(new Error('Parse error: ' + body)) }
      })
    })
    req.on('error', reject)
    req.write(postData)
    req.end()
  })
}

async function generatePosterCopy({ template, formData }) {
  const prompt = `你是一个专业的广告文案策划师。根据以下信息生成一份海报文案：
模板类型：${template || '促销'}
标题：${formData?.title || ''}
产品/活动：${formData?.product || ''}
价格/优惠：${formData?.price || ''}
副标题：${formData?.subtitle || ''}

请生成：
1. 吸引人的主标题（20字内）
2. 简短有力的副标题（30字内）
3. 产品卖点描述（50字内）
4. 行动号召语（15字内）
直接返回文案内容，不要多余解释。`

  const copy = await callDashScope(prompt)
  
  // Track AI usage
  try {
    const key = 'ai_count_' + new Date().toISOString().split('T')[0]
    const count = (await db.collection('usage_stats').doc(key).get())?.data?.count || 0
    await db.collection('usage_stats').doc(key).set({ count: count + 1, date: key, type: 'poster' })
  } catch (e) { /* ignore */ }

  return { code: 0, data: { copy, generatedAt: Date.now() } }
}

async function generateCopywriting({ productType, productName, features, style, scenes }) {
  const prompt = `你是一个专业的营销文案策划师。为以下产品生成多平台文案：
产品类型：${productType || ''}
产品名称：${productName || ''}
核心卖点：${features || ''}
文案风格：${style || 'professional'}
使用场景：${(scenes || []).join('、') || '朋友圈、小红书'}

请为每个场景生成一条文案，每条不超过200字，包含emoji表情，风格要求：${style}
直接返回文案内容，每个场景用空行分隔。`

  const copy = await callDashScope(prompt)

  // Track usage
  try {
    const key = 'ai_count_' + new Date().toISOString().split('T')[0]
    const count = (await db.collection('usage_stats').doc(key).get())?.data?.count || 0
    await db.collection('usage_stats').doc(key).set({ count: count + 1, date: key, type: 'copywriting' })
  } catch (e) { /* ignore */ }

  return { code: 0, data: { items: [{ scene: '通用', content: copy }], generatedAt: Date.now() } }
}

async function understandImage({ imageUrl }) {
  const prompt = `分析这张产品图片，识别以下信息并返回JSON格式：
1. 产品名称/类型
2. 品类（如美妆、服装、食品等）
3. 主色调
4. 适合的营销场景
5. 建议的文案方向

返回格式：{"product": "...", "category": "...", "color": "...", "scene": "...", "copyDirection": "..."}`

  const result = await callDashScope(prompt)
  return { code: 0, data: { result, analyzedAt: Date.now() } }
}

async function predictEffect({ material }) {
  const prompt = `基于以下物料信息，预测其营销效果：
名称：${material?.name || ''}
类型：${material?.type || ''}
内容：${material?.content || ''}

预测指标并返回JSON格式：
{"ctr": 预估点击率(%), "conversion": 预估转化率(%), "score": 综合评分(0-100), "suggestions": ["改进建议1", "改进建议2"]}`

  const result = await callDashScope(prompt)
  return { code: 0, data: { result, predictedAt: Date.now() } }
}

async function checkCompliance({ material }) {
  const prompt = `检查以下物料的合规性，返回JSON格式：
物料名称：${material?.name || ''}
是否AI生成：${material?.aiGenerated || false}
AI标识文字：${material?.watermarkText || '无'}
内容摘要：${material?.content || ''}

检查项：
1. AI标识是否合规（有标识且文字不为空）
2. 是否存在敏感词
3. 是否违反广告法
4. 版权风险

返回格式：{"overall": "pass/warn/risk", "items": [{"type": "检测项", "status": "pass/warn/risk", "message": "详情", "suggestion": "建议"}]}`

  const result = await callDashScope(prompt)
  return { code: 0, data: { result, checkedAt: Date.now() } }
}

async function generateTable({ scene, description }) {
  const prompt = `根据以下描述生成一份表格数据（JSON数组格式）：
场景：${scene || '零售'}
描述：${description || ''}

请生成包含表头和3-5行示例数据的JSON数组。例如：[{"column1": "value1", "column2": "value2"}]
只返回JSON数组，不要其他内容。`

  const result = await callDashScope(prompt)
  return { code: 0, data: { result, generatedAt: Date.now() } }
}

async function extractInfo({ sourceData, targetField }) {
  const prompt = `从以下数据中提取指定信息：
源数据：${sourceData || ''}
目标字段：${targetField || '关键信息'}

请提取并返回结果。`

  const result = await callDashScope(prompt)
  return { code: 0, data: { result, extractedAt: Date.now() } }
}
