/**
 * functions/ai-service/index.js
 * ─────────────────────────────────────────────────────────────────────────────
 * CloudBase 云函数 — AI 能力服务
 *
 * 提供以下 action：
 *   ocrImage     — 双引擎 OCR：先调用 python-ocr（RapidOCR）提取文字，
 *                  再调用 Qwen-Turbo（文本模型）解析商品信息。
 *                  不再使用 qwen-vl-plus 多模态模型（降低成本、消除幻觉）。
 *   generateCopy — 调用 Qwen-Plus 文本模型生成 HKR 格式商品文案
 *                  支持 product/scene/keywords 新格式与 name/tone/tags 旧格式
 *   voiceToText  — 调用 DashScope 语音识别 API（Paraformer）
 *
 * API Key 安全：
 *   Key 存储在 CloudBase 环境变量（process.env.DASHSCOPE_API_KEY），
 *   不在前端暴露。前端只需调用此云函数即可。
 *
 * 鉴权（架构变更）：
 *   所有操作要求 event.token 有效（由 auth-service.verifyToken 校验）。
 *   不再依赖微信 OPENID。
 *
 * 限流：每个 user_id 每天最多 50 次 OCR + 50 次文案生成（存储在 CloudBase DB）。
 *
 * 错误响应格式：{ code: number, message: string }
 * 成功响应格式：{ code: 0, data: any }
 */

'use strict'

const cloud = require('wx-server-sdk')
const https = require('https')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _  = db.command

// ─── Constants ───────────────────────────────────────────────────────────────
const DASHSCOPE_BASE     = 'https://dashscope.aliyuncs.com/compatible-mode/v1'
const OCR_TEXT_MODEL     = 'qwen-turbo'             // 双引擎 OCR 第二步：文本解析
const COPY_MODEL         = 'qwen-plus'              // 文案生成 & 洞察用 qwen-plus
const VOICE_MODEL        = 'paraformer-realtime-v2' // 语音识别
const PYTHON_OCR_CF      = 'python-ocr'             // 第一步：RapidOCR Python 云函数

const DAILY_OCR_LIMIT    = 50
const DAILY_COPY_LIMIT   = 50
const RATE_LIMIT_COL     = 'ai_usage'              // 用量统计集合
const TOKEN_LOG_COL      = 'ai_usage_logs'         // token 消耗明细

// ─── DB Model Config Helper ───────────────────────────────────────────────────
/**
 * Query model_configs collection for the active config for a given scenario.
 * @param {string} scenario  e.g. 'generateCopy', 'ocrImage', 'generatePoster'
 * @returns {{ apiKey, endpoint, model } | null}
 */
async function getActiveModelConfig(scenario) {
  try {
    const res = await db.collection('model_configs')
      .where({ usageScenario: scenario, isActive: true })
      .limit(1)
      .get()
    const cfg = (res.data || [])[0] || null
    if (cfg && cfg.apiKey) return cfg
    return null
  } catch (e) {
    console.warn('[ai-service] getActiveModelConfig failed (non-blocking):', e.message)
    return null
  }
}

/**
 * Resolve the API key and optional endpoint/model for a scenario.
 * Precedence:
 *   1. event.apiKey (explicit override)
 *   2. DB model_configs (active config for scenario)
 *   3. process.env.DASHSCOPE_API_KEY
 */
async function resolveModelConfig(scenario, eventApiKey) {
  if (eventApiKey) {
    return { apiKey: eventApiKey, endpoint: null, model: null }
  }
  const dbCfg = await getActiveModelConfig(scenario)
  if (dbCfg) {
    return {
      apiKey:   dbCfg.apiKey,
      endpoint: dbCfg.endpoint || null,
      model:    dbCfg.model    || null,
    }
  }
  const envKey = process.env.DASHSCOPE_API_KEY
  if (!envKey) {
    const e = new Error('AI 服务未配置，请联系管理员')
    e.code = 500
    throw e
  }
  return { apiKey: envKey, endpoint: null, model: null }
}

// ─── Token 验证辅助函数 ────────────────────────────────────────────────────────
/**
 * 调用 auth-service 验证 Token 有效性
 */
async function _verifyToken(token) {
  if (!token) {
    const e = new Error('未登录，无法调用 AI 服务')
    e.code = 401
    throw e
  }
  try {
    const res = await cloud.callFunction({
      name: 'auth-service',
      data: { action: 'verifyToken', data: { token } },
    })
    const result = res.result || {}
    if (result.code !== 0) {
      const e = new Error(result.message || 'Token 验证失败')
      e.code = result.code || 401
      throw e
    }
    return result.data
  } catch (e) {
    if (!e.code) e.code = 401
    throw e
  }
}

// ─── 速率限制（内存缓存，1 分钟内最多 10 次 AI 调用）────────────────────────
const _rateLimitMap = {}  // { [userId]: [timestamp, ...] }
const RATE_LIMIT_WINDOW_MS = 60 * 1000  // 1 分钟
const RATE_LIMIT_MAX_CALLS = 10          // 每分钟最多 10 次

/**
 * 检查速率限制。如果超限则抛出 429 错误。
 * 使用内存缓存（云函数实例级别，跨实例不共享——满足简单防刷需求）。
 * @param {string} userId
 */
function _checkRateLimit(userId) {
  const now = Date.now()
  const windowStart = now - RATE_LIMIT_WINDOW_MS

  // 初始化或清理过期记录
  if (!_rateLimitMap[userId]) {
    _rateLimitMap[userId] = []
  }
  _rateLimitMap[userId] = _rateLimitMap[userId].filter(ts => ts > windowStart)

  if (_rateLimitMap[userId].length >= RATE_LIMIT_MAX_CALLS) {
    const e = new Error(`调用过于频繁，每分钟最多调用 ${RATE_LIMIT_MAX_CALLS} 次 AI 接口，请稍后重试`)
    e.code = 429
    throw e
  }

  _rateLimitMap[userId].push(now)
}

// ─── 禁用状态角色列表 ─────────────────────────────────────────────────────────
const BANNED_ROLES = ['banned', 'disabled']

// ─── Entry point ─────────────────────────────────────────────────────────────
exports.main = async (event, context) => {
  // 1. 鉴权：验证 Token（替代原 OPENID 校验）
  let caller
  try {
    caller = await _verifyToken(event.token)
  } catch (e) {
    return _err(e.code || 401, e.message || '鉴权失败')
  }

  const userId = caller.user_id

  // 2. 权限检查：被封禁角色不得使用 AI
  if (BANNED_ROLES.includes(caller.role)) {
    return _err(403, '账号已被限制，无法使用 AI 功能')
  }

  // 3. 速率限制：1 分钟内最多 10 次
  try {
    _checkRateLimit(userId)
  } catch (e) {
    return _err(e.code || 429, e.message)
  }

  const { action, data = {} } = event
  const eventApiKey = event.apiKey || null

  try {
    switch (action) {
      case 'ocrImage':     return await ocrImage(data, userId, eventApiKey)
      case 'generateCopy': return await generateCopy(data, userId, eventApiKey)
      case 'voiceToText':  return await voiceToText(data, userId, eventApiKey)
      case 'generateInsight':      return await generateInsight(data, userId, eventApiKey)
      case 'generatePoster':       return await generatePoster(data, userId, eventApiKey)
      case 'testModelConnection':  return await testModelConnection(data, userId)
      case 'getUsageStats':        return await getUsageStats(data, userId)
      case 'getTopConsumers':      return await getTopConsumers(data, userId)
      default:
        return _err(400, `未知 action：${action}`)
    }
  } catch (e) {
    console.error(`[ai-service] action=${action} error:`, e)
    if (e.statusCode === 429 || e.code === 429 || (e.message && e.message.includes('rate'))) {
      return _err(429, e.message || 'AI 接口调用过于频繁，请稍后重试')
    }
    if (e.statusCode === 401 || (e.message && e.message.includes('Unauthorized'))) {
      return _err(401, 'AI 服务鉴权失败，请检查 API Key 配置')
    }
    return _err(500, e.message || 'AI 服务内部错误')
  }
}

// ─── ocrImage ────────────────────────────────────────────────────────────────
/**
 * 双引擎 OCR — 识别图片中的商品信息
 *
 * 流程：
 *   1. 调用 python-ocr 云函数（RapidOCR）获取原始文字行列表。
 *      Fallback：若 python-ocr 失败，直接返回 "OCR Service Unavailable"。
 *   2. 将文字行拼接成单个字符串，调用 Qwen-Turbo 文本模型提取结构化信息。
 *      Fallback：若 Qwen-Turbo 失败或返回无效 JSON，返回 { warning, raw_text }。
 *
 * @param {object} data
 *   imageBase64 {string}  图片 base64（不含 data:image 前缀）
 *   imageUrl    {string}  云存储 fileID 或 https URL（与 imageBase64 二选一）
 *   mimeType    {string}  'image/jpeg' | 'image/png'（默认 jpeg）
 */
async function ocrImage(data, userId, eventApiKey) {
  const quotaCheck = await _checkAndIncrUserQuota(userId, 2, 'ocr')
  if (!quotaCheck.ok) {
    return _err(quotaCheck.code || 429, quotaCheck.message || 'AI额度已用完，请联系管理员充值')
  }
  const quotaRemaining = quotaCheck.quota_remaining

  const canProceed = await _checkAndIncrLimit(userId, 'ocr', DAILY_OCR_LIMIT)
  if (!canProceed) {
    return _err(429, `今日 OCR 次数已达上限（${DAILY_OCR_LIMIT} 次/天）`)
  }

  let cfg
  try {
    cfg = await resolveModelConfig('ocrImage', eventApiKey)
  } catch (e) {
    return _err(e.code || 500, e.message)
  }
  const { apiKey, model: cfgModel } = cfg
  const ocrTextModel = cfgModel || OCR_TEXT_MODEL

  if (!data.imageBase64 && !data.imageUrl) {
    return _err(400, '缺少图片数据：需提供 imageBase64 或 imageUrl')
  }

  // ── Step 1：调用 python-ocr（RapidOCR）提取原始文字 ──────────────────────────
  let rawLines = []
  try {
    // 若传入的是 cloud:// fileID，需先解析为 base64 传给 python-ocr
    let imageBase64 = data.imageBase64 || ''

    if (!imageBase64 && data.imageUrl) {
      // 下载云存储文件为 base64（python-ocr 只接受 base64 输入）
      let resolvedUrl = data.imageUrl
      if (resolvedUrl.startsWith('cloud://')) {
        const urlRes = await cloud.getTempFileURL({ fileList: [resolvedUrl] })
        resolvedUrl  = urlRes.fileList[0]?.tempFileURL || resolvedUrl
      }
      // 通过 https 下载图片转 base64
      const imgBuffer = await _httpsGetBuffer(resolvedUrl)
      imageBase64     = imgBuffer.toString('base64')
    }

    const ocrRes = await cloud.callFunction({
      name: PYTHON_OCR_CF,
      data: { image_base64: imageBase64 },
    })

    const ocrResult = ocrRes.result || {}
    if (ocrResult.code !== 0) {
      console.error('[ai-service] python-ocr returned error:', ocrResult)
      return _err(503, 'OCR Service Unavailable')
    }

    rawLines = Array.isArray(ocrResult.data) ? ocrResult.data : []
    console.log(`[ai-service] python-ocr extracted ${rawLines.length} lines`)
  } catch (ocrErr) {
    console.error('[ai-service] python-ocr call failed:', ocrErr)
    return _err(503, 'OCR Service Unavailable')
  }

  // ── Step 2：调用 Qwen-Turbo（文本模型）解析商品信息 ───────────────────────────
  const rawText = rawLines.join('\n').trim()

  if (!rawText) {
    // 图片中无可识别文字，返回空结果
    return _ok({
      result: { name: '', price: 0, tags: [], custom_fields: [], remark: '' },
      raw_text: '',
      warning: '图片中未识别到文字，请手动填写',
      quota_remaining: quotaRemaining,
    })
  }

  const systemPrompt = `You are a data entry expert. Extract product info from the following text.
Output JSON only (no extra text), using this schema:
{
  "name": "product name (string)",
  "price": price as number (e.g. 29.9, or null if not found),
  "spec": "spec or size (string, or null)",
  "brand": "brand name (string, or null)",
  "tags": ["tag1", "tag2"],
  "custom_fields": [{"key": "label", "value": "value"}],
  "remark": "other info (string, or null)"
}
If a field is not found in the text, set it to null or an empty array.`

  const userContent = `Extract product info from this OCR text:\n\n${rawText}`

  const requestBody = JSON.stringify({
    model: ocrTextModel,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user',   content: userContent },
    ],
    max_tokens: 512,
    temperature: 0.1,
  })

  let content = ''
  try {
    const rawResponse = await _httpsPost(
      `${DASHSCOPE_BASE}/chat/completions`,
      requestBody,
      { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' }
    )
    content = rawResponse?.choices?.[0]?.message?.content || ''
    logTokenUsage({ userId, model: ocrTextModel, action: 'ocrImage', usage: rawResponse?.usage })
  } catch (llmErr) {
    console.error('[ai-service] Qwen-Turbo call failed:', llmErr)
    return _ok({ warning: 'Format Error', raw_text: rawText, quota_remaining: quotaRemaining })
  }

  // Parse structured JSON from model output
  const parsed = _extractJSON(content)
  if (!parsed) {
    console.warn('[ai-service] ocrImage: could not parse JSON from Qwen-Turbo output:', content)
    return _ok({ warning: 'Format Error', raw_text: rawText, quota_remaining: quotaRemaining })
  }

  // Sanitize & normalize
  const result = {
    name:          typeof parsed.name  === 'string' ? parsed.name.trim()  : '',
    price:         isNaN(Number(parsed.price)) ? 0 : Number(parsed.price),
    spec:          typeof parsed.spec  === 'string' ? parsed.spec.trim()  : '',
    brand:         typeof parsed.brand === 'string' ? parsed.brand.trim() : '',
    tags:          Array.isArray(parsed.tags) ? parsed.tags.map(String).slice(0, 10) : [],
    custom_fields: Array.isArray(parsed.custom_fields)
      ? parsed.custom_fields.filter(f => f.key && f.value).slice(0, 10)
      : [],
    remark:        typeof parsed.remark === 'string' ? parsed.remark : '',
  }

  return _ok({ result, raw_text: rawText, quota_remaining: quotaRemaining })
}

// ─── generateCopy ─────────────────────────────────────────────────────────────
/**
 * 生成 HKR 格式商品文案（Hook + Key + Result）
 *
 * 支持两种入参格式：
 *   新格式（ai_service_task 规范）:
 *     product  {string}            商品名（必填，与 name 互为别名）
 *     scene    {'moments'|'douyin'|'groupon'}  投放场景
 *     keywords {string[]}          关键词列表
 *
 *   原格式（向后兼容）:
 *     name     {string}  商品名（必填）
 *     price    {number}  价格
 *     tags     {string[]}
 *     spec     {string}  规格/特点
 *     tone     {string}  'professional' | 'lively' | 'warm'（语气风格）
 *     industry {string}  行业（如 '食材', '服装', '电子'）
 *
 * 返回值：
 *   { hook, key, result, text, raw }
 *   其中 text 是 hook + key + result 的完整拼接文案。
 */
async function generateCopy(data, userId, eventApiKey) {
  const quotaCheck = await _checkAndIncrUserQuota(userId, 5, 'copy')
  if (!quotaCheck.ok) {
    return _err(quotaCheck.code || 429, quotaCheck.message || 'AI额度已用完，请联系管理员充值')
  }
  const quotaRemaining = quotaCheck.quota_remaining

  const canProceed = await _checkAndIncrLimit(userId, 'copy', DAILY_COPY_LIMIT)
  if (!canProceed) {
    return _err(429, `今日文案生成次数已达上限（${DAILY_COPY_LIMIT} 次/天）`)
  }

  let cfg
  try {
    cfg = await resolveModelConfig('generateCopy', eventApiKey)
  } catch (e) {
    return _err(e.code || 500, e.message)
  }
  const { apiKey, model: cfgModel } = cfg
  const copyModel = cfgModel || COPY_MODEL

  // ── 兼容新/旧入参 ────────────────────────────────────────────────────────────
  const productName = data.product || data.name
  if (!productName) return _err(400, '缺少商品名称（product 或 name）')

  // Scene → tone 映射（新格式优先，回退到 tone 字段）
  const SCENE_MAP = {
    moments: '活泼有趣，适合朋友圈分享传播',
    douyin:  '短视频风格，节奏紧凑，抓人眼球',
    groupon: '温暖亲切，适合社区团购场景',
  }
  const TONE_MAP = {
    professional: '专业严谨，适合 B2B 采购场景',
    lively:       '活泼有趣，适合社群营销',
    warm:         '温暖亲切，适合社区团购',
  }
  const tone = (data.scene && SCENE_MAP[data.scene])
    || TONE_MAP[data.tone]
    || TONE_MAP.warm

  const industry = data.industry || '商品'
  const keywords = Array.isArray(data.keywords) ? data.keywords : []
  const tags     = Array.isArray(data.tags)     ? data.tags     : []
  const spec     = data.spec || [...keywords, ...tags].join('、') || ''
  const price    = data.price ? `¥${Number(data.price).toFixed(0)}` : ''

  const systemPrompt = `你是一名擅长为${industry}商家写推广文案的营销专家。
语气风格：${tone}
输出格式为 JSON：
{
  "hook": "开场钩子（一句引起注意的话，15字以内）",
  "key":  "核心卖点（两三句话突出商品特点和价值）",
  "result": "行动呼吁（促使用户下单的结尾，含价格）"
}
只返回 JSON，不要多余文字。`

  const userContent = `商品名称：${productName}
${price ? `价格：${price}` : ''}
${spec ? `规格/特点：${spec}` : ''}
请生成一段推广文案。`

  const requestBody = JSON.stringify({
    model: copyModel,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user',   content: userContent }
    ],
    max_tokens: 400,
    temperature: 0.8,
  })

  const rawResponse = await _httpsPost(
    `${DASHSCOPE_BASE}/chat/completions`,
    requestBody,
    { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' }
  )

  const content = rawResponse?.choices?.[0]?.message?.content || ''
  logTokenUsage({ userId, model: copyModel, action: 'generateCopy', usage: rawResponse?.usage })
  const parsed  = _extractJSON(content)

  if (!parsed || !parsed.hook) {
    console.warn('[ai-service] generateCopy: could not parse JSON from:', content)
    return _ok({ text: content.trim(), raw: content, parsed: null, warning: 'AI 返回格式异常', quota_remaining: quotaRemaining })
  }

  const hook   = String(parsed.hook   || '').trim()
  const key    = String(parsed.key    || '').trim()
  const result = String(parsed.result || '').trim()

  return _ok({
    hook,
    key,
    result,
    text: [hook, key, result].filter(Boolean).join('\n'),
    raw:  content,
    quota_remaining: quotaRemaining,
  })
}

// ─── voiceToText ─────────────────────────────────────────────────────────────
/**
 * 语音识别（Paraformer API）
 * @param {object} data
 *   audioBase64  {string}  录音 base64（微信小程序录音文件 .mp3 / .aac）
 *   fileUrl      {string}  云存储 URL（与 audioBase64 二选一）
 *   sampleRate   {number}  采样率（默认 16000）
 *   format       {string}  'mp3' | 'aac' | 'wav'（默认 mp3）
 */
async function voiceToText(data, userId, eventApiKey) {
  if (!data.audioBase64 && !data.fileUrl) {
    return _err(400, '缺少音频数据：需提供 audioBase64 或 fileUrl')
  }

  let cfg
  try {
    cfg = await resolveModelConfig('voiceToText', eventApiKey)
  } catch (e) {
    return _err(e.code || 500, e.message)
  }
  const { apiKey } = cfg

  const format     = data.format || 'mp3'
  const sampleRate = Number(data.sampleRate) || 16000

  let audioUrl = data.fileUrl
  if (data.audioBase64) {
    // Paraformer API accepts base64 directly via file_url with data URI
    audioUrl = `data:audio/${format};base64,${data.audioBase64}`
  } else if (audioUrl && audioUrl.startsWith('cloud://')) {
    try {
      const res = await cloud.getTempFileURL({ fileList: [audioUrl] })
      audioUrl  = res.fileList[0]?.tempFileURL || audioUrl
    } catch (e) {
      console.warn('[ai-service] voiceToText getTempFileURL failed:', e)
    }
  }

  // DashScope 语音识别 (非流式)
  const requestBody = JSON.stringify({
    model: VOICE_MODEL,
    input: {
      audio_url: audioUrl,
    },
    parameters: {
      sample_rate:      sampleRate,
      format,
      disfluency_removal_enabled: false,
      language_hints:   ['zh'],
    }
  })

  const rawResponse = await _httpsPost(
    'https://dashscope.aliyuncs.com/api/v1/services/audio/asr/transcription',
    requestBody,
    {
      'Authorization':  `Bearer ${apiKey}`,
      'Content-Type':   'application/json',
      'X-DashScope-SSE': 'disable',
    }
  )

  // Response format: { output: { sentence_info: [{text}] } }
  const sentences = rawResponse?.output?.sentence_info || []
  const text      = sentences.map(s => s.text || '').join('')

  if (!text) {
    const rawText = rawResponse?.output?.text || rawResponse?.message || ''
    if (rawText) return _ok({ text: rawText })
    console.warn('[ai-service] voiceToText empty result:', rawResponse)
    return _ok({ text: '', warning: '识别结果为空，请检查音频质量' })
  }

  return _ok({ text, sentences })
}

// ─── generateInsight ─────────────────────────────────────────────────────────
/**
 * 生成经营洞察 — 分析销售/库存数据并返回摘要与建议
 * @param {object} data  可选的外部数据（Sales/Stock），若未传则自动从 DB 汇总
 * @returns {{ code: 0, data: { summary: string, suggestions: string[] } }}
 */
async function generateInsight(data, userId, eventApiKey) {
  try {
    const quotaCheck = await _checkAndIncrUserQuota(userId, 3, 'voice')
    if (!quotaCheck.ok) {
      return _err(quotaCheck.code || 429, quotaCheck.message || 'AI额度已用完，请联系管理员充值')
    }
    const quotaRemaining = quotaCheck.quota_remaining

    let cfg
    try {
      cfg = await resolveModelConfig('generateInsight', eventApiKey)
    } catch (e) {
      return _err(e.code || 500, e.message)
    }
    const { apiKey, model: cfgModel } = cfg
    const insightModel = cfgModel || COPY_MODEL
    // ── 汇总数据 ──────────────────────────────────────────────────────────────
    let statsText = ''

    if (data && data.data && typeof data.data === 'object') {
      // 调用方显式传入数据对象
      statsText = JSON.stringify(data.data)
    } else {
      // 兜底：从 DB 查询基本指标
      const db2 = cloud.database()
      const _2  = db2.command
      const [matRes, orderRes] = await Promise.all([
        db2.collection('materials').where({ status: _2.neq('deleted'), ...(caller && caller.shop_id ? { shop_id: caller.shop_id } : {}) }).count().catch(() => ({ total: 0 })),
        db2.collection('pending_orders').where({ ...(caller && caller.shop_id ? { shop_id: caller.shop_id } : {}) }).count().catch(() => ({ total: 0 })),
      ])
      statsText = `当前商品总数: ${matRes.total}, 待处理订单数: ${orderRes.total}`
    }

    const systemPrompt = `你是一名数据分析师，根据提供的销售/库存数据给出业务洞察。
请以 JSON 格式输出，不要多余文字：
{
  "summary": "一段简短的数据摘要与分析（不超过150字）",
  "suggestions": ["建议1", "建议2", "建议3"]
}
只返回 JSON。`

    const requestBody = JSON.stringify({
      model: insightModel,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user',   content: `数据摘要：${statsText}` },
      ],
      max_tokens: 400,
      temperature: 0.7,
    })

    const rawResponse = await _httpsPost(
      `${DASHSCOPE_BASE}/chat/completions`,
      requestBody,
      { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' }
    )

    const content = rawResponse?.choices?.[0]?.message?.content || ''
    logTokenUsage({ userId, model: insightModel, action: 'generateInsight', usage: rawResponse?.usage })

    const parsed = _extractJSON(content)
    if (parsed && parsed.summary) {
      return _ok({
        summary:     String(parsed.summary).trim(),
        suggestions: Array.isArray(parsed.suggestions)
          ? parsed.suggestions.map(String)
          : [],
        quota_remaining: quotaRemaining,
      })
    }

    // Fallback：模型未返回结构化 JSON，将原文作为 summary
    return _ok({ summary: content.trim(), suggestions: [], quota_remaining: quotaRemaining })
  } catch (e) {
    return _err(500, e.message || '生成洞察失败')
  }
}

// ─── generatePoster ───────────────────────────────────────────────────────────
async function generatePoster(data, userId, eventApiKey) {
  try {
    const quotaCheck = await _checkAndIncrUserQuota(userId, 10, 'insight')
    if (!quotaCheck.ok) {
      return _err(quotaCheck.code || 429, quotaCheck.message || 'AI额度已用完，请联系管理员充值')
    }
    const quotaRemaining = quotaCheck.quota_remaining

    if (!data.templateId) return _err(400, '缺少 templateId')
    if (!data.text)       return _err(400, '缺少 text')

    let cfg
    try {
      cfg = await resolveModelConfig('generatePoster', eventApiKey)
    } catch (e) {
      return _err(e.code || 500, e.message)
    }
    const { apiKey } = cfg

    const prompt = `Generate a clean product poster image. Template style: ${data.templateId}. Text content: ${data.text}. Professional e-commerce style, white background.`

    const requestBody = JSON.stringify({
      model: 'wanx-v1',
      input: { prompt },
      parameters: { size: '1024*1024', n: 1 },
    })

    const rawResponse = await _httpsPost(
      'https://dashscope.aliyuncs.com/api/v1/services/aigc/text2image/image-synthesis',
      requestBody,
      { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json', 'X-DashScope-Async': 'enable' }
    )

    const taskId = rawResponse?.output?.task_id
    return _ok({ taskId, status: rawResponse?.output?.task_status || 'PENDING', note: '异步任务，请轮询 taskId 获取结果', quota_remaining: quotaRemaining })
  } catch (e) {
    return _err(500, e.message || '生成海报失败')
  }
}

// ─── testModelConnection ──────────────────────────────────────────────────────
async function testModelConnection(data, userId) {
  try {
    const { provider, apiKey: testKey } = data
    if (!testKey) return _err(400, '缺少 apiKey')

    const requestBody = JSON.stringify({
      model: 'qwen-turbo',
      messages: [{ role: 'user', content: 'hi' }],
      max_tokens: 5,
    })

    let endpoint = `${DASHSCOPE_BASE}/chat/completions`
    if (provider === 'openai') {
      endpoint = 'https://api.openai.com/v1/chat/completions'
    }

    await _httpsPost(endpoint, requestBody, {
      'Authorization': `Bearer ${testKey}`,
      'Content-Type': 'application/json',
    })

    return _ok({ connected: true, provider: provider || 'dashscope' })
  } catch (e) {
    if (e.statusCode === 401) return _ok({ connected: false, reason: 'API Key 无效' })
    return _ok({ connected: false, reason: e.message || '连接失败' })
  }
}

// ─── Token Usage Logging ──────────────────────────────────────────────────────
const COST_PER_1K = {
  'qwen-turbo': { prompt: 0.004, completion: 0.012 },   // CNY per 1k tokens
  'qwen-plus':  { prompt: 0.008, completion: 0.024 },
  'wanx-v1':    { prompt: 0,     completion: 0 },
}

async function logTokenUsage({ userId, model, action, usage }) {
  try {
    const promptTokens     = usage?.prompt_tokens     || 0
    const completionTokens = usage?.completion_tokens || 0
    const totalTokens      = promptTokens + completionTokens
    const rates            = COST_PER_1K[model] || { prompt: 0, completion: 0 }
    const cost             = (promptTokens / 1000) * rates.prompt + (completionTokens / 1000) * rates.completion

    await db.collection(TOKEN_LOG_COL).add({
      data: {
        userId,
        model,
        action,
        promptTokens,
        completionTokens,
        totalTokens,
        cost: Math.round(cost * 10000) / 10000,
        timestamp: db.serverDate(),
      }
    })
  } catch (e) {
    console.warn('[ai-service] logTokenUsage failed (non-blocking):', e.message)
  }
}

// ─── getUsageStats ────────────────────────────────────────────────────────────
async function getUsageStats(data, userId) {
  try {
    const limit = Math.min(Number(data.limit) || 500, 1000)
    const res = await db.collection(TOKEN_LOG_COL)
      .orderBy('timestamp', 'desc')
      .limit(limit)
      .get()

    const rows = res.data || []

    // Aggregate by model
    const byModel = {}
    // Aggregate by day
    const byDay = {}
    // Aggregate by user
    const byUser = {}

    for (const r of rows) {
      // by model
      if (!byModel[r.model]) byModel[r.model] = { model: r.model, totalTokens: 0, cost: 0 }
      byModel[r.model].totalTokens += r.totalTokens || 0
      byModel[r.model].cost        += r.cost || 0

      // by day
      const day = r.timestamp ? new Date(r.timestamp).toISOString().slice(0, 10) : 'unknown'
      if (!byDay[day]) byDay[day] = { day, totalTokens: 0, cost: 0 }
      byDay[day].totalTokens += r.totalTokens || 0
      byDay[day].cost        += r.cost || 0

      // by user
      if (!byUser[r.userId]) byUser[r.userId] = { userId: r.userId, totalTokens: 0, cost: 0 }
      byUser[r.userId].totalTokens += r.totalTokens || 0
      byUser[r.userId].cost        += r.cost || 0
    }

    // Aggregate by action (Module/Feature usage)
    const byAction = {};
    for (const r of rows) {
      const act = r.action || 'unknown';
      // Map internal action names to friendly module names
      const moduleMap = {
        'ocrImage': 'OCR 识别',
        'generateCopy': '文案生成',
        'generateInsight': '经营诊断',
        'generatePoster': '海报生成',
        'voiceToText': '语音输入'
      };
      const moduleName = moduleMap[act] || act;
      
      if (!byAction[moduleName]) byAction[moduleName] = { action: moduleName, count: 0 };
      byAction[moduleName].count += 1;
    }

    return _ok({
      byModel: Object.values(byModel),
      byDay:   Object.values(byDay).sort((a, b) => a.day.localeCompare(b.day)),
      byUser:  Object.values(byUser),
      byAction: Object.values(byAction) // New: Module stats
    });
  } catch (e) {
    return _err(500, e.message || '查询用量统计失败')
  }
}

// ─── getTopConsumers ──────────────────────────────────────────────────────────
async function getTopConsumers(data, userId) {
  try {
    const limit = Math.min(Number(data.limit) || 500, 1000)
    const res = await db.collection(TOKEN_LOG_COL)
      .orderBy('timestamp', 'desc')
      .limit(limit)
      .get()

    const rows = res.data || []
    const byUser = {}

    for (const r of rows) {
      if (!byUser[r.userId]) byUser[r.userId] = { userId: r.userId, totalTokens: 0, cost: 0, calls: 0 }
      byUser[r.userId].totalTokens += r.totalTokens || 0
      byUser[r.userId].cost        += r.cost || 0
      byUser[r.userId].calls       += 1
    }

    const top = Object.values(byUser)
      .sort((a, b) => b.cost - a.cost)
      .slice(0, 10)
      .map(u => ({ ...u, cost: Math.round(u.cost * 10000) / 10000 }))

    return _ok({ topConsumers: top })
  } catch (e) {
    return _err(500, e.message || '查询 Top 消费者失败')
  }
}

// ─── User quota check ─────────────────────────────────────────────────────────
/**
 * 检查用户全局配额（quota_used >= quota_total → 拒绝）。
 * 通过检查后，原子递增 users 表中的 quota_used。
 * @param {string} userId  users 表 _id
 * @param {number} cost    本次操作消耗的配额点数（默认 1）
 * @returns {{ ok: boolean, code?: number, message?: string }}
 */
async function _checkAndIncrUserQuota(userId, cost, type = 'general') {
  // cost: quota cost; type: 'ocr'|'copy'|'poster'|'voice'|'insight'|'general'
  if (!userId || !cost) return { ok: true, quota_remaining: 999999 }
  
  try {
    const userDoc = (await db.collection('users').doc(userId).get()).data
    if (!userDoc) return { ok: true, quota_remaining: 999999 }
    
    // Check multi-dimensional quota if user has plan-based quotas
    const quotaRemaining = userDoc.quota_remaining
    if (quotaRemaining && typeof quotaRemaining === 'object') {
      const quotaTypeMap = {
        'ocr': 'daily_ocr',
        'copy': 'daily_copy', 
        'poster': 'daily_poster',
        'voice': 'daily_voice',
        'insight': 'daily_insight',
        'general': 'daily_copy'  // fallback
      }
      const dbKey = quotaTypeMap[type] || 'daily_copy'
      const remaining = quotaRemaining[dbKey]
      if (remaining !== undefined && remaining < cost) {
        return { ok: false, quota_remaining: remaining, error: '棰濆害涓嶈冻' }
      }
      // Deduct from specific type
      await db.collection('users').doc(userId).update({
        data: { [`quota_remaining.${dbKey}`]: _.inc(-cost) }
      })
      return { ok: true, quota_remaining: (remaining || 999999) - cost }
    }
    
    // Fallback: old quota_remaining as single number
    const singleQuota = userDoc.quota_remaining !== undefined ? userDoc.quota_remaining : userDoc.quota_total
    if (singleQuota !== undefined && singleQuota !== null) {
      if (singleQuota < cost) return { ok: false, quota_remaining: singleQuota, error: '棰濆害涓嶈冻' }
      await db.collection('users').doc(userId).update({ data: { quota_remaining: _.inc(-cost) } })
      return { ok: true, quota_remaining: singleQuota - cost }
    }
    
    return { ok: true, quota_remaining: 999999 }
  } catch (e) {
    console.warn('[ai-service] _checkAndIncrUserQuota failed (non-blocking):', e.message)
    return { ok: true, quota_remaining: 999999 }
  }
}
async function _checkAndIncrLimit(userId, type, limit) {
  const today  = _todayKey()
  const docId  = `${userId}_${type}_${today}`

  try {
    // Try atomic increment
    await db.collection(RATE_LIMIT_COL).doc(docId).update({
      data: { count: _.inc(1), userId, type, date: today }
    })
  } catch (e) {
    // Document doesn't exist → create it
    try {
      await db.collection(RATE_LIMIT_COL).add({
        data: { _id: docId, count: 1, userId, type, date: today }
      })
      return true  // first call, always ok
    } catch (e2) {
      console.warn('[ai-service] _checkAndIncrLimit add failed:', e2)
      return true  // be lenient on DB error
    }
  }

  // Read current count
  try {
    const res   = await db.collection(RATE_LIMIT_COL).doc(docId).get()
    const count = res.data?.count || 0
    if (count > limit) {
      // Rollback increment to avoid off-by-one
      await db.collection(RATE_LIMIT_COL).doc(docId).update({
        data: { count: _.inc(-1) }
      }).catch(() => {})
      return false
    }
  } catch (e) {
    console.warn('[ai-service] _checkAndIncrLimit read failed:', e)
    return true
  }

  return true
}

function _todayKey() {
  const d = new Date()
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
}

// ─── HTTP helpers ─────────────────────────────────────────────────────────────
/**
 * Download a URL and return a Buffer (used to convert image to base64 for python-ocr).
 */
function _httpsGetBuffer(url) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url)
    const opts   = {
      hostname: parsed.hostname,
      port:     parsed.port || 443,
      path:     parsed.pathname + (parsed.search || ''),
      method:   'GET',
      timeout:  20000,
    }

    const req = https.request(opts, (res) => {
      const chunks = []
      res.on('data', chunk => chunks.push(chunk))
      res.on('end', () => {
        if (res.statusCode >= 400) {
          return reject(new Error(`Image download failed: HTTP ${res.statusCode}`))
        }
        resolve(Buffer.concat(chunks))
      })
    })
    req.on('error', reject)
    req.on('timeout', () => {
      req.destroy()
      reject(new Error('Image download timed out (20s)'))
    })
    req.end()
  })
}

/**
 * Node.js https POST wrapper (no axios needed to keep bundle small)
 * Returns parsed JSON response body.
 */
function _httpsPost(url, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url)
    const opts   = {
      hostname: parsed.hostname,
      port:     parsed.port || 443,
      path:     parsed.pathname + (parsed.search || ''),
      method:   'POST',
      headers:  {
        'Content-Type':   'application/json',
        'Content-Length': Buffer.byteLength(body),
        ...headers,
      },
      timeout: 25000,  // 25s — cloud function max ~30s
    }

    const req = https.request(opts, (res) => {
      let data = ''
      res.on('data', chunk => { data += chunk })
      res.on('end', () => {
        try {
          const json = JSON.parse(data)
          if (res.statusCode >= 400) {
            const err = new Error(json.message || json.error?.message || `HTTP ${res.statusCode}`)
            err.statusCode  = res.statusCode
            err.responseBody = json
            return reject(err)
          }
          resolve(json)
        } catch (e) {
          reject(new Error(`JSON parse error: ${data.slice(0, 200)}`))
        }
      })
    })

    req.on('error', reject)
    req.on('timeout', () => {
      req.destroy()
      reject(new Error('请求超时（25s）'))
    })
    req.write(body)
    req.end()
  })
}

// ─── JSON extractor ──────────────────────────────────────────────────────────
/**
 * Extract JSON object from model output that may be wrapped in markdown code blocks
 */
function _extractJSON(text) {
  if (!text) return null
  // Strip markdown code block if present
  const stripped = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '').trim()
  try { return JSON.parse(stripped) } catch (_) {}
  // Try to find { ... } in text
  const match = stripped.match(/\{[\s\S]*\}/)
  if (match) {
    try { return JSON.parse(match[0]) } catch (_) {}
  }
  return null
}

// ─── Response helpers ─────────────────────────────────────────────────────────
function _ok(data) { return { code: 0, data } }
function _err(code, message) { return { code, message } }
