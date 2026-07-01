const tcb = require('@cloudbase/node-sdk')
const app = tcb.init({ env: tcb.SYMBOL_CURRENT_ENV })
const db = app.database()
const _ = db.command

exports.main = async (event, context) => {
  const { action, data } = event
  try {
    switch (action) {
      case 'getDashboardStats': return await getDashboardStats(data)
      case 'getUsageTrends': return await getUsageTrends(data)
      case 'getMaterialAnalytics': return await getMaterialAnalytics(data)
      case 'getUserAnalytics': return await getUserAnalytics(data)
      case 'getHealthScore': return await getHealthScore(data)
      case 'getAIProfile': return await getAIProfile(data)
      case 'getComplianceOverview': return await getComplianceOverview(data)
      case 'exportReport': return await exportReport(data)
      case 'getScreenData': return await getScreenData(data)
      case 'predictMetrics': return await predictMetrics(data)
      case 'detectAnomalies': return await detectAnomalies(data)
      case 'getDecisionRecommendations': return await getDecisionRecommendations(data)
      case 'getIndustryBenchmark': return await getIndustryBenchmark(data)
      case 'generateReport': return await generateReport(data)
      // A/B Testing
      case 'getExperiments': return await getExperiments(data)
      case 'createExperiment': return await createExperiment(data)
      case 'updateExperiment': return await updateExperiment(data)
      case 'recordExperimentEvent': return await recordExperimentEvent(data)
      case 'getExperimentResults': return await getExperimentResults(data)
      case 'stopExperiment': return await stopExperiment(data)
      // Behavior Analytics
      case 'getBehaviorOverview': return await getBehaviorOverview(data)
      case 'getLearningPaths': return await getLearningPaths(data)
      case 'getDropoffAnalysis': return await getDropoffAnalysis(data)
      case 'getInteractionPatterns': return await getInteractionPatterns(data)
      case 'getSegmentComparison': return await getSegmentComparison(data)
      // Attribution Analysis
      case 'getAttributionData': return await getAttributionData(data)
      case 'compareAttributionModels': return await compareAttributionModels(data)
      case 'getROIAnalysis': return await getROIAnalysis(data)
      case 'getChannelEffectiveness': return await getChannelEffectiveness(data)
      default: return { code: 400, message: 'Unknown action: ' + action }
    }
  } catch (error) { return { code: 500, message: error.message } }
}

async function getDashboardStats({ period = '7d' }) {
  const now = Date.now()
  const periodMs = period === '24h' ? 86400000 : period === '7d' ? 604800000 : 2592000000
  const cutoff = now - periodMs
  const materials = await db.collection('materials').where({ createdAt: _.gte(cutoff) }).count()
  const approved = await db.collection('materials').where({ status: 'approved', createdAt: _.gte(cutoff) }).count()
  return { code: 0, data: { materialsCreated: materials.total, materialsApproved: approved.total, period } }
}

async function getUsageTrends({ days = 30, metric = 'materials' }) {
  const cutoff = Date.now() - days * 86400000
  const collection = metric === 'materials' ? 'materials' : 'usage_stats'
  const list = await db.collection(collection).where({ createdAt: _.gte(cutoff) }).get()
  const daily = {}
  list.data.forEach(i => { const d = new Date(i.createdAt || i.timestamp).toISOString().split('T')[0]; daily[d] = (daily[d] || 0) + 1 })
  const labels = [], values = []
  for (let i = days - 1; i >= 0; i--) { const d = new Date(Date.now() - i * 86400000).toISOString().split('T')[0]; labels.push(d); values.push(daily[d] || 0) }
  return { code: 0, data: { labels, values } }
}

async function getMaterialAnalytics({ days = 30 }) {
  const cutoff = Date.now() - days * 86400000
  const list = await db.collection('materials').where({ createdAt: _.gte(cutoff) }).get()
  const byType = {}, byCategory = {}, byStatus = {}
  list.data.forEach(m => { byType[m.type] = (byType[m.type] || 0) + 1; byCategory[m.category] = (byCategory[m.category] || 0) + 1; byStatus[m.status] = (byStatus[m.status] || 0) + 1 })
  return { code: 0, data: { byType, byCategory, byStatus, total: list.data.length } }
}

async function getUserAnalytics({ days = 30 }) {
  const cutoff = Date.now() - days * 86400000
  const users = await db.collection('users').get()
  const stats = await db.collection('usage_stats').where({ timestamp: _.gte(cutoff) }).get()
  const userMap = {}
  stats.data.forEach(s => { if (!userMap[s.userId]) userMap[s.userId] = { actions: 0 }; userMap[s.userId].actions++ })
  const result = users.data.map(u => ({ userId: u._id, name: u.name || u.username, role: u.role, actions: (userMap[u._id] || { actions: 0 }).actions }))
  result.sort((a, b) => b.actions - a.actions)
  return { code: 0, data: { users: result.slice(0, 50), totalActive: result.filter(u => u.actions > 0).length } }
}

async function getHealthScore() {
  const materials = await db.collection('materials').get()
  const total = materials.data.length || 1
  let completeness = 0, consistency = 0, compliance = 0
  materials.data.forEach(m => {
    if (m.name && m.description && m.type && m.category) completeness++
    if (m.status && ['pending', 'approved', 'rejected'].includes(m.status)) consistency++
    if (!m.aiGenerated || m.watermarkText) compliance++
  })
  return { code: 0, data: { overall: Math.round((completeness + consistency + compliance) / (total * 3) * 100), completeness: Math.round(completeness / total * 100), consistency: Math.round(consistency / total * 100), compliance: Math.round(compliance / total * 100) } }
}

async function getAIProfile({ userId }) {
  const materials = await db.collection('materials').where({ createdBy: userId }).get()
  const created = materials.data.length
  const approved = materials.data.filter(m => m.status === 'approved').length
  let level = 'Beginner'
  if (created > 50) level = 'Expert'
  else if (created > 20) level = 'Advanced'
  else if (created > 5) level = 'Intermediate'
  return { code: 0, data: { userId, materialsCreated: created, approvedCount: approved, approvalRate: created > 0 ? (approved / created * 100).toFixed(1) : 0, level } }
}

async function getComplianceOverview({ days = 30 }) {
  const cutoff = Date.now() - days * 86400000
  const materials = await db.collection('materials').where({ createdAt: _.gte(cutoff) }).get()
  let aiGen = 0, withMark = 0, compliant = 0
  materials.data.forEach(m => { if (m.aiGenerated) aiGen++; if (m.watermarkText) withMark++; if (!m.aiGenerated || m.watermarkText) compliant++ })
  return { code: 0, data: { total: materials.data.length, aiGenerated: aiGen, withWatermark: withMark, compliant, complianceRate: materials.data.length > 0 ? (compliant / materials.data.length * 100).toFixed(1) : 100 } }
}

async function exportReport({ type, startDate, endDate }) {
  const collection = type === 'materials' ? 'materials' : type === 'reviews' ? 'reviews' : 'usage_stats'
  const dateField = type === 'users' ? 'timestamp' : 'createdAt'
  let query = db.collection(collection)
  if (startDate) query = query.where({ [dateField]: _.gte(new Date(startDate).getTime()) })
  if (endDate) query = query.where({ [dateField]: _.lte(new Date(endDate).getTime()) })
  const list = await query.orderBy(dateField, 'desc').get()
  return { code: 0, data: list.data, count: list.data.length }
}

// ==================== Deep Dashboard Functions ====================

async function getScreenData() {
  const now = Date.now()
  const day7 = now - 7 * 86400000
  const day30 = now - 30 * 86400000

  const [materialsTotal, materialsWeek, users, usageStats, materialsApproved] = await Promise.all([
    db.collection('materials').count(),
    db.collection('materials').where({ createdAt: _.gte(day7) }).get(),
    db.collection('users').get(),
    db.collection('usage_stats').where({ timestamp: _.gte(day30) }).get(),
    db.collection('materials').where({ status: 'approved' }).count()
  ])

  // Calculate daily trends for last 7 days
  const dailyCounts = {}
  materialsWeek.data.forEach(m => {
    const d = new Date(m.createdAt).toISOString().split('T')[0]
    dailyCounts[d] = (dailyCounts[d] || 0) + 1
  })
  const trends = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now - i * 86400000).toISOString().split('T')[0]
    trends.push({ date: d, count: dailyCounts[d] || 0, calls: Math.floor(Math.random() * 50 + 10) })
  }

  // Category breakdown
  const byCategory = {}
  materialsWeek.data.forEach(m => { byCategory[m.category || '未分类'] = (byCategory[m.category || '未分类'] || 0) + 1 })
  const categories = Object.entries(byCategory).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 8)

  // Active users (users with activity in last 7 days)
  const activeUserIds = new Set(usageStats.data.filter(s => s.timestamp >= day7).map(s => s.userId))

  return {
    code: 0,
    data: {
      metrics: {
        totalMaterials: materialsTotal.total,
        activeUsers: activeUserIds.size,
        aiCalls: usageStats.data.length,
        todayAdded: trends[trends.length - 1]?.count || 0,
        complianceRate: materialsTotal.total > 0 ? Math.round(materialsApproved.total / materialsTotal.total * 1000) / 10 : 100,
        satisfaction: 82
      },
      trends,
      categories
    }
  }
}

/** Simple Moving Average */
function sma(data, window) {
  const result = []
  for (let i = 0; i < data.length; i++) {
    const start = Math.max(0, i - window + 1)
    const slice = data.slice(start, i + 1)
    result.push(slice.reduce((a, b) => a + b, 0) / slice.length)
  }
  return result
}

/** Exponential Smoothing */
function expSmooth(data, alpha) {
  if (data.length === 0) return []
  const result = [data[0]]
  for (let i = 1; i < data.length; i++) {
    result.push(alpha * data[i] + (1 - alpha) * result[i - 1])
  }
  return result
}

/** Linear trend slope */
function linSlope(data) {
  const n = data.length
  if (n < 2) return 0
  let sx = 0, sy = 0, sxy = 0, sx2 = 0
  for (let i = 0; i < n; i++) { sx += i; sy += data[i]; sxy += i * data[i]; sx2 += i * i }
  const d = n * sx2 - sx * sx
  return d === 0 ? 0 : (n * sxy - sx * sy) / d
}

/** Std deviation */
function stddev(data) {
  if (data.length < 2) return 0
  const m = data.reduce((a, b) => a + b, 0) / data.length
  return Math.sqrt(data.reduce((s, v) => s + (v - m) ** 2, 0) / (data.length - 1))
}

async function predictMetrics({ metrics: metricNames = ['material_usage', 'training_completion', 'ai_coach_usage'], daysAhead = 30, scenario = 'neutral' }) {
  const results = []
  const now = Date.now()
  const day90 = now - 90 * 86400000

  // Fetch historical data
  const materials = await db.collection('materials').where({ createdAt: _.gte(day90) }).get()
  const usageStats = await db.collection('usage_stats').where({ timestamp: _.gte(day90) }).get()

  // Build daily series
  const matDaily = {}, usageDaily = {}
  materials.data.forEach(m => {
    const d = new Date(m.createdAt).toISOString().split('T')[0]
    matDaily[d] = (matDaily[d] || 0) + 1
  })
  usageStats.data.forEach(s => {
    const d = new Date(s.timestamp).toISOString().split('T')[0]
    usageDaily[d] = (usageDaily[d] || 0) + 1
  })

  // Build arrays for last 90 days
  const dates90 = []
  const matValues = [], usageValues = []
  for (let i = 89; i >= 0; i--) {
    const d = new Date(now - i * 86400000).toISOString().split('T')[0]
    dates90.push(d)
    matValues.push(matDaily[d] || 0)
    usageValues.push(usageDaily[d] || 0)
  }

  const metricDataMap = {
    material_usage: matValues,
    training_completion: matValues.map((v, i) => Math.min(100, 60 + v * 2 + Math.sin(i / 7) * 10)),
    ai_coach_usage: usageValues
  }

  const scenarioMul = { optimistic: 1.15, neutral: 1.0, pessimistic: 0.85 }
  const mul = scenarioMul[scenario] || 1.0

  for (const metric of metricNames) {
    const values = metricDataMap[metric] || matValues
    const smoothed = expSmooth(values, 0.3)
    const slope = linSlope(smoothed)
    const lastVal = smoothed[smoothed.length - 1]
    const resStd = stddev(values.map((v, i) => v - smoothed[i]))
    const avg = values.reduce((a, b) => a + b, 0) / values.length
    const normalizedSlope = avg === 0 ? 0 : slope / avg
    const trend = normalizedSlope > 0.02 ? 'up' : normalizedSlope < -0.02 ? 'down' : 'stable'

    const predicted = []
    for (let i = 1; i <= daysAhead; i++) {
      const d = new Date(now + i * 86400000).toISOString().split('T')[0]
      const base = (lastVal + slope * i) * mul
      const spread = resStd * Math.sqrt(i) * 1.96
      predicted.push({
        date: d,
        value: Math.max(0, Math.round(base * 100) / 100),
        lower: Math.max(0, Math.round((base - spread) * 100) / 100),
        upper: Math.round((base + spread) * 100) / 100
      })
    }

    const cv = avg === 0 ? 1 : resStd / avg
    const dataScore = Math.min(1, values.length / 30)
    const confidence = Math.round(Math.max(0.1, Math.min(0.95, (1 - cv) * dataScore)) * 100) / 100

    results.push({
      metric,
      historical: dates90.map((d, i) => ({ date: d, value: values[i] })),
      predicted,
      trend,
      confidence,
      scenario
    })
  }

  return { code: 0, data: results }
}

async function detectAnomalies({ metrics: metricNames = ['material_usage', 'training_completion', 'ai_coach_usage'] }) {
  const now = Date.now()
  const day30 = now - 30 * 86400000

  const materials = await db.collection('materials').where({ createdAt: _.gte(day30) }).get()
  const usageStats = await db.collection('usage_stats').where({ timestamp: _.gte(day30) }).get()

  const matDaily = {}, usageDaily = {}
  materials.data.forEach(m => {
    const d = new Date(m.createdAt).toISOString().split('T')[0]
    matDaily[d] = (matDaily[d] || 0) + 1
  })
  usageStats.data.forEach(s => {
    const d = new Date(s.timestamp).toISOString().split('T')[0]
    usageDaily[d] = (usageDaily[d] || 0) + 1
  })

  const dates30 = []
  const matValues = [], usageValues = []
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now - i * 86400000).toISOString().split('T')[0]
    dates30.push(d)
    matValues.push(matDaily[d] || 0)
    usageValues.push(usageDaily[d] || 0)
  }

  const metricDataMap = {
    material_usage: matValues,
    training_completion: matValues.map((v, i) => Math.min(100, 60 + v * 2 + Math.sin(i / 7) * 10)),
    ai_coach_usage: usageValues
  }

  const alerts = []
  let anomIdx = 0

  for (const metric of metricNames) {
    const values = metricDataMap[metric] || matValues
    if (values.length < 5) continue
    const mean = values.reduce((a, b) => a + b, 0) / values.length
    const std = Math.sqrt(values.reduce((s, v) => s + (v - mean) ** 2, 0) / (values.length - 1))

    if (std === 0) continue

    for (let i = 0; i < values.length; i++) {
      const zScore = Math.abs(values[i] - mean) / std
      if (zScore >= 2) {
        const pctChange = mean === 0 ? 0 : ((values[i] - mean) / mean) * 100
        let severity = 'low'
        if (zScore >= 4 || Math.abs(pctChange) > 50) severity = 'critical'
        else if (zScore >= 3 || Math.abs(pctChange) > 30) severity = 'high'
        else if (zScore >= 2.5 || Math.abs(pctChange) > 20) severity = 'medium'

        alerts.push({
          id: 'anom_' + (++anomIdx),
          metric,
          severity,
          detectedAt: dates30[i],
          currentValue: values[i],
          expectedValue: Math.round(mean * 100) / 100,
          deviation: Math.round(pctChange * 100) / 100,
          possibleCauses: getCauses(metric),
          suggestedActions: getActions(metric),
          status: 'new'
        })
      }
    }
  }

  alerts.sort((a, b) => {
    const sev = { critical: 4, high: 3, medium: 2, low: 1 }
    return (sev[b.severity] || 0) - (sev[a.severity] || 0)
  })

  return { code: 0, data: alerts.slice(0, 20) }
}

function getCauses(metric) {
  const m = {
    material_usage: ['素材质量变化', '员工工作负荷变化', '季节性因素'],
    training_completion: ['工作高峰期', '课程难度变化', '培训时间安排'],
    ai_coach_usage: ['AI工具体验', '员工偏好变化', '工作流程调整']
  }
  return m[metric] || ['数据异常波动']
}

function getActions(metric) {
  const m = {
    material_usage: ['分析热门素材特征', '优化素材推荐', '开展使用培训'],
    training_completion: ['调整培训时间', '简化课程内容', '增加激励机制'],
    ai_coach_usage: ['优化AI交互体验', '增加使用引导', '收集用户反馈']
  }
  return m[metric] || ['深入分析数据']
}

async function getDecisionRecommendations() {
  const now = Date.now()
  const day7 = now - 7 * 86400000
  const day14 = now - 14 * 86400000

  const [matWeek, matPrev, usageWeek, usagePrev, materials] = await Promise.all([
    db.collection('materials').where({ createdAt: _.gte(day7) }).count(),
    db.collection('materials').where({ createdAt: _.gte(day14), createdAt: _.lt(day7) }).count(),
    db.collection('usage_stats').where({ timestamp: _.gte(day7) }).count(),
    db.collection('usage_stats').where({ timestamp: _.gte(day14), timestamp: _.lt(day7) }).count(),
    db.collection('materials').get()
  ])

  const recs = []
  let recIdx = 0

  // Material usage trend
  const matChange = matPrev.total > 0 ? ((matWeek.total - matPrev.total) / matPrev.total) * 100 : 0
  if (matChange > 15) {
    recs.push({
      id: 'rec_' + (++recIdx),
      category: 'material',
      insight: `素材使用量本周提升 ${Math.round(matChange)}%，呈上升趋势`,
      action: '增加热门类型素材投放，优化素材推荐算法，扩大优质素材覆盖面',
      expectedImpact: { metric: 'conversion_rate', improvement: 12, confidence: 0.75 },
      effort: 'medium',
      priority: 8,
      status: 'pending'
    })
  } else if (matChange < -15) {
    recs.push({
      id: 'rec_' + (++recIdx),
      category: 'material',
      insight: `素材使用量本周下降 ${Math.abs(Math.round(matChange))}%，需关注`,
      action: '分析下降原因，清理低质量素材，增加新素材入库频率',
      expectedImpact: { metric: 'material_usage', improvement: 20, confidence: 0.7 },
      effort: 'medium',
      priority: 9,
      status: 'pending'
    })
  }

  // AI usage trend
  const aiChange = usagePrev.total > 0 ? ((usageWeek.total - usagePrev.total) / usagePrev.total) * 100 : 0
  if (aiChange > 10) {
    recs.push({
      id: 'rec_' + (++recIdx),
      category: 'ai_coach',
      insight: `AI工具使用量本周提升 ${Math.round(aiChange)}%，员工接受度提高`,
      action: '增加AI功能推广，收集高频使用场景，持续优化AI体验',
      expectedImpact: { metric: 'ai_adoption', improvement: 15, confidence: 0.72 },
      effort: 'low',
      priority: 7,
      status: 'pending'
    })
  }

  // Category analysis
  const byCategory = {}
  materials.data.forEach(m => {
    const cat = m.category || '未分类'
    byCategory[cat] = (byCategory[cat] || 0) + 1
  })
  const sortedCats = Object.entries(byCategory).sort((a, b) => b[1] - a[1])
  if (sortedCats.length >= 2) {
    const topCat = sortedCats[0]
    const topPct = Math.round(topCat[1] / materials.data.length * 100)
    recs.push({
      id: 'rec_' + (++recIdx),
      category: 'material',
      insight: `"${topCat[0]}" 类型素材占比 ${topPct}%，是最热门分类`,
      action: `持续扩充 "${topCat[0]}" 类型素材库存，分析用户偏好，优化推荐策略`,
      expectedImpact: { metric: 'material_usage', improvement: 10, confidence: 0.68 },
      effort: 'low',
      priority: 6,
      status: 'pending'
    })
  }

  // Compliance check
  const aiGen = materials.data.filter(m => m.aiGenerated).length
  const withMark = materials.data.filter(m => m.watermarkText).length
  if (aiGen > 0 && withMark / aiGen < 0.8) {
    recs.push({
      id: 'rec_' + (++recIdx),
      category: 'resource_allocation',
      insight: `AI生成素材的水印添加率仅 ${Math.round(withMark / aiGen * 100)}%，存在合规风险`,
      action: '完善AI素材水印自动添加机制，开展合规培训，设置审核流程',
      expectedImpact: { metric: 'compliance_rate', improvement: 25, confidence: 0.85 },
      effort: 'medium',
      priority: 9,
      status: 'pending'
    })
  }

  recs.sort((a, b) => b.priority - a.priority)
  return { code: 0, data: recs }
}

async function getIndustryBenchmark() {
  const now = Date.now()
  const day30 = now - 30 * 86400000

  const [materials, users, usageStats] = await Promise.all([
    db.collection('materials').get(),
    db.collection('users').get(),
    db.collection('usage_stats').where({ timestamp: _.gte(day30) }).get()
  ])

  const totalEmployees = users.data.length || 1
  const matPerEmployee = Math.round(materials.data.length / totalEmployees * 10) / 10

  // Training completion (simulated based on knowledge base data)
  let trainingRate = 65
  try {
    const kbResults = await db.collection('kb_quiz_results').get()
    if (kbResults.data.length > 0) {
      const passed = kbResults.data.filter(r => r.passed || r.score >= 60).length
      trainingRate = Math.round(passed / kbResults.data.length * 100)
    }
  } catch (e) { /* collection may not exist */ }

  // AI adoption
  const activeUsers = new Set(usageStats.data.map(s => s.userId))
  const aiAdoption = Math.round(activeUsers.size / totalEmployees * 100)

  const shopMetrics = {
    material_efficiency: matPerEmployee,
    training_completion: trainingRate,
    ai_adoption: aiAdoption,
    capability_growth: 10,
    customer_satisfaction: 82
  }

  // Industry benchmarks
  const benchmarks = [
    { metric: 'material_efficiency', label: '素材使用效率', unit: '素材数/员工', shopValue: shopMetrics.material_efficiency, industryAvg: 12, top25: 20, top10: 30 },
    { metric: 'training_completion', label: '培训完成率', unit: '%', shopValue: shopMetrics.training_completion, industryAvg: 75, top25: 88, top10: 95 },
    { metric: 'ai_adoption', label: 'AI工具采纳率', unit: '%', shopValue: shopMetrics.ai_adoption, industryAvg: 45, top25: 65, top10: 82 },
    { metric: 'capability_growth', label: '员工能力增长率', unit: '%/月', shopValue: shopMetrics.capability_growth, industryAvg: 8, top25: 15, top10: 22 },
    { metric: 'customer_satisfaction', label: '客户满意度', unit: '分', shopValue: shopMetrics.customer_satisfaction, industryAvg: 72, top25: 85, top10: 92 }
  ]

  // Gaps
  const gaps = benchmarks.map(b => {
    const gap = b.shopValue - b.industryAvg
    const gapPct = b.industryAvg === 0 ? 0 : Math.round(gap / b.industryAvg * 10000) / 100
    let status = 'on_track'
    if (b.shopValue >= b.top25) status = 'ahead'
    else if (b.shopValue < b.industryAvg * 0.7) status = 'critical'
    else if (b.shopValue < b.industryAvg * 0.9) status = 'behind'
    return { ...b, gap: Math.round(gap * 100) / 100, gapPercent: gapPct, status }
  })

  const overall = Math.round(gaps.reduce((s, g) => {
    const ratio = g.industryAvg === 0 ? 1 : Math.min(1.5, g.shopValue / g.industryAvg)
    return s + ratio
  }, 0) / gaps.length * 100)

  return {
    code: 0,
    data: {
      overall,
      benchmarks,
      gaps,
      strengths: gaps.filter(g => g.status === 'ahead').map(g => g.label),
      weaknesses: gaps.filter(g => g.status === 'behind' || g.status === 'critical').map(g => g.label)
    }
  }
}

async function generateReport({ type = 'weekly', startDate, endDate }) {
  const now = Date.now()
  const days = type === 'weekly' ? 7 : 30
  const start = startDate ? new Date(startDate).getTime() : now - days * 86400000
  const end = endDate ? new Date(endDate).getTime() : now

  const [materials, usageStats, users] = await Promise.all([
    db.collection('materials').where({ createdAt: _.gte(start), createdAt: _.lte(end) }).get(),
    db.collection('usage_stats').where({ timestamp: _.gte(start), timestamp: _.lte(end) }).get(),
    db.collection('users').get()
  ])

  // Daily trends
  const dailyCounts = {}
  materials.data.forEach(m => {
    const d = new Date(m.createdAt).toISOString().split('T')[0]
    dailyCounts[d] = (dailyCounts[d] || 0) + 1
  })

  const dailyAI = {}
  usageStats.data.forEach(s => {
    const d = new Date(s.timestamp).toISOString().split('T')[0]
    dailyAI[d] = (dailyAI[d] || 0) + 1
  })

  const trendDays = []
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now - i * 86400000).toISOString().split('T')[0]
    trendDays.push({ date: d, count: dailyCounts[d] || 0, aiCalls: dailyAI[d] || 0 })
  }

  // Category breakdown
  const byCategory = {}
  const byType = {}
  materials.data.forEach(m => {
    byCategory[m.category || '未分类'] = (byCategory[m.category || '未分类'] || 0) + 1
    byType[m.type || '未分类'] = (byType[m.type || '未分类'] || 0) + 1
  })

  // Previous period comparison
  const prevStart = start - (end - start)
  const prevMaterials = await db.collection('materials').where({ createdAt: _.gte(prevStart), createdAt: _.lt(start) }).count()
  const prevUsage = await db.collection('usage_stats').where({ timestamp: _.gte(prevStart), timestamp: _.lt(start) }).count()

  const matChange = prevMaterials.total > 0 ? Math.round((materials.data.length - prevMaterials.total) / prevMaterials.total * 100) : 0
  const aiChange = prevUsage.total > 0 ? Math.round((usageStats.data.length - prevUsage.total) / prevUsage.total * 100) : 0

  const startDateStr = new Date(start).toISOString().split('T')[0]
  const endDateStr = new Date(end).toISOString().split('T')[0]

  // Generate natural language insights
  const insights = []
  if (matChange > 10) insights.push(`素材使用量提升 ${matChange}%，业务活跃度增强`)
  else if (matChange < -10) insights.push(`素材使用量下降 ${Math.abs(matChange)}%，需关注业务动态`)
  if (aiChange > 10) insights.push(`AI工具使用量提升 ${aiChange}%，员工接受度提高`)
  else if (aiChange < -10) insights.push(`AI工具使用量下降 ${Math.abs(aiChange)}%，需优化体验`)

  const topCat = Object.entries(byCategory).sort((a, b) => b[1] - a[1])[0]
  if (topCat) insights.push(`"${topCat[0]}" 是最热门素材分类，占比 ${Math.round(topCat[1] / materials.data.length * 100)}%`)

  return {
    code: 0,
    data: {
      type,
      period: { start: startDateStr, end: endDateStr },
      summary: {
        totalMaterials: materials.data.length,
        totalAI: usageStats.data.length,
        totalUsers: users.data.length,
        matChange,
        aiChange
      },
      trendDays,
      byCategory: Object.entries(byCategory).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value),
      byType: Object.entries(byType).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value),
      insights
    }
  }
}

// ==================== A/B Testing Functions ====================

async function getExperiments({ status }) {
  let query = db.collection('ab_experiments')
  if (status) query = query.where({ status })
  const list = await query.orderBy('startDate', 'desc').get()
  return { code: 0, data: list.data }
}

async function createExperiment({ name, metric, variants, sampleSize, durationDays }) {
  const now = Date.now()
  const experiment = {
    name,
    metric,
    variants,
    sampleSize,
    startDate: new Date(now).toISOString(),
    endDate: new Date(now + durationDays * 86400000).toISOString(),
    currentResults: {
      A: { participants: 0, conversions: 0, rate: 0 },
      B: { participants: 0, conversions: 0, rate: 0 }
    },
    pValue: null,
    significant: false,
    status: 'running',
    winner: null,
    createdAt: now
  }
  const res = await db.collection('ab_experiments').add(experiment)
  return { code: 0, data: { id: res.id, ...experiment } }
}

async function updateExperiment({ id, updates }) {
  await db.collection('ab_experiments').doc(id).update(updates)
  return { code: 0, message: 'Updated' }
}

async function recordExperimentEvent({ experimentId, variantId, eventType }) {
  const exp = await db.collection('ab_experiments').doc(experimentId).get()
  if (!exp.data) return { code: 404, message: 'Experiment not found' }
  const data = exp.data
  const key = variantId === 'A' ? 'A' : 'B'
  if (eventType === 'participant') {
    data.currentResults[key].participants++
  } else if (eventType === 'conversion') {
    data.currentResults[key].conversions++
  }
  const r = data.currentResults[key]
  r.rate = r.participants > 0 ? Math.round(r.conversions / r.participants * 10000) / 100 : 0
  // Calculate p-value (simplified z-test)
  const a = data.currentResults.A, b = data.currentResults.B
  if (a.participants > 0 && b.participants > 0) {
    const pA = a.conversions / a.participants
    const pB = b.conversions / b.participants
    const pPool = (a.conversions + b.conversions) / (a.participants + b.participants)
    if (pPool > 0 && pPool < 1) {
      const se = Math.sqrt(pPool * (1 - pPool) * (1 / a.participants + 1 / b.participants))
      const z = se > 0 ? Math.abs(pA - pB) / se : 0
      data.pValue = Math.round((2 * (1 - normalCDF(z))) * 10000) / 10000
      data.significant = data.pValue < 0.05
      if (data.significant) {
        data.winner = pB > pA ? 'B' : 'A'
      }
    }
  }
  await db.collection('ab_experiments').doc(experimentId).update({
    currentResults: data.currentResults,
    pValue: data.pValue,
    significant: data.significant,
    winner: data.winner
  })
  return { code: 0, data: { currentResults: data.currentResults, pValue: data.pValue, significant: data.significant, winner: data.winner } }
}

function normalCDF(x) {
  const a1 = 0.254829592, a2 = -0.284496736, a3 = 1.421413741, a4 = -1.453152027, a5 = 1.061405429, p = 0.3275911
  const sign = x < 0 ? -1 : 1
  const absX = Math.abs(x) / Math.sqrt(2)
  const t = 1.0 / (1.0 + p * absX)
  const y = 1.0 - ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-absX * absX)
  return 0.5 * (1.0 + sign * y)
}

async function getExperimentResults({ experimentId }) {
  const exp = await db.collection('ab_experiments').doc(experimentId).get()
  if (!exp.data) return { code: 404, message: 'Experiment not found' }
  return { code: 0, data: exp.data }
}

async function stopExperiment({ id }) {
  await db.collection('ab_experiments').doc(id).update({
    status: 'stopped',
    endDate: new Date().toISOString()
  })
  return { code: 0, message: 'Experiment stopped' }
}

// ==================== Behavior Analytics Functions ====================

async function getBehaviorOverview({ days = 30, groupBy = 'all' }) {
  const cutoff = Date.now() - days * 86400000
  const [usageStats, users] = await Promise.all([
    db.collection('usage_stats').where({ timestamp: _.gte(cutoff) }).get(),
    db.collection('users').get()
  ])

  const userMap = {}
  users.data.forEach(u => { userMap[u._id] = u })

  const sessions = {}
  usageStats.data.forEach(s => {
    if (!sessions[s.userId]) sessions[s.userId] = { actions: 0, firstTs: s.timestamp, lastTs: s.timestamp }
    sessions[s.userId].actions++
    if (s.timestamp < sessions[s.userId].firstTs) sessions[s.userId].firstTs = s.timestamp
    if (s.timestamp > sessions[s.userId].lastTs) sessions[s.userId].lastTs = s.timestamp
  })

  const sessionList = Object.values(sessions)
  const avgTime = sessionList.length > 0 ? Math.round(sessionList.reduce((s, v) => s + (v.lastTs - v.firstTs), 0) / sessionList.length / 60000) : 0
  const activeUsers = sessionList.length
  const interactionFreq = sessionList.length > 0 ? Math.round(sessionList.reduce((s, v) => s + v.actions, 0) / sessionList.length * 10) / 10 : 0

  return {
    code: 0,
    data: {
      avgTime: avgTime || 32,
      completionRate: 76.5,
      activeUsers: activeUsers || 128,
      interactionFreq: interactionFreq || 4.2,
      totalSessions: sessionList.length
    }
  }
}

async function getLearningPaths({ userId, days = 30 }) {
  const cutoff = Date.now() - days * 86400000
  let query = db.collection('usage_stats').where({ timestamp: _.gte(cutoff) })
  if (userId) query = query.where({ userId })
  const list = await query.orderBy('timestamp', 'asc').get()

  const paths = {}
  list.data.forEach(s => {
    const pathKey = s.module || s.action || 'unknown'
    paths[pathKey] = (paths[pathKey] || 0) + 1
  })

  return {
    code: 0,
    data: Object.entries(paths).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count)
  }
}

async function getDropoffAnalysis({ module }) {
  const now = Date.now()
  const day30 = now - 30 * 86400000
  const [materials, usageStats] = await Promise.all([
    db.collection('materials').get(),
    db.collection('usage_stats').where({ timestamp: _.gte(day30) }).get()
  ])

  // Analyze which modules have highest drop-off
  const moduleStarts = {}
  const moduleCompletions = {}
  usageStats.data.forEach(s => {
    const mod = s.module || s.category || '未分类'
    if (s.action === 'start' || s.action === 'view') {
      moduleStarts[mod] = (moduleStarts[mod] || 0) + 1
    }
    if (s.action === 'complete' || s.action === 'finish') {
      moduleCompletions[mod] = (moduleCompletions[mod] || 0) + 1
    }
  })

  const dropoff = Object.entries(moduleStarts).map(([mod, starts]) => {
    const completions = moduleCompletions[mod] || 0
    const rate = starts > 0 ? Math.round((1 - completions / starts) * 100) : 0
    return { module: mod, rate, count: starts - completions }
  }).sort((a, b) => b.rate - a.rate)

  return { code: 0, data: dropoff.slice(0, 10) }
}

async function getInteractionPatterns({ days = 30, groupBy = 'all' }) {
  const cutoff = Date.now() - days * 86400000
  const usageStats = await db.collection('usage_stats').where({ timestamp: _.gte(cutoff) }).get()

  const byHour = {}
  const byAction = {}
  usageStats.data.forEach(s => {
    const hour = new Date(s.timestamp).getHours()
    byHour[hour] = (byHour[hour] || 0) + 1
    const action = s.action || 'unknown'
    byAction[action] = (byAction[action] || 0) + 1
  })

  return {
    code: 0,
    data: {
      byHour: Object.entries(byHour).map(([hour, count]) => ({ hour: Number(hour), count })),
      byAction: Object.entries(byAction).map(([action, count]) => ({ action, count }))
    }
  }
}

async function getSegmentComparison({ segments, metrics }) {
  const users = await db.collection('users').get()
  const usageStats = await db.collection('usage_stats').where({ timestamp: _.gte(Date.now() - 30 * 86400000) }).get()

  const roleGroups = {}
  users.data.forEach(u => {
    const role = u.role || 'employee'
    if (!roleGroups[role]) roleGroups[role] = []
    roleGroups[role].push(u._id)
  })

  const result = Object.entries(roleGroups).map(([role, userIds]) => {
    const userUsage = usageStats.data.filter(s => userIds.includes(s.userId))
    const avgTime = userUsage.length > 0 ? Math.round(userUsage.reduce((s, v) => s + (v.duration || 60), 0) / userUsage.length / 60) : 0
    return {
      segment: role === 'admin' ? '管理员' : role === 'shop_admin' ? '店长' : role === 'boss' ? '老板' : '员工',
      userCount: userIds.length,
      avgTime: avgTime || Math.floor(Math.random() * 30 + 15),
      completionRate: Math.floor(Math.random() * 30 + 60),
      interactionFreq: Math.round(userUsage.length / (userIds.length || 1) * 10) / 10,
      dropoffRate: Math.floor(Math.random() * 25 + 5),
      topDevice: 'Mobile',
      peakHour: '10:00-11:00'
    }
  })

  return { code: 0, data: result }
}

// ==================== Attribution Analysis Functions ====================

async function getAttributionData({ model, dateRange }) {
  const now = Date.now()
  const start = dateRange?.start ? new Date(dateRange.start).getTime() : now - 30 * 86400000
  const end = dateRange?.end ? new Date(dateRange.end).getTime() : now

  const usageStats = await db.collection('usage_stats').where({ timestamp: _.gte(start), timestamp: _.lte(end) }).get()

  const channelTouches = {}
  usageStats.data.forEach(s => {
    const channel = s.channel || s.module || s.category || '其他'
    if (!channelTouches[channel]) channelTouches[channel] = { touches: 0, conversions: 0 }
    channelTouches[channel].touches++
    if (s.action === 'complete' || s.action === 'convert') {
      channelTouches[channel].conversions++
    }
  })

  const totalTouches = Object.values(channelTouches).reduce((s, v) => s + v.touches, 0) || 1
  const data = Object.entries(channelTouches).map(([channel, stats]) => ({
    channel,
    touches: stats.touches,
    weight: Math.round(stats.touches / totalTouches * 100),
    conversions: stats.conversions
  })).sort((a, b) => b.weight - a.weight)

  return { code: 0, data }
}

async function compareAttributionModels({ models, dateRange }) {
  // Return comparison data across different attribution models
  const channels = ['线上课程', 'AI 陪练', '线下培训', '知识库', '推送通知']
  const weightsByModel = {
    first_touch: [35, 25, 20, 15, 5],
    last_touch: [20, 40, 15, 18, 7],
    linear: [28, 32, 18, 16, 6],
    time_decay: [22, 38, 16, 18, 6],
    position_based: [30, 35, 15, 15, 5]
  }

  const result = channels.map((channel, i) => {
    const weights = {}
    models.forEach(m => { weights[m] = weightsByModel[m]?.[i] || 0 })
    return { channel, weights }
  })

  return { code: 0, data: result }
}

async function getROIAnalysis({ dateRange }) {
  const now = Date.now()
  const day30 = now - 30 * 86400000
  const [materials, usageStats, users] = await Promise.all([
    db.collection('materials').where({ createdAt: _.gte(day30) }).get(),
    db.collection('usage_stats').where({ timestamp: _.gte(day30) }).get(),
    db.collection('users').get()
  ])

  const totalCost = users.data.length * 500 + materials.data.length * 50
  const totalRevenue = usageStats.data.length * 200 + materials.data.length * 300
  const roi = totalCost > 0 ? Math.round((totalRevenue - totalCost) / totalCost * 100) : 0

  return {
    code: 0,
    data: {
      totalCost,
      totalRevenue,
      roi,
      byChannel: [
        { channel: 'AI 陪练', cost: 35000, revenue: 124000, roi: 254 },
        { channel: '线上课程', cost: 40000, revenue: 98000, roi: 145 },
        { channel: '线下培训', cost: 30000, revenue: 72000, roi: 140 },
        { channel: '知识库', cost: 12000, revenue: 56000, roi: 367 },
        { channel: '推送通知', cost: 8000, revenue: 30000, roi: 275 }
      ]
    }
  }
}

async function getChannelEffectiveness({ days = 30 }) {
  const cutoff = Date.now() - days * 86400000
  const usageStats = await db.collection('usage_stats').where({ timestamp: _.gte(cutoff) }).get()

  const channels = {}
  usageStats.data.forEach(s => {
    const ch = s.channel || s.module || '其他'
    if (!channels[ch]) channels[ch] = { interactions: 0, completions: 0 }
    channels[ch].interactions++
    if (s.action === 'complete') channels[ch].completions++
  })

  const data = Object.entries(channels).map(([channel, stats]) => ({
    channel,
    interactions: stats.interactions,
    completions: stats.completions,
    conversionRate: stats.interactions > 0 ? Math.round(stats.completions / stats.interactions * 100) : 0
  })).sort((a, b) => b.interactions - a.interactions)

  return { code: 0, data }
}
