/**
 * cloudfunctions/notification-service/index.js
 * ─────────────────────────────────────────────────────────────────────────────
 * CloudBase 云函数 — 微信订阅消息通知服务
 *
 * 提供以下 action：
 *   sendNotification    — 发送通知（内部调用，存入 notifications 集合）
 *   getNotifications    — 查询用户通知列表（分页）
 *   markAsRead          — 标记通知已读
 *   markAllAsRead       — 全部标记已读
 *   getUnreadCount      — 获取未读数量
 *   deleteNotification  — 删除通知
 *
 * 通知类型：
 *   quota_warn   — 额度告警（额度<20%触发）
 *   audit_result — 审核结果（审核状态变更时触发）
 *   announcement — 新公告通知（管理员发布公告时触发）
 */

'use strict'

const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db  = cloud.database()
const _   = db.command
const COL = 'notifications'

// ─── Token 验证辅助函数 ────────────────────────────────────────────────────────
async function _verifyToken(token) {
  if (!token) {
    const e = new Error('未登录，无法调用此服务')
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

// ─── Entry point ─────────────────────────────────────────────────────────────
exports.main = async (event, context) => {
  const { action, data = {} } = event

  // sendNotification 不需要 Token（云函数间内部调用）
  if (action !== 'sendNotification') {
    let caller
    try {
      caller = await _verifyToken(event.token)
    } catch (e) {
      return _err(e.code || 401, e.message || '鉴权失败')
    }
    data._userId = caller.user_id
    data._role = caller.role
  }

  try {
    switch (action) {
      case 'sendNotification':   return await sendNotification(data)
      case 'getNotifications':   return await getNotifications(data)
      case 'markAsRead':         return await markAsRead(data)
      case 'markAllAsRead':      return await markAllAsRead(data)
      case 'getUnreadCount':     return await getUnreadCount(data)
      case 'deleteNotification': return await deleteNotification(data)
      default:
        return _err(400, `未知 action：${action}`)
    }
  } catch (e) {
    console.error(`[notification-service] action=${action} error:`, e)
    return _err(500, e.message || '服务器内部错误')
  }
}

// ─── sendNotification ────────────────────────────────────────────────────────
async function sendNotification(data) {
  const { userId, type, title, content, extra = {} } = data

  if (!userId) return _err(400, '缺少 userId')
  if (!type)   return _err(400, '缺少 type')
  if (!title)  return _err(400, '缺少 title')

  const VALID_TYPES = ['quota_warn', 'audit_result', 'announcement']
  if (!VALID_TYPES.includes(type)) {
    return _err(400, `无效通知类型：${type}`)
  }

  const payload = {
    userId,
    type,
    title: String(title).slice(0, 100),
    content: String(content || '').slice(0, 500),
    extra,
    isRead: false,
    createdAt: Date.now(),
  }

  try {
    const res = await db.collection(COL).add({ data: payload })
    payload._id = res._id

    // 尝试推送微信订阅消息
    try {
      await _pushWechatMessage(userId, type, payload)
    } catch (pushErr) {
      console.warn('[notification-service] 微信订阅消息推送失败:', pushErr.message)
    }

    return _ok({ _id: res._id, ...payload })
  } catch (e) {
    console.error('[notification-service] 写入通知失败:', e)
    return _err(500, '写入通知失败')
  }
}

// ─── _pushWechatMessage ──────────────────────────────────────────────────────
async function _pushWechatMessage(userId, type, notification) {
  // ── 模板ID配置（占位符 — 请在微信小程序后台申请后替换） ──────────────────
  const TPL_QUOTA_WARN   = 'YOUR_QUOTA_WARN_TEMPLATE_ID'
  const TPL_AUDIT_RESULT = 'YOUR_AUDIT_RESULT_TEMPLATE_ID'
  const TPL_ANNOUNCEMENT = 'YOUR_ANNOUNCEMENT_TEMPLATE_ID'

  const templateMap = {
    quota_warn:   TPL_QUOTA_WARN,
    audit_result: TPL_AUDIT_RESULT,
    announcement: TPL_ANNOUNCEMENT,
  }

  const templateId = templateMap[type]
  if (!templateId || templateId.startsWith('YOUR_')) {
    console.log('[notification-service] 模板ID未配置，跳过微信推送')
    return
  }

  const page = type === 'announcement' ? '/pages/notifications/index' : '/pages/index/index'
  let messageData = {}

  if (type === 'quota_warn') {
    messageData = {
      thing1: { value: notification.title.slice(0, 20) },
      thing2: { value: notification.content.slice(0, 20) },
      time3:  { value: _formatDate(notification.createdAt) },
    }
  } else if (type === 'audit_result') {
    messageData = {
      thing1: { value: notification.title.slice(0, 20) },
      thing2: { value: notification.content.slice(0, 20) },
      time3:  { value: _formatDate(notification.createdAt) },
    }
  } else if (type === 'announcement') {
    messageData = {
      thing1: { value: notification.title.slice(0, 20) },
      thing2: { value: notification.content.slice(0, 20) },
      time3:  { value: _formatDate(notification.createdAt) },
    }
  }

  try {
    const userRes = await db.collection('users').where({ _id: userId, shop_id: getShopId(event) }).get()
    const user = userRes.data || {}
    if (!user.openid) {
      console.warn('[notification-service] 用户无 openid，跳过推送:', userId)
      return
    }

    await cloud.openapi.subscribeMessage.send({
      touser: user.openid,
      page,
      lang: 'zh_CN',
      data: messageData,
      templateId,
      miniprogramState: 'formal',
    })
    console.log('[notification-service] 微信订阅消息推送成功:', userId, type)
  } catch (e) {
    console.warn('[notification-service] subscribeMessage.send failed:', e.errCode, e.message)
    throw e
  }
}

// ─── getNotifications ────────────────────────────────────────────────────────
async function getNotifications(data) {
  const userId = data._userId
  const page     = Math.max(1, parseInt(data.page, 10) || 1)
  const pageSize = Math.min(100, Math.max(1, parseInt(data.pageSize, 10) || 20))
  const offset   = (page - 1) * pageSize

  const where = { userId, shop_id: getShopId(event) }
  if (data.type) where.type = data.type
  if (data.isRead !== undefined && data.isRead !== null) where.isRead = data.isRead

  const countRes = await db.collection(COL).where(where).count()
  const total = countRes.total || 0

  const res = await db.collection(COL)
    .where(where)
    .orderBy('createdAt', 'desc')
    .skip(offset)
    .limit(pageSize)
    .get()

  return _ok({
    list:     res.data || [],
    total,
    page,
    pageSize,
    hasMore:  offset + pageSize < total,
  })
}

// ─── markAsRead ──────────────────────────────────────────────────────────────
async function markAsRead(data) {
  const userId = data._userId
  const notificationId = data.notificationId

  if (!notificationId) return _err(400, '缺少 notificationId')

  const doc = await db.collection(COL).where({ _id: notificationId, shop_id: getShopId(event) }).get()
  if (!doc.data) return _err(404, '通知不存在')
  if (doc.data.userId !== userId) return _err(403, '无权操作此通知')

  await db.collection(COL).where({ _id: notificationId, shop_id: getShopId(event) }).update({
    data: { isRead: true, readAt: Date.now() }
  })

  return _ok({ notificationId, isRead: true })
}

// ─── markAllAsRead ───────────────────────────────────────────────────────────
async function markAllAsRead(data) {
  const userId = data._userId
  const where = { userId, isRead: false }
  const res = await db.collection(COL).where(where).update({
    data: { isRead: true, readAt: Date.now() }
  })
  return _ok({ updated: res.updated || 0 })
}

// ─── getUnreadCount ──────────────────────────────────────────────────────────
async function getUnreadCount(data) {
  const userId = data._userId
  const countRes = await db.collection(COL)
    .where({ userId, isRead: false })
    .count()
  return _ok({ count: countRes.total || 0 })
}

// ─── deleteNotification ──────────────────────────────────────────────────────
async function deleteNotification(data) {
  const userId = data._userId
  const notificationId = data.notificationId

  if (!notificationId) return _err(400, '缺少 notificationId')

  const doc = await db.collection(COL).where({ _id: notificationId, shop_id: getShopId(event) }).get()
  if (!doc.data) return _err(404, '通知不存在')
  if (doc.data.userId !== userId) return _err(403, '无权操作此通知')

  await db.collection(COL).where({ _id: notificationId, shop_id: getShopId(event) }).remove()
  return _ok({ notificationId, deleted: true })
}

// ─── Shared helpers ───────────────────────────────────────────────────────────
function _ok(data) { return { code: 0, data } }
function _err(code, message) { return { code, message } }

function _formatDate(ts) {
  const d = new Date(ts)
  const Y = d.getFullYear()
  const M = String(d.getMonth() + 1).padStart(2, '0')
  const D = String(d.getDate()).padStart(2, '0')
  const h = String(d.getHours()).padStart(2, '0')
  const m = String(d.getMinutes()).padStart(2, '0')
  return `${Y}-${M}-${D} ${h}:${m}`
}
