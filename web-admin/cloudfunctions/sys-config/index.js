const tcb = require('@cloudbase/node-sdk')
const app = tcb.init({ env: tcb.SYMBOL_CURRENT_ENV })
const db = app.database()
const _ = db.command

exports.main = async (event, context) => {
  const { action, data } = event
  try {
    switch (action) {
      case 'getConfig': return await getConfig(data)
      case 'updateConfig': return await updateConfig(data)
      case 'listTasks': return await listTasks(data)
      case 'controlTask': return await controlTask(data)
      case 'exportLogs': return await exportLogs(data)
      default: return { code: 400, message: 'Unknown action: ' + action }
    }
  } catch (error) {
    return { code: 500, message: error.message }
  }
}

async function getConfig(data) {
  const { key } = data || {}
  if (key) {
    const res = await db.collection('sys_config').where({ key }).get()
    if (res.data.length === 0) return { code: 0, data: null }
    return { code: 0, data: res.data[0] }
  }
  const res = await db.collection('sys_config').limit(100).get()
  const config = {}
  res.data.forEach(item => { config[item.key] = item.value })
  return { code: 0, data: config }
}

async function updateConfig(data) {
  const { key, value } = data || {}
  if (!key) return { code: 400, message: 'key is required' }
  const existing = await db.collection('sys_config').where({ key }).get()
  if (existing.data.length > 0) {
    await db.collection('sys_config').doc(existing.data[0]._id).update({
      data: { value, updated_at: db.serverDate() }
    })
  } else {
    await db.collection('sys_config').add({
      data: { key, value, updated_at: db.serverDate(), created_at: db.serverDate() }
    })
  }
  return { code: 0, message: 'ok' }
}

async function listTasks(data) {
  const { skip = 0, limit = 20 } = data || {}
  const countRes = await db.collection('sys_tasks').count()
  const res = await db.collection('sys_tasks')
    .orderBy('name', 'asc')
    .skip(skip)
    .limit(limit)
    .get()
  return { code: 0, data: { list: res.data, total: countRes.total } }
}

async function controlTask(data) {
  const { taskId, action: taskAction } = data || {}
  if (!taskId || !taskAction) return { code: 400, message: 'taskId and action required' }
  const validActions = ['start', 'stop', 'run']
  if (!validActions.includes(taskAction)) return { code: 400, message: 'Invalid action' }

  const task = await db.collection('sys_tasks').doc(taskId).get()
  if (!task.data || task.data.length === 0) return { code: 404, message: 'Task not found' }

  const updateData = { updated_at: db.serverDate() }
  if (taskAction === 'start') {
    updateData.status = 'running'
  } else if (taskAction === 'stop') {
    updateData.status = 'paused'
  } else if (taskAction === 'run') {
    updateData.last_run_at = db.serverDate()
    updateData.status = 'running'
  }
  await db.collection('sys_tasks').doc(taskId).update({ data: updateData })
  return { code: 0, message: 'ok' }
}

async function exportLogs(data) {
  const { startDate, endDate, module: mod, riskLevel, user, ip } = data || {}
  const condition = {}
  if (user) condition.username = user
  if (mod) condition.module = mod
  if (riskLevel) condition.risk_level = riskLevel
  if (ip) condition.ip = ip
  if (startDate || endDate) {
    condition.created_at = {}
    if (startDate) condition.created_at = _.gte(new Date(startDate))
    if (endDate) condition.created_at = _.lte(new Date(endDate))
  }

  let allLogs = []
  let skip = 0
  const batch = 100
  while (true) {
    const res = await db.collection('audit_logs')
      .where(condition)
      .orderBy('created_at', 'desc')
      .skip(skip)
      .limit(batch)
      .get()
    allLogs = allLogs.concat(res.data)
    if (res.data.length < batch) break
    skip += batch
    if (allLogs.length > 10000) break
  }

  return {
    code: 0,
    data: {
      list: allLogs,
      total: allLogs.length,
      exportedAt: new Date().toISOString()
    }
  }
}
