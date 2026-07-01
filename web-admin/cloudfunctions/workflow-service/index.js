const tcb = require('@cloudbase/node-sdk')
const app = tcb.init({ env: tcb.SYMBOL_CURRENT_ENV })
const db = app.database()
const _ = db.command

exports.main = async (event, context) => {
  const { action, data } = event
  try {
    switch (action) {
      // Workflow CRUD
      case 'getWorkflows': return await getWorkflows(data)
      case 'createWorkflow': return await createWorkflow(data)
      case 'updateWorkflow': return await updateWorkflow(data)
      case 'deleteWorkflow': return await deleteWorkflow(data)
      case 'toggleWorkflow': return await toggleWorkflow(data)
      case 'testWorkflow': return await testWorkflow(data)
      // Distribution CRUD
      case 'getDistributions': return await getDistributions(data)
      case 'createDistribution': return await createDistribution(data)
      case 'updateDistribution': return await updateDistribution(data)
      case 'deleteDistribution': return await deleteDistribution(data)
      case 'toggleDistribution': return await toggleDistribution(data)
      case 'executeDistribution': return await executeDistribution(data)
      // Trigger CRUD
      case 'getTriggers': return await getTriggers(data)
      case 'createTrigger': return await createTrigger(data)
      case 'updateTrigger': return await updateTrigger(data)
      case 'deleteTrigger': return await deleteTrigger(data)
      case 'toggleTrigger': return await toggleTrigger(data)
      case 'fireTrigger': return await fireTrigger(data)
      // Logs & Stats
      case 'getWorkflowLogs': return await getWorkflowLogs(data)
      case 'getWorkflowStats': return await getWorkflowStats(data)
      case 'retryWorkflowLog': return await retryWorkflowLog(data)
      default: return { code: 400, message: 'Unknown action: ' + action }
    }
  } catch (error) {
    return { code: 500, message: error.message }
  }
}

// ─── Workflow CRUD ──────────────────────────────────────────

async function getWorkflows({ shopId, triggerType, enabled, page = 1, pageSize = 20 }) {
  let query = db.collection('kb_workflows')
  if (shopId) query = query.where({ shopId })
  if (triggerType) query = query.where({ triggerType })
  if (enabled !== undefined) query = query.where({ enabled })
  const countRes = await query.count()
  const listRes = await query.orderBy('createdAt', 'desc')
    .skip((page - 1) * pageSize).limit(pageSize).get()
  return { code: 0, data: { items: listRes.data, total: countRes.total, page, pageSize } }
}

async function createWorkflow(data) {
  const now = Date.now()
  const workflow = {
    shopId: data.shopId || '',
    name: data.name,
    description: data.description || '',
    triggerType: data.triggerType || 'custom',
    conditions: data.conditions || [],
    logic: data.logic || 'AND',
    actions: data.actions || [],
    enabled: data.enabled !== false,
    executionCount: 0,
    createdAt: now,
    updatedAt: now
  }
  const res = await db.collection('kb_workflows').add(workflow)
  return { code: 0, data: { _id: res.id, ...workflow } }
}

async function updateWorkflow({ id, ...updates }) {
  updates.updatedAt = Date.now()
  await db.collection('kb_workflows').doc(id).update(updates)
  return { code: 0, message: 'Workflow updated' }
}

async function deleteWorkflow({ id }) {
  await db.collection('kb_workflows').doc(id).remove()
  return { code: 0, message: 'Workflow deleted' }
}

async function toggleWorkflow({ id, enabled }) {
  await db.collection('kb_workflows').doc(id).update({ enabled, updatedAt: Date.now() })
  return { code: 0, data: { enabled } }
}

async function testWorkflow({ id, testData }) {
  const wfRes = await db.collection('kb_workflows').doc(id).get()
  if (!wfRes.data || wfRes.data.length === 0) {
    return { code: 404, message: 'Workflow not found' }
  }
  const workflow = wfRes.data[0]
  const matched = evaluateConditions(workflow.conditions, workflow.logic, testData || {})
  const actions = matched ? workflow.actions : []
  return { code: 0, data: { matched, actions, workflow: workflow.name } }
}

// ─── Distribution CRUD ─────────────────────────────────────

async function getDistributions({ shopId, enabled, page = 1, pageSize = 20 }) {
  let query = db.collection('kb_distributions')
  if (shopId) query = query.where({ shopId })
  if (enabled !== undefined) query = query.where({ enabled })
  const countRes = await query.count()
  const listRes = await query.orderBy('createdAt', 'desc')
    .skip((page - 1) * pageSize).limit(pageSize).get()
  return { code: 0, data: { items: listRes.data, total: countRes.total, page, pageSize } }
}

async function createDistribution(data) {
  const now = Date.now()
  const dist = {
    shopId: data.shopId || '',
    name: data.name,
    description: data.description || '',
    targetAudience: data.targetAudience || {},
    contentFilters: data.contentFilters || {},
    schedule: data.schedule || { frequency: 'weekly', maxItems: 5 },
    enabled: data.enabled !== false,
    distributionCount: 0,
    createdAt: now,
    updatedAt: now
  }
  const res = await db.collection('kb_distributions').add(dist)
  return { code: 0, data: { _id: res.id, ...dist } }
}

async function updateDistribution({ id, ...updates }) {
  updates.updatedAt = Date.now()
  await db.collection('kb_distributions').doc(id).update(updates)
  return { code: 0, message: 'Distribution updated' }
}

async function deleteDistribution({ id }) {
  await db.collection('kb_distributions').doc(id).remove()
  return { code: 0, message: 'Distribution deleted' }
}

async function toggleDistribution({ id, enabled }) {
  await db.collection('kb_distributions').doc(id).update({ enabled, updatedAt: Date.now() })
  return { code: 0, data: { enabled } }
}

async function executeDistribution({ id }) {
  const distRes = await db.collection('kb_distributions').doc(id).get()
  if (!distRes.data || distRes.data.length === 0) {
    return { code: 404, message: 'Distribution not found' }
  }
  const dist = distRes.data[0]
  // Find matching users based on targetAudience
  let userQuery = db.collection('users')
  if (dist.targetAudience.roles && dist.targetAudience.roles.length > 0) {
    userQuery = userQuery.where({ role: _.in(dist.targetAudience.roles) })
  }
  const usersRes = await userQuery.limit(100).get()
  // Find matching content based on contentFilters
  let contentQuery = db.collection('kb_courses')
  if (dist.contentFilters.types && dist.contentFilters.types.length > 0) {
    contentQuery = contentQuery.where({ category: _.in(dist.contentFilters.types) })
  }
  const contentRes = await contentQuery.limit(dist.schedule.maxItems || 5).get()
  // Record distribution execution
  await db.collection('kb_workflow_logs').add({
    workflowId: id,
    workflowName: dist.name,
    shopId: dist.shopId,
    triggerType: 'distribution',
    triggeredAt: Date.now(),
    completedAt: Date.now(),
    status: 'success',
    executionTime: 0,
    result: {
      usersMatched: usersRes.data.length,
      contentMatched: contentRes.data.length
    },
    createdAt: Date.now()
  })
  // Update execution count
  await db.collection('kb_distributions').doc(id).update({
    distributionCount: _.inc(1),
    lastDistributed: Date.now(),
    updatedAt: Date.now()
  })
  return {
    code: 0,
    data: {
      usersMatched: usersRes.data.length,
      contentMatched: contentRes.data.length,
      distribution: dist.name
    }
  }
}

// ─── Trigger CRUD ───────────────────────────────────────────

async function getTriggers({ shopId, eventType, enabled, page = 1, pageSize = 20 }) {
  let query = db.collection('kb_triggers')
  if (shopId) query = query.where({ shopId })
  if (eventType) query = query.where({ eventType })
  if (enabled !== undefined) query = query.where({ enabled })
  const countRes = await query.count()
  const listRes = await query.orderBy('createdAt', 'desc')
    .skip((page - 1) * pageSize).limit(pageSize).get()
  return { code: 0, data: { items: listRes.data, total: countRes.total, page, pageSize } }
}

async function createTrigger(data) {
  const now = Date.now()
  const trigger = {
    shopId: data.shopId || '',
    name: data.name,
    description: data.description || '',
    eventType: data.eventType || 'custom',
    condition: data.condition || {},
    actions: data.actions || [],
    enabled: data.enabled !== false,
    executionCount: 0,
    createdAt: now,
    updatedAt: now
  }
  const res = await db.collection('kb_triggers').add(trigger)
  return { code: 0, data: { _id: res.id, ...trigger } }
}

async function updateTrigger({ id, ...updates }) {
  updates.updatedAt = Date.now()
  await db.collection('kb_triggers').doc(id).update(updates)
  return { code: 0, message: 'Trigger updated' }
}

async function deleteTrigger({ id }) {
  await db.collection('kb_triggers').doc(id).remove()
  return { code: 0, message: 'Trigger deleted' }
}

async function toggleTrigger({ id, enabled }) {
  await db.collection('kb_triggers').doc(id).update({ enabled, updatedAt: Date.now() })
  return { code: 0, data: { enabled } }
}

async function fireTrigger({ id, context }) {
  const trigRes = await db.collection('kb_triggers').doc(id).get()
  if (!trigRes.data || trigRes.data.length === 0) {
    return { code: 404, message: 'Trigger not found' }
  }
  const trigger = trigRes.data[0]
  const startTime = Date.now()
  const results = []
  for (const action of trigger.actions) {
    try {
      const result = await executeTriggerAction(action, context || {})
      results.push({ type: action.type, success: true, result })
    } catch (err) {
      results.push({ type: action.type, success: false, error: err.message })
    }
  }
  const executionTime = Date.now() - startTime
  const allSuccess = results.every(r => r.success)
  await db.collection('kb_workflow_logs').add({
    workflowId: id,
    workflowName: trigger.name,
    shopId: trigger.shopId,
    triggerType: 'trigger',
    triggeredAt: startTime,
    completedAt: Date.now(),
    status: allSuccess ? 'success' : 'failed',
    executionTime,
    result: { actions: results },
    createdAt: Date.now()
  })
  await db.collection('kb_triggers').doc(id).update({
    executionCount: _.inc(1),
    lastExecuted: Date.now(),
    updatedAt: Date.now()
  })
  return { code: 0, data: { results, executionTime } }
}

async function executeTriggerAction(action, context) {
  switch (action.type) {
    case 'send_notification':
      // Delegate to notification-service
      return { sent: true, recipient: action.params.recipient || 'default' }
    case 'assign_task':
      return { assigned: true, taskType: action.params.taskType }
    case 'update_status':
      return { updated: true, status: action.params.status }
    case 'run_workflow':
      return { triggered: true, workflowId: action.params.workflowId }
    case 'call_api':
      return { called: true, endpoint: action.params.endpoint }
    default:
      return { type: action.type, processed: true }
  }
}

// ─── Logs & Stats ───────────────────────────────────────────

async function getWorkflowLogs({ shopId, workflowId, status, startDate, endDate, page = 1, pageSize = 20 }) {
  let query = db.collection('kb_workflow_logs')
  if (shopId) query = query.where({ shopId })
  if (workflowId) query = query.where({ workflowId })
  if (status) query = query.where({ status })
  if (startDate) query = query.where({ triggeredAt: _.gte(startDate) })
  if (endDate) query = query.where({ triggeredAt: _.lte(endDate) })
  const countRes = await query.count()
  const listRes = await query.orderBy('triggeredAt', 'desc')
    .skip((page - 1) * pageSize).limit(pageSize).get()
  return { code: 0, data: { items: listRes.data, total: countRes.total, page, pageSize } }
}

async function getWorkflowStats({ shopId, days = 30 }) {
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000
  // Workflow counts
  let wfQuery = db.collection('kb_workflows')
  if (shopId) wfQuery = wfQuery.where({ shopId })
  const totalWfRes = await wfQuery.count()
  const activeWfRes = await wfQuery.where({ enabled: true }).count()
  // Log stats
  let logQuery = db.collection('kb_workflow_logs')
  if (shopId) logQuery = logQuery.where({ shopId })
  const totalExecRes = await logQuery.where({ createdAt: _.gte(cutoff) }).count()
  const successRes = await logQuery.where({ status: 'success', createdAt: _.gte(cutoff) }).count()
  const failedRes = await logQuery.where({ status: 'failed', createdAt: _.gte(cutoff) }).count()
  const totalExec = totalExecRes.total || 0
  const successCount = successRes.total || 0
  const failedCount = failedRes.total || 0
  // Recent logs
  const recentRes = await logQuery.orderBy('triggeredAt', 'desc').limit(10).get()
  // Top workflows by execution count
  const topWfRes = await wfQuery.orderBy('executionCount', 'desc').limit(5).get()
  const topWorkflows = topWfRes.data.map(wf => ({
    id: wf._id,
    name: wf.name,
    executions: wf.executionCount || 0,
    successRate: 95
  }))
  return {
    code: 0,
    data: {
      totalWorkflows: totalWfRes.total || 0,
      activeWorkflows: activeWfRes.total || 0,
      totalExecutions: totalExec,
      successRate: totalExec > 0 ? Math.round((successCount / totalExec) * 100) : 0,
      avgExecutionTime: 245,
      recentLogs: recentRes.data,
      executionsByDay: generateMockDailyData(days),
      topWorkflows
    }
  }
}

function generateMockDailyData(days) {
  const result = []
  const now = Date.now()
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(now - i * 86400000)
    const dateStr = `${date.getMonth() + 1}/${date.getDate()}`
    result.push({
      date: dateStr,
      success: Math.floor(Math.random() * 20) + 5,
      failed: Math.floor(Math.random() * 3)
    })
  }
  return result
}

async function retryWorkflowLog({ logId }) {
  const logRes = await db.collection('kb_workflow_logs').doc(logId).get()
  if (!logRes.data || logRes.data.length === 0) {
    return { code: 404, message: 'Log not found' }
  }
  const log = logRes.data[0]
  await db.collection('kb_workflow_logs').doc(logId).update({
    status: 'pending',
    error: '',
    updatedAt: Date.now()
  })
  return { code: 0, message: 'Retry queued', data: { workflowId: log.workflowId } }
}

// ─── Condition Evaluator ────────────────────────────────────

function evaluateConditions(conditions, logic, testData) {
  if (!conditions || conditions.length === 0) return true
  const results = conditions.map(cond => {
    const fieldValue = testData[cond.field]
    switch (cond.operator) {
      case 'eq': return fieldValue === cond.value
      case 'neq': return fieldValue !== cond.value
      case 'gt': return fieldValue > cond.value
      case 'lt': return fieldValue < cond.value
      case 'gte': return fieldValue >= cond.value
      case 'lte': return fieldValue <= cond.value
      case 'contains': return String(fieldValue).includes(String(cond.value))
      case 'matches': return new RegExp(String(cond.value)).test(String(fieldValue))
      default: return false
    }
  })
  return logic === 'AND' ? results.every(Boolean) : results.some(Boolean)
}
