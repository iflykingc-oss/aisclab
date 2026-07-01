const tcb = require('@cloudbase/node-sdk')
const app = tcb.init({ env: tcb.SYMBOL_CURRENT_ENV })
const db = app.database()
const _ = db.command

exports.main = async (event, context) => {
  const { action, data } = event
  try {
    switch (action) {
      case 'generateReport': return await generateReport(data)
      case 'getExportTasks': return await getExportTasks(data)
      case 'createExportTask': return await createExportTask(data)
      case 'getAnomalyLogs': return await getAnomalyLogs(data)
      case 'updateAnomalyStatus': return await updateAnomalyStatus(data)
      case 'getReportOverview': return await getReportOverview(data)
      default: return { code: 400, message: 'Unknown action: ' + action }
    }
  } catch (error) {
    return { code: 500, message: error.message }
  }
}

async function generateReport({ startDate, endDate, department, materialType, metrics = ['created', 'approved', 'aiUsed'] }) {
  const now = Date.now()
  const start = startDate ? new Date(startDate).getTime() : now - 7 * 86400000
  const end = endDate ? new Date(endDate).getTime() : now

  let query = db.collection('materials').where({ createdAt: _.gte(start), createdAt: _.lte(end) })
  if (materialType) query = query.where({ type: materialType })
  if (department) query = query.where({ department })

  const materials = await query.get()
  const usageStats = await db.collection('usage_stats').where({ timestamp: _.gte(start), timestamp: _.lte(end) }).get()

  const dailyData = {}
  materials.data.forEach(m => {
    const d = new Date(m.createdAt).toISOString().split('T')[0]
    if (!dailyData[d]) dailyData[d] = { created: 0, approved: 0, aiUsed: 0, download: 0, share: 0 }
    dailyData[d].created++
    if (m.status === 'approved') dailyData[d].approved++
    if (m.aiGenerated) dailyData[d].aiUsed++
    if (m.downloadCount) dailyData[d].download += m.downloadCount
    if (m.shareCount) dailyData[d].share += m.shareCount
  })

  usageStats.data.forEach(s => {
    const d = new Date(s.timestamp).toISOString().split('T')[0]
    if (!dailyData[d]) dailyData[d] = { created: 0, approved: 0, aiUsed: 0, download: 0, share: 0 }
    dailyData[d].aiUsed++
  })

  const labels = []
  const datasets = {}
  metrics.forEach(m => { datasets[m] = [] })

  for (let i = 6; i >= 0; i--) {
    const d = new Date(now - i * 86400000).toISOString().split('T')[0]
    labels.push(d)
    const dayData = dailyData[d] || { created: 0, approved: 0, aiUsed: 0, download: 0, share: 0 }
    metrics.forEach(m => { datasets[m].push(dayData[m] || 0) })
  }

  const summary = {}
  metrics.forEach(m => { summary[m] = datasets[m].reduce((a, b) => a + b, 0) })

  return {
    code: 0,
    data: { labels, datasets: Object.entries(datasets).map(([name, data]) => ({ name, data })), summary }
  }
}

async function getExportTasks({ status, page = 1, pageSize = 20 }) {
  let query = db.collection('export_tasks')
  if (status) query = query.where({ status })

  const countRes = await query.count()
  const list = await query
    .orderBy('createdAt', 'desc')
    .skip((page - 1) * pageSize)
    .limit(pageSize)
    .get()

  return {
    code: 0,
    data: { list: list.data, total: countRes.total }
  }
}

async function createExportTask({ reportType, format, filters }) {
  const now = Date.now()
  const task = {
    reportType,
    format,
    status: 'pending',
    filters: filters || {},
    createdAt: now,
    createdBy: filters?.userId || 'admin',
    downloadUrl: null,
    completedAt: null
  }

  const res = await db.collection('export_tasks').add(task)

  // Simulate async processing
  setTimeout(async () => {
    try {
      await db.collection('export_tasks').doc(res.id).update({
        status: 'completed',
        completedAt: Date.now(),
        downloadUrl: `https://storage.example.com/exports/${res.id}.${format}`
      })
    } catch (e) { /* ignore */ }
  }, 5000)

  return { code: 0, data: { _id: res.id, ...task } }
}

async function getAnomalyLogs({ type, severity, status, page = 1, pageSize = 20 }) {
  let query = db.collection('anomaly_logs')
  if (type) query = query.where({ type })
  if (severity) query = query.where({ severity })
  if (status) query = query.where({ status })

  const countRes = await query.count()
  const list = await query
    .orderBy('detectedAt', 'desc')
    .skip((page - 1) * pageSize)
    .limit(pageSize)
    .get()

  return {
    code: 0,
    data: { list: list.data, total: countRes.total }
  }
}

async function updateAnomalyStatus({ id, status }) {
  const update = { status }
  if (status === 'resolved') {
    update.resolvedAt = Date.now()
  }
  await db.collection('anomaly_logs').doc(id).update(update)
  return { code: 0, message: 'Updated' }
}

async function getReportOverview() {
  const now = Date.now()
  const day7 = now - 7 * 86400000

  const [exportCount, pendingCount, anomalyCount, recentExports] = await Promise.all([
    db.collection('export_tasks').count(),
    db.collection('export_tasks').where({ status: _.in(['pending', 'processing']) }).count(),
    db.collection('anomaly_logs').where({ status: 'new' }).count(),
    db.collection('export_tasks').orderBy('createdAt', 'desc').limit(5).get()
  ])

  const reportTypeMap = {
    dashboard: '经营看板',
    material_consume: '素材消耗',
    user_activity: '用户活跃度',
    ai_usage: 'AI 调用明细',
    training_progress: '学习培训进度'
  }

  const recentReports = recentExports.data.map(t => ({
    type: reportTypeMap[t.reportType] || t.reportType,
    date: new Date(t.createdAt).toISOString().split('T')[0],
    status: t.status
  }))

  return {
    code: 0,
    data: {
      totalExports: exportCount.total,
      pendingExports: pendingCount.total,
      anomalyCount: anomalyCount.total,
      recentReports
    }
  }
}
