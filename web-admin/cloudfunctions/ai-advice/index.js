/**
 * cloudfunctions/ai-advice/index.js
 * AI 经营建议云函数 v2 — 统计分析引擎 + 异常检测 + LLM 洞察
 *
 * 核心升级：从硬编码7条规则 → DataInsight 统计分析引擎
 *
 * 支持的 action：
 *   analyzeStats    — 字段类型自动检测 + 数值统计(min/max/mean/median/stdDev)
 *   detectAnomalies — 3σ标准差异常值检测 + 空值/重复检测
 *   generateInsights — 基于统计自动生成业务洞察
 *   scanAdvice      — [保留] 兼容旧版：扫描所有规则，返回建议列表
 *   generateAdvice  — [升级] 注入统计上下文到 LLM prompt
 */

'use strict'

const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

// ─── 主入口 ───────────────────────────────────────────────────────────────
exports.main = async (event, context) => {
  const { action, data } = event

  // Auth: verify token and extract caller info (shop_id)
  const token = event.token || ''
  let caller = null
  if (token) {
    try {
      const authRes = await cloud.callFunction({ name: 'auth-service', data: { action: 'verifyToken', data: { token } } })
      const authResult = authRes.result || {}
      if (authResult.code === 0) caller = authResult.data
    } catch (e) {
      console.warn('[ai-advice] Token verification failed (non-blocking):', e.message)
    }
  }
  const shopId = caller ? (caller.shop_id || null) : null

  try {
    switch (action) {
      case 'analyzeStats':     return await analyzeStats(data, shopId)
      case 'detectAnomalies':  return await detectAnomalies(data, shopId)
      case 'generateInsights': return await generateInsights(data, shopId)
      case 'scanAdvice':       return await scanAdvice(data, shopId)
      case 'generateAdvice':   return await generateAdvice(data, shopId)
      case 'deepAnalysis':     return await deepAnalysis(data, shopId)
      case 'businessAdvice':   return await businessAdvice(data, shopId)
      default:
        return { code: 400, message: `Unknown action: ${action}` }
    }
  } catch (e) {
    console.error(`[ai-advice] action=${action} error:`, e)
    return { code: 500, message: e.message || 'Internal error' }
  }
}

// ═══════════════════════════════════════════════════════════════════════════
//  DataInsight 移植：统计分析引擎
// ═══════════════════════════════════════════════════════════════════════════

async function analyzeStats(data, shopId = null) {
  const materials = data && data.materials
    ? data.materials
    : await fetchMaterials(shopId)

  const rows = materialsToRows(materials)
  const headers = rows.length > 0 ? Object.keys(rows[0]) : []

  const fieldStats = headers.map(field => analyzeField(rows, field))
  const summary = generateSummary(rows, headers, fieldStats)

  return { code: 0, data: { fieldStats, summary } }
}

function analyzeField(rows, field) {
  const values = rows.map(row => row[field])
  const nonNullValues = values.filter(v => v !== null && v !== undefined && v !== '')

  let type = 'string'
  if (nonNullValues.length > 0) {
    const numericCount = nonNullValues.filter(v => !isNaN(Number(v)) && v !== '').length
    const dateCount = nonNullValues.filter(v => isDate(v)).length
    if (numericCount > nonNullValues.length * 0.8) {
      type = 'number'
    } else if (dateCount > nonNullValues.length * 0.8) {
      type = 'date'
    } else if (numericCount > 0 && numericCount < nonNullValues.length * 0.8) {
      type = 'mixed'
    }
  }

  const uniqueValues = new Set(nonNullValues.map(v => String(v)))
  let numericStats = null
  if (type === 'number' && nonNullValues.length > 0) {
    const nums = nonNullValues.map(v => Number(v)).filter(n => !isNaN(n))
    if (nums.length > 0) {
      nums.sort((a, b) => a - b)
      const sum = nums.reduce((a, b) => a + b, 0)
      const mean = sum / nums.length
      const median = nums.length % 2 === 0
        ? (nums[nums.length / 2 - 1] + nums[nums.length / 2]) / 2
        : nums[Math.floor(nums.length / 2)]
      const variance = nums.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / nums.length
      numericStats = {
        min: nums[0],
        max: nums[nums.length - 1],
        mean: Number(mean.toFixed(2)),
        median: Number(median.toFixed(2)),
        stdDev: Number(Math.sqrt(variance).toFixed(2)),
        sum: Number(sum.toFixed(2)),
        count: nums.length
      }
    }
  }

  return {
    field, type,
    count: values.length,
    nullCount: values.length - nonNullValues.length,
    uniqueCount: uniqueValues.size,
    sampleValues: nonNullValues.slice(0, 5).map(v => typeof v === 'string' ? v.substring(0, 30) : v),
    numericStats
  }
}

function isDate(value) {
  if (typeof value === 'string') {
    return /^\d{4}-\d{2}-\d{2}$/.test(value) || /^\d{4}\/\d{2}\/\d{2}$/.test(value)
  }
  if (typeof value === 'number' && value > 3000 && value < 10000) return true
  return false
}

function generateSummary(rows, headers, fieldStats) {
  const nullValues = rows.reduce((acc, row) =>
    acc + headers.filter(h => row[h] === null || row[h] === undefined || row[h] === '').length, 0)
  const rowStrings = rows.map(row => JSON.stringify(row))
  const uniqueRows = new Set(rowStrings)

  return {
    totalRows: rows.length,
    totalColumns: headers.length,
    numericColumns: fieldStats.filter(f => f.type === 'number').length,
    textColumns: fieldStats.filter(f => f.type === 'string').length,
    dateColumns: fieldStats.filter(f => f.type === 'date').length,
    nullValues,
    nullRate: rows.length * headers.length > 0
      ? Number((nullValues / (rows.length * headers.length) * 100).toFixed(1)) : 0,
    duplicateRows: rows.length - uniqueRows.size
  }
}

// ═══════════════════════════════════════════════════════════════════════════
//  DataInsight 移植：异常检测引擎
// ═══════════════════════════════════════════════════════════════════════════

async function detectAnomalies(data, shopId = null) {
  const materials = data && data.materials ? data.materials : await fetchMaterials(shopId)
  const rows = materialsToRows(materials)
  const headers = rows.length > 0 ? Object.keys(rows[0]) : []
  const fieldStats = headers.map(field => analyzeField(rows, field))
  const anomalies = []

  rows.forEach((row, rowIndex) => {
    headers.forEach(field => {
      const value = row[field]
      const stat = fieldStats.find(s => s.field === field)
      if (!stat) return

      if (value === null || value === undefined || value === '') {
        anomalies.push({
          row: rowIndex, field, value: null, type: 'null', severity: 'low',
          description: `第${rowIndex + 1}行 "${field}" 字段为空值`
        })
      }

      if (stat.type === 'number' && stat.numericStats && value !== null && value !== '' && !isNaN(Number(value))) {
        const numValue = Number(value)
        const { mean, stdDev } = stat.numericStats
        if (stdDev > 0 && (numValue < mean - 3 * stdDev || numValue > mean + 3 * stdDev)) {
          anomalies.push({
            row: rowIndex, field, value: numValue, type: 'outlier', severity: 'high',
            description: `第${rowIndex + 1}行 "${field}" 异常值: ${numValue} (均值${mean}, 标准差${stdDev})`
          })
        }
      }
    })
  })

  // 重复行检测
  const rowCounts = {}
  rows.forEach((row, i) => {
    const key = JSON.stringify(row)
    if (!rowCounts[key]) rowCounts[key] = []
    rowCounts[key].push(i)
  })
  Object.entries(rowCounts).forEach(([key, indices]) => {
    if (indices.length > 1) {
      anomalies.push({
        row: indices[0], field: '(全行)', value: null, type: 'duplicate', severity: 'medium',
        description: `第${indices.map(i => i + 1).join(', ')}行数据完全重复（共${indices.length}次）`
      })
    }
  })

  return {
    code: 0,
    data: {
      anomalies,
      stats: {
        total: anomalies.length,
        byType: { null: anomalies.filter(a => a.type === 'null').length, outlier: anomalies.filter(a => a.type === 'outlier').length, duplicate: anomalies.filter(a => a.type === 'duplicate').length },
        bySeverity: { high: anomalies.filter(a => a.severity === 'high').length, medium: anomalies.filter(a => a.severity === 'medium').length, low: anomalies.filter(a => a.severity === 'low').length }
      }
    }
  }
}

// ═══════════════════════════════════════════════════════════════════════════
//  DataInsight 移植：自动洞察生成
// ═══════════════════════════════════════════════════════════════════════════

async function generateInsights(data, shopId = null) {
  const materials = data && data.materials ? data.materials : await fetchMaterials(shopId)
  const rows = materialsToRows(materials)
  const headers = rows.length > 0 ? Object.keys(rows[0]) : []
  const fieldStats = headers.map(field => analyzeField(rows, field))
  const summary = generateSummary(rows, headers, fieldStats)
  const insights = []
  const now = Date.now()

  if (summary.totalRows === 0) {
    insights.push({ category: 'data_quality', severity: 'high', title: '数据为空', description: '素材库为空，请先添加商品数据', action: 'add_materials' })
  } else {
    if (summary.nullRate > 10) {
      insights.push({ category: 'data_quality', severity: 'medium', title: `空值率偏高 (${summary.nullRate}%)`, description: `数据中存在 ${summary.nullValues} 个空值，建议完善商品信息`, action: 'fill_nulls' })
    }
    if (summary.duplicateRows > 0) {
      insights.push({ category: 'data_quality', severity: 'medium', title: `检测到 ${summary.duplicateRows} 行重复数据`, description: '建议去重处理，避免统计偏差', action: 'remove_duplicates' })
    }

    const numericFields = fieldStats.filter(f => f.type === 'number' && f.numericStats)
    numericFields.forEach(field => {
      const s = field.numericStats
      if (s && s.count > 0) {
        const zeroCount = rows.filter(r => Number(r[field.field]) === 0).length
        if (zeroCount > summary.totalRows * 0.3) {
          insights.push({ category: 'numeric_analysis', severity: 'medium', title: `"${field.field}" 零值比例高 (${Math.round(zeroCount / summary.totalRows * 100)}%)`, description: `${zeroCount}/${summary.totalRows} 条数据的 ${field.field} 为0`, action: 'check_zero_values' })
        }
        if (field.field === 'price' && s.max > s.mean * 5) {
          insights.push({ category: 'price_analysis', severity: 'high', title: `价格差异过大 (均值¥${s.mean}, 最高¥${s.max})`, description: `最高价是均价的 ${(s.max / s.mean).toFixed(1)} 倍，建议检查是否为录入错误`, action: 'review_prices' })
        }
      }
    })

    const untagged = materials.filter(m => !m.tags || m.tags.length === 0).length
    if (untagged > 0) {
      insights.push({ category: 'tag_analysis', severity: untagged > summary.totalRows * 0.3 ? 'high' : 'medium', title: `${untagged} 个素材未打标签`, description: `占比 ${Math.round(untagged / summary.totalRows * 100)}%，建议完善标签以便分类管理`, action: 'add_tags' })
    }

    const stockField = fieldStats.find(f => f.field === 'stock')
    if (stockField && stockField.numericStats && stockField.numericStats.min < 5) {
      const lowStockCount = materials.filter(m => { const s = getStockValue(m); return s !== null && s > 0 && s < 5 }).length
      if (lowStockCount > 0) {
        insights.push({ category: 'inventory', severity: 'high', title: `${lowStockCount} 个素材库存不足`, description: '库存低于5件的商品建议补货', action: 'restock' })
      }
    }

    const expiringCount = materials.filter(m => {
      if (!m.expiry_date && !m.expire_date) return false
      const d = new Date(m.expiry_date || m.expire_date)
      if (isNaN(d.getTime())) return false
      const daysLeft = Math.ceil((d - now) / 86400000)
      return daysLeft > 0 && daysLeft <= 14
    }).length
    if (expiringCount > 0) {
      insights.push({ category: 'expiry', severity: 'high', title: `${expiringCount} 个素材即将过期（14天内）`, description: '建议尽快处理或下架即将过期的商品', action: 'handle_expiring' })
    }
  }

  return { code: 0, data: { insights, summary } }
}

// ═══════════════════════════════════════════════════════════════════════════
//  [保留] 旧版规则扫描 — 向后兼容
// ═══════════════════════════════════════════════════════════════════════════

async function scanAdvice(data, shopId = null) {
  const materials = data && data.materials ? data.materials : await fetchMaterials(shopId)
  const now = Date.now()
  const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000
  const fourteenDaysAgo = now - 14 * 24 * 60 * 60 * 1000
  const adviceList = []

  for (const item of materials) {
    const createdAt = parseTimestamp(item.createdAt)
    const tags = item.tags || []
    const relations = item.relations || {}
    const pairing = relations.pairing || []
    const price = Number(item.price || 0)
    const stock = getStockValue(item)

    if (createdAt && createdAt > thirtyDaysAgo && tags.length < 2) {
      adviceList.push({ type: 'cold_start', priority: 'high', title: '新素材需完善标签', description: `素材「${item.name || '未命名'}」添加不足30天，标签不完整`, suggestion: '建议添加至少2个标签，提高推荐匹配度', materialId: item._id, action: 'edit_tags' })
    }
    if (pairing.length === 0 && tags.length >= 1) {
      adviceList.push({ type: 'no_pairing', priority: 'medium', title: '建议搭配销售', description: `素材「${item.name || '未命名'}」没有关联推荐商品`, suggestion: '可考虑添加同品类或互补商品', materialId: item._id, action: 'add_pairing' })
    }
    if (createdAt && createdAt < fourteenDaysAgo && item.status === 'pending') {
      adviceList.push({ type: 'aging', priority: 'high', title: '素材待审核超时', description: `素材「${item.name || '未命名'}」等待审核超过14天`, suggestion: '建议尽快审核或下架', materialId: item._id, action: 'review' })
    }
    if (tags.length === 0) {
      adviceList.push({ type: 'no_tags', priority: 'medium', title: '素材缺少分类标签', description: `素材「${item.name || '未命名'}」没有任何标签`, suggestion: '建议添加分类标签以便管理', materialId: item._id, action: 'edit_tags' })
    }
    if (stock !== null && stock < 5 && price > 0) {
      adviceList.push({ type: 'low_stock', priority: 'high', title: '库存不足', description: `素材「${item.name || '未命名'}」库存仅剩 ${stock} 件`, suggestion: '建议补货', materialId: item._id, action: 'restock' })
    }
    if (price > 0) {
      const activeItems = materials.filter(m => Number(m.price) > 0)
      if (activeItems.length > 0) {
        const avgPrice = activeItems.reduce((s, m) => s + Number(m.price), 0) / activeItems.length
        if (avgPrice > 0 && (price > avgPrice * 1.3 || price < avgPrice * 0.7)) {
          adviceList.push({ type: 'price_anomaly', priority: 'medium', title: '价格偏离均价', description: `素材「${item.name || '未命名'}」价格 ¥${price}，均价 ¥${avgPrice.toFixed(0)}`, suggestion: price > avgPrice * 1.3 ? '价格偏高，考虑是否合理' : '价格偏低，注意利润空间', materialId: item._id, action: 'review_price' })
        }
      }
    }
  }

  return { code: 0, data: { adviceList, total: adviceList.length } }
}

// ═══════════════════════════════════════════════════════════════════════════
//  [升级] LLM 洞察生成 — 注入统计上下文
// ═══════════════════════════════════════════════════════════════════════════

async function generateAdvice(data, shopId = null) {
  const materials = data && data.materials ? data.materials : await fetchMaterials(shopId)
  const rows = materialsToRows(materials)
  const headers = rows.length > 0 ? Object.keys(rows[0]) : []
  const fieldStats = headers.map(field => analyzeField(rows, field))
  const summary = generateSummary(rows, headers, fieldStats)

  // 异常值列表
  const outlierList = []
  fieldStats.forEach(f => {
    if (f.type === 'number' && f.numericStats && f.numericStats.stdDev > 0) {
      const s = f.numericStats
      const outliers = rows.filter(r => {
        const v = Number(r[f.field])
        return !isNaN(v) && (v < s.mean - 3 * s.stdDev || v > s.mean + 3 * s.stdDev)
      })
      if (outliers.length > 0) {
        outlierList.push(`「${f.field}」有 ${outliers.length} 个异常值（超出3倍标准差）`)
      }
    }
  })

  const prompt = `你是一个专业的数据分析和经营顾问。请基于以下素材数据的统计分析结果，给出经营建议。

## 数据概览
- 素材总数: ${summary.totalRows}
- 总列数: ${summary.totalColumns}
- 数值列: ${summary.numericColumns}
- 空值数: ${summary.nullValues} (空值率 ${summary.nullRate}%)
- 重复数据: ${summary.duplicateRows} 行

## 字段分析
${fieldStats.filter(f => f.type === 'number' && f.numericStats).map(f => {
  const s = f.numericStats
  return `- 「${f.field}」: 范围 ${s.min}~${s.max}, 均值 ${s.mean}, 标准差 ${s.stdDev}`
}).join('\n')}

## 异常值
${outlierList.length > 0 ? outlierList.map(o => `- ${o}`).join('\n') : '无显著异常值'}

## 请给出经营建议
重点关注：1.数据质量 2.库存和效期风险 3.价格策略 4.标签完善 5.可操作建议
请用简洁中文回答，每条建议1-2句话。`

  const DASHSCOPE_API_KEY = process.env.DASHSCOPE_API_KEY
  if (!DASHSCOPE_API_KEY) return { code: 500, message: '缺少 DASHSCOPE_API_KEY' }

  try {
    const result = await httpsPost(
      'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
      JSON.stringify({
        model: 'qwen-plus',
        messages: [
          { role: 'system', content: '你是专业的数据分析和经营顾问，基于统计分析结果给出可操作的经营建议。' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.7,
        max_tokens: 1000
      }),
      { 'Content-Type': 'application/json', 'Authorization': `Bearer ${DASHSCOPE_API_KEY}` }
    )

    if (result.choices && result.choices[0]) {
      return { code: 0, data: { advice: result.choices[0].message.content, statsContext: { fieldStats, summary } } }
    }
    return { code: 500, message: 'LLM 返回格式异常' }
  } catch (e) {
    console.error('[ai-advice] LLM call failed:', e)
    return { code: 500, message: `AI 建议生成失败: ${e.message}` }
  }
}

// ═══════════════════════════════════════════════════════════════════════════
//  辅助函数
// ═══════════════════════════════════════════════════════════════════════════

async function fetchMaterials(shopId) {
  let query = { status: _.neq('deleted') }
  if (shopId) query.shop_id = shopId
  const res = await db.collection('materials').where(query).limit(500).get()
  return res.data || []
}

function materialsToRows(materials) {
  return materials.map(m => ({
    _id: m._id || '', name: m.name || '',
    price: m.price !== undefined && m.price !== null ? Number(m.price) : '',
    stock: m.stock !== undefined && m.stock !== null ? Number(m.stock) : '',
    tags: m.tags ? m.tags.join(', ') : '',
    status: m.status || 'pending', category: m.category || '',
    createdAt: m.createdAt || '',
    expiry_date: m.expiry_date || m.expire_date || ''
  }))
}

function parseTimestamp(ts) {
  if (!ts) return null
  if (typeof ts === 'number') return ts
  if (typeof ts === 'string') { const d = new Date(ts); return isNaN(d.getTime()) ? null : d.getTime() }
  return null
}

function getStockValue(item) {
  if (item.stock !== undefined && item.stock !== null && item.stock !== '') {
    const n = Number(item.stock); if (!isNaN(n)) return n
  }
  const STOCK_KEYS = ['stock', 'qty', 'quantity']
  const fields = item.custom_fields || []
  for (const f of fields) {
    if (STOCK_KEYS.includes((f.key || '').toLowerCase()) && f.value !== undefined && f.value !== '') {
      const n = Number(f.value); if (!isNaN(n)) return n
    }
  }
  return null
}

function httpsPost(url, body, headers) {
  return new Promise((resolve, reject) => {
    const https = require('https')
    const urlObj = new URL(url)
    const req = https.request({ hostname: urlObj.hostname, path: urlObj.pathname, method: 'POST', headers }, (res) => {
      let data = ''
      res.on('data', chunk => data += chunk)
      res.on('end', () => { try { resolve(JSON.parse(data)) } catch (e) { reject(new Error(`解析失败: ${data.slice(0, 200)}`)) } })
    })
    req.on('error', reject)
    req.write(body)
    req.end()
  })
}


// ══════════════════════════════════════════════════════════════════════════�?
//  [新增] 深度分析引擎 (V2.1)
// ══════════════════════════════════════════════════════════════════════════�?

function pearsonCorrelation(pairs) {
  const n = pairs.length;
  if (n < 2) return 0;
  const sumX = pairs.reduce((s, p) => s + p[0], 0);
  const sumY = pairs.reduce((s, p) => s + p[1], 0);
  const sumXY = pairs.reduce((s, p) => s + p[0] * p[1], 0);
  const sumX2 = pairs.reduce((s, p) => s + p[0] * p[0], 0);
  const sumY2 = pairs.reduce((s, p) => s + p[1] * p[1], 0);
  const numerator = n * sumXY - sumX * sumY;
  const denominator = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));
  return denominator === 0 ? 0 : numerator / denominator;
}

function calculateCorrelations(rows, fieldStats) {
  const numericFields = fieldStats.filter(f => f.type === 'number' && f.numericStats).slice(0, 10);
  const correlations = [];
  for (let i = 0; i < numericFields.length; i++) {
    for (let j = i + 1; j < numericFields.length; j++) {
      const pairs = [];
      rows.forEach(row => {
        const v1 = Number(row[numericFields[i].field]);
        const v2 = Number(row[numericFields[j].field]);
        if (!isNaN(v1) && !isNaN(v2)) pairs.push([v1, v2]);
      });
      if (pairs.length >= 5) {
        const coef = pearsonCorrelation(pairs);
        if (Math.abs(coef) > 0.3) {
          correlations.push({
            field1: numericFields[i].field, field2: numericFields[j].field,
            coefficient: Math.round(coef * 1000) / 1000,
            strength: Math.abs(coef) > 0.7 ? 'strong' : Math.abs(coef) > 0.5 ? 'moderate' : 'weak',
            direction: coef > 0 ? 'positive' : 'negative'
          });
        }
      }
    }
  }
  return correlations.sort((a, b) => Math.abs(b.coefficient) - Math.abs(a.coefficient));
}

function analyzeTrends(rows, fieldStats) {
  const trends = [];
  fieldStats.filter(f => f.type === 'number' && f.numericStats).slice(0, 5).forEach(stat => {
    const values = rows.map(r => Number(r[stat.field])).filter(v => !isNaN(v));
    if (values.length < 3) return;
    const mid = Math.floor(values.length / 2);
    const firstMean = values.slice(0, mid).reduce((a, b) => a + b, 0) / mid;
    const secondMean = values.slice(mid).reduce((a, b) => a + b, 0) / (values.length - mid);
    const changeRate = firstMean !== 0 ? ((secondMean - firstMean) / Math.abs(firstMean)) * 100 : 0;
    const mean = stat.numericStats.mean;
    const variance = values.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / values.length;
    const stdDev = Math.sqrt(variance);
    const cv = mean !== 0 ? (stdDev / Math.abs(mean)) * 100 : 0;
    
    let direction = 'stable';
    if (Math.abs(changeRate) < 5) direction = 'stable';
    else if (cv > 50) direction = 'volatile';
    else if (changeRate > 5) direction = 'up';
    else direction = 'down';
    
    trends.push({
      field: stat.field, direction, changeRate: Math.round(changeRate * 10) / 10,
      description: direction === 'stable' ? '保持稳定' : '变化明显'
    });
  });
  return trends;
}


function calculateSkewness(nums, mean) {
  const n = nums.length;
  if (n < 3) return 0;
  const stdDev = Math.sqrt(nums.reduce((a, v) => a + Math.pow(v - mean, 2), 0) / n);
  if (stdDev === 0) return 0;
  const skew = nums.reduce((a, v) => a + Math.pow((v - mean) / stdDev, 3), 0) / n;
  return Math.round(skew * 1000) / 1000;
}

function calculateKurtosis(nums, mean) {
  const n = nums.length;
  if (n < 4) return 0;
  const stdDev = Math.sqrt(nums.reduce((a, v) => a + Math.pow(v - mean, 2), 0) / n);
  if (stdDev === 0) return 0;
  const kurt = nums.reduce((a, v) => a + Math.pow((v - mean) / stdDev, 4), 0) / n - 3;
  return Math.round(kurt * 1000) / 1000;
}

function analyzeDistributions(rows, fieldStats) {
  const distributions = [];
  fieldStats.filter(f => f.type === 'number' && f.numericStats).forEach(stat => {
    const nums = rows.map(r => Number(r[stat.field])).filter(v => !isNaN(v));
    if (nums.length < 5) return;
    const mean = stat.numericStats.mean;
    const skewness = calculateSkewness(nums, mean);
    const kurtosis = calculateKurtosis(nums, mean);
    let type = 'normal';
    if (Math.abs(skewness) > 1) type = skewness > 0 ? 'skewed_right' : 'skewed_left';
    else if (Math.abs(skewness) > 0.5) type = skewness > 0 ? 'moderately_skewed_right' : 'moderately_skewed_left';
    else if (kurtosis > 1) type = 'heavy_tailed';
    else if (kurtosis < -1) type = 'light_tailed';
    let desc = 'Distribution close to normal';
    if (type === 'skewed_right') desc = 'Right-skewed, minority values significantly higher';
    else if (type === 'skewed_left') desc = 'Left-skewed, minority values significantly lower';
    else if (type === 'heavy_tailed') desc = 'Heavy-tailed, more extreme values';
    else if (type === 'light_tailed') desc = 'Light-tailed, fewer extreme values';
    distributions.push({ field: stat.field, type, skewness, kurtosis, description: desc });
  });
  return distributions;
}

function generateKeyFindings(fieldStats, summary, correlations, trends, distributions, healthScore) {
  const findings = [];
  const totalCells = summary.totalRows * summary.totalColumns;
  if (totalCells > 0 && summary.nullValues > 0) {
    const nullRate = Math.round(summary.nullValues / totalCells * 100);
    if (nullRate > 10) {
      findings.push({
        severity: 'warning', category: 'quality',
        title: 'Null rate too high (' + nullRate + '%)',
        detail: summary.nullValues + ' null values across fields',
        impact: 'Affects statistical accuracy',
        suggestion: 'Prioritize filling core business fields',
        relatedFields: fieldStats.filter(function(f) { return f.nullCount > 0; }).slice(0, 3).map(function(f) { return f.field; })
      });
    }
  }
  if (summary.duplicateRows > 0) {
    findings.push({
      severity: 'warning', category: 'quality',
      title: summary.duplicateRows + ' duplicate rows detected',
      detail: 'Duplicate data skews statistics',
      impact: 'May over-weight certain samples',
      suggestion: 'Deduplicate before analysis',
      relatedFields: []
    });
  }
  correlations.slice(0, 3).forEach(function(cor) {
    if (Math.abs(cor.coefficient) > 0.7) {
      findings.push({
        severity: 'info', category: 'correlation',
        title: cor.field1 + ' and ' + cor.field2 + ' strongly correlated (' + cor.coefficient + ')',
        detail: cor.direction + ' correlation',
        impact: 'One field can predict the other',
        suggestion: cor.direction === 'positive' ? 'Monitor both fields together' : 'Watch the inverse relationship',
        relatedFields: [cor.field1, cor.field2]
      });
    }
  });
  trends.forEach(function(t) {
    if (t.direction === 'up' || t.direction === 'down') {
      findings.push({
        severity: t.direction === 'down' ? 'warning' : 'positive',
        category: 'trend',
        title: t.field + (t.direction === 'up' ? ' trending up' : ' trending down') + ' (' + t.changeRate + '%)',
        detail: t.description,
        impact: t.direction === 'down' ? 'Decline may impact business' : 'Positive growth trend',
        suggestion: t.direction === 'down' ? 'Analyze root cause' : 'Maintain current strategy',
        relatedFields: [t.field]
      });
    }
  });
  distributions.filter(function(d) { return d.type.indexOf('skewed') >= 0 || d.type === 'heavy_tailed'; }).forEach(function(d) {
    findings.push({
      severity: 'info', category: 'distribution',
      title: d.field + ': ' + d.description,
      detail: 'Skewness: ' + d.skewness + ', Kurtosis: ' + d.kurtosis,
      impact: 'Non-normal distribution affects representativeness',
      suggestion: 'Also monitor median and mode',
      relatedFields: [d.field]
    });
  });
  if (healthScore.overall >= 80) {
    findings.push({
      severity: 'positive', category: 'quality',
      title: 'Data quality is good (score: ' + healthScore.overall + ')',
      detail: 'Completeness and quality are both good',
      impact: 'High confidence in analysis results',
      suggestion: 'Continue maintaining data standards',
      relatedFields: []
    });
  } else if (healthScore.overall < 60) {
    findings.push({
      severity: 'critical', category: 'quality',
      title: 'Data quality needs improvement (score: ' + healthScore.overall + ')',
      detail: 'Too many null or duplicate values',
      impact: 'Analysis may have significant bias',
      suggestion: 'Improve data entry process',
      relatedFields: []
    });
  }
  return findings;
}
function recommendCharts(fieldStats, distributions) {
  const charts = [];
  const numericFields = fieldStats.filter(f => f.type === 'number' && f.numericStats);
  const textFields = fieldStats.filter(f => f.type === 'string' && f.uniqueCount <= 30 && f.uniqueCount >= 2);
  const dateFields = fieldStats.filter(f => f.type === 'date');
  if (textFields.length > 0 && numericFields.length > 0) {
    charts.push({ chartType: 'bar', title: textFields[0].field + ' vs ' + numericFields[0].field, xField: textFields[0].field, yField: numericFields[0].field, reason: 'Category comparison', priority: 'high' });
  }
  if (numericFields.length >= 2) {
    charts.push({ chartType: 'scatter', title: numericFields[0].field + ' vs ' + numericFields[1].field, xField: numericFields[0].field, yField: numericFields[1].field, reason: 'Correlation exploration', priority: 'high' });
  }
  if (dateFields.length > 0 && numericFields.length > 0) {
    charts.push({ chartType: 'line', title: numericFields[0].field + ' over time', xField: dateFields[0].field, yField: numericFields[0].field, reason: 'Time trend observation', priority: 'high' });
  }
  const fewCat = textFields.filter(f => f.uniqueCount <= 8);
  if (fewCat.length > 0 && numericFields.length > 0) {
    charts.push({ chartType: 'pie', title: fewCat[0].field + ' distribution', xField: fewCat[0].field, yField: numericFields[0].field, reason: 'Show category proportions', priority: 'medium' });
  }
  if (dateFields.length > 0 && numericFields.length >= 2) {
    charts.push({ chartType: 'area', title: 'Multi-metric cumulative trend', xField: dateFields[0].field, yField: numericFields[0].field + '+' + numericFields[1].field, reason: 'Show cumulative changes', priority: 'medium' });
  }
  if (numericFields.length >= 3) {
    charts.push({ chartType: 'radar', title: 'Multi-dimension evaluation', xField: 'metric', yField: numericFields.slice(0, 5).map(f => f.field).join(','), reason: 'Comprehensive multi-dimension view', priority: 'medium' });
  }
  if (numericFields.length >= 3) {
    charts.push({ chartType: 'heatmap', title: 'Correlation heatmap', xField: 'fieldA', yField: 'fieldB', reason: 'Show correlation between all numeric fields', priority: 'low' });
  }
  if (textFields.length >= 2 && numericFields.length > 0) {
    charts.push({ chartType: 'funnel', title: textFields[0].field + ' conversion funnel', xField: textFields[0].field, yField: numericFields[0].field, reason: 'Analyze conversion at each stage', priority: 'low' });
  }
  return charts;
}}

async function deepAnalysis(data, shopId) {
  const materials = data && data.materials ? data.materials : await fetchMaterials(shopId);
  const rows = materialsToRows(materials);
  const headers = rows.length > 0 ? Object.keys(rows[0]) : [];
  const fieldStats = headers.map(field => analyzeField(rows, field));
  const summary = generateSummary(rows, headers, fieldStats);
  
  // 健康评分
  const totalCells = summary.totalRows * summary.totalColumns;
  const completeness = totalCells > 0 ? Math.round(((totalCells - summary.nullValues) / totalCells) * 100) : 100;
  const dupRatio = summary.duplicateRows / Math.max(summary.totalRows, 1);
  const quality = Math.round(Math.max(0, (1 - dupRatio) * 100));
  const healthScore = {
    overall: Math.round(completeness * 0.6 + quality * 0.4),
    completeness, quality,
    consistency: Math.round(Math.max(0, 100 - (summary.duplicateRows / Math.max(summary.totalRows, 1)) * 200 - fieldStats.filter(function(f) { return f.type === "mixed"; }).length * 5)),
    usability: Math.round(summary.totalRows > 0 ? Math.min(100, (fieldStats.filter(function(f) { return f.type !== "string"; }).length / Math.max(summary.totalColumns, 1)) * 100 + (summary.totalRows > 50 ? 20 : 0)) : 50)
  };
  
  // 深度指标
  const correlations = calculateCorrelations(rows, fieldStats);
  const trends = analyzeTrends(rows, fieldStats);
  const distributions = analyzeDistributions(rows, fieldStats);
  const charts = recommendCharts(fieldStats, distributions);
  const actionItems = generateActionItems(healthScore, summary, fieldStats);
  const dataProfile = generateDataProfile(fieldStats, summary);
  const keyFindings = generateKeyFindings(fieldStats, summary, correlations, trends, distributions, healthScore);
  
  return { code: 0, data: { healthScore, correlations, trends, distributions, charts, actionItems, dataProfile, keyFindings, summary, fieldStats } };
}

async function businessAdvice(data, shopId) {
  const res = await deepAnalysis(data, shopId);
  if (res.code !== 0) return res;
  
  const { healthScore, correlations, trends, distributions, actionItems, dataProfile, keyFindings, summary } = res.data;
  
  // 构建业务上下�?
  const businessContext = `
  【业务场景识别�?
  - 行业推断: ${dataProfile.suggestedIndustry}
  - 数据规模: ${dataProfile.scaleFeature} (${summary.totalRows}�?
  - 健康评分: ${healthScore.overall}/100
  - 关键趋势: ${trends.map(t => t.field + ' ' + t.direction).join(', ') || '无显著趋�?}
  - 强相关�? ${correlations.slice(0, 3).map(c => c.field1 + ' <-> ' + c.field2).join(', ') || '无明显相�?}
  `;

  // 专家�?Prompt (基于 DataInsight)
  const prompt = `
  你是一位资深业务数据分析师。请基于以下统计分析，给出深度经营建议�?
  核心原则：业务锚点优先、分层分析、行动导向�?
  
  ${businessContext}
  
  【字段统计�?
  ${res.data.fieldStats ? res.data.fieldStats.filter(f => f.type === 'number').map(f => 
    `${f.field}: 范围 ${f.numericStats.min}~${f.numericStats.max}, 均�?${f.numericStats.mean}`
  ).join('\n') : '�?}

  请按以下结构输出建议�?
  1. 核心发现�?-2句）：数据告诉了我们什么�?
  2. 风险与机会（2-3点）：具体的业务洞察�?
  3. 可执行建议（按本�?本月/本季度分层）�?
  4. 数据局限说明：当前分析的不足�?
  回答要具体、有数字支撑，不要空洞的套话�?
  `;

  const DASHSCOPE_API_KEY = process.env.DASHSCOPE_API_KEY;
  if (!DASHSCOPE_API_KEY) return { code: 500, message: '缺少 DASHSCOPE_API_KEY' };

  try {
    const result = await httpsPost(
      'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
      JSON.stringify({
        model: 'qwen-plus',
        messages: [
          { role: 'system', content: '你是专业的数据分析和经营顾问，基于统计分析结果给出可操作的经营建议�? },
          { role: 'user', content: prompt }
        ],
        temperature: 0.5,
        max_tokens: 1500
      }),
      { 'Content-Type': 'application/json', 'Authorization': `Bearer ${DASHSCOPE_API_KEY}` }
    );

    if (result.choices && result.choices[0]) {
      return { code: 0, data: { advice: result.choices[0].message.content, deepAnalysis: res.data } };
    }
    return { code: 500, message: 'LLM 返回异常' };
  } catch (e) {
    return { code: 500, message: 'AI 建议生成失败' };
  }
}
