const tcb = require('@cloudbase/node-sdk')
const app = tcb.init({ env: tcb.SYMBOL_CURRENT_ENV })
const db = app.database()
const _ = db.command

exports.main = async (event, context) => {
  const { action, data } = event
  try {
    switch (action) {
      case 'sendNotification': return await sendNotification(data)
      case 'getUserNotifications': return await getUserNotifications(data)
      case 'markAsRead': return await markAsRead(data)
      case 'markAllAsRead': return await markAllAsRead(data)
      case 'deleteNotification': return await deleteNotification(data)
      case 'getNotificationStats': return await getNotificationStats(data)
      case 'createTemplate': return await createTemplate(data)
      case 'getTemplates': return await getTemplates(data)
      default: return { code: 400, message: 'Unknown action: ' + action }
    }
  } catch (error) { return { code: 500, message: error.message } }
}

async function sendNotification({ userId, title, content, type, priority, relatedId }) {
  const n = { userId, title, content, type: type || 'info', priority: priority || 'normal', relatedId: relatedId || null, read: false, createdAt: Date.now() }
  const res = await db.collection('notifications').add(n)
  return { code: 0, data: { id: res.id, ...n } }
}

async function getUserNotifications({ userId, page = 1, pageSize = 20, unreadOnly, type }) {
  let query = db.collection('notifications').where({ userId })
  if (unreadOnly) query = query.where({ read: false })
  if (type) query = query.where({ type })
  const count = await query.count()
  const list = await query.orderBy('createdAt', 'desc').skip((page - 1) * pageSize).limit(pageSize).get()
  return { code: 0, data: { items: list.data, total: count.total, page, pageSize } }
}

async function markAsRead({ notificationId }) {
  await db.collection('notifications').doc(notificationId).update({ read: true, readAt: Date.now() })
  return { code: 0, message: 'Marked as read' }
}

async function markAllAsRead({ userId }) {
  await db.collection('notifications').where({ userId, read: false }).update({ read: true, readAt: Date.now() })
  return { code: 0, message: 'All marked as read' }
}

async function deleteNotification({ notificationId }) {
  await db.collection('notifications').doc(notificationId).remove()
  return { code: 0, message: 'Deleted' }
}

async function getNotificationStats({ userId, days = 7 }) {
  const cutoff = Date.now() - days * 86400000
  const total = await db.collection('notifications').where({ userId, createdAt: _.gte(cutoff) }).count()
  const unread = await db.collection('notifications').where({ userId, read: false, createdAt: _.gte(cutoff) }).count()
  const byType = await db.collection('notifications').where({ userId, createdAt: _.gte(cutoff) }).get()
  const typeMap = {}
  byType.data.forEach(n => { typeMap[n.type] = (typeMap[n.type] || 0) + 1 })
  return { code: 0, data: { total: total.total, unread: unread.total, byType } }
}

async function createTemplate({ name, type, title, content, priority }) {
  const t = { name, type, title, content, priority: priority || 'normal', createdAt: Date.now() }
  const res = await db.collection('notification_templates').add(t)
  return { code: 0, data: { id: res.id, ...t } }
}

async function getTemplates({ type }) {
  let query = db.collection('notification_templates')
  if (type) query = query.where({ type })
  const list = await query.orderBy('createdAt', 'desc').get()
  return { code: 0, data: list.data || [] }
}