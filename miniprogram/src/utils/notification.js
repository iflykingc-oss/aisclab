/**
 * src/utils/notification.js
 * ─────────────────────────────────────────────────────────────────────────────
 * 微信订阅消息封装
 *
 * 使用方式：
 *   1. 在合适时机调用 requestSubscribe() 获取用户授权
 *   2. 触发业务操作后自动在云端发送通知
 *   3. 用户可在"通知管理"页面查看/管理通知
 *
 * 模板ID配置：
 *   请在微信小程序后台申请订阅消息模板，并替换下面的占位符
 */

// ── 模板ID配置（占位符 — 请替换为真实模板ID） ─────────────────────────────────
export const TPL_QUOTA_WARN   = 'YOUR_QUOTA_WARN_TEMPLATE_ID'
export const TPL_AUDIT_RESULT = 'YOUR_AUDIT_RESULT_TEMPLATE_ID'
export const TPL_ANNOUNCEMENT = 'YOUR_ANNOUNCEMENT_TEMPLATE_ID'

const ALL_TEMPLATES = [TPL_QUOTA_WARN, TPL_AUDIT_RESULT, TPL_ANNOUNCEMENT].filter(
  id => id && !id.startsWith('YOUR_')
)

/**
 * 请求用户订阅消息授权
 * @param {object} opts
 * @param {boolean} opts.quota    是否请求额度告警授权
 * @param {boolean} opts.audit    是否请求审核结果授权
 * @param {boolean} opts.announce 是否请求公告通知授权
 * @returns {Promise<{ accepted: string[], rejected: string[] }>}
 */
export function requestSubscribe(opts = {}) {
  return new Promise((resolve, reject) => {
    // #ifdef MP-WEIXIN
    const tmplIds = []
    if (opts.quota    && TPL_QUOTA_WARN   && !TPL_QUOTA_WARN.startsWith('YOUR_'))   tmplIds.push(TPL_QUOTA_WARN)
    if (opts.audit    && TPL_AUDIT_RESULT && !TPL_AUDIT_RESULT.startsWith('YOUR_')) tmplIds.push(TPL_AUDIT_RESULT)
    if (opts.announce && TPL_ANNOUNCEMENT && !TPL_ANNOUNCEMENT.startsWith('YOUR_')) tmplIds.push(TPL_ANNOUNCEMENT)

    if (tmplIds.length === 0) {
      console.warn('[notification] 模板ID未配置，跳过订阅请求')
      resolve({ accepted: [], rejected: [], skipped: true })
      return
    }

    wx.requestSubscribeMessage({
      tmplIds,
      success(res) {
        const accepted = []
        const rejected = []
        for (const id of tmplIds) {
          if (res[id] === 'accept') accepted.push(id)
          else rejected.push(id)
        }
        const prev = uni.getStorageSync('notification_subscriptions') || {}
        accepted.forEach(id => { prev[id] = Date.now() })
        uni.setStorageSync('notification_subscriptions', prev)
        resolve({ accepted, rejected })
      },
      fail(err) {
        console.warn('[notification] requestSubscribeMessage fail:', err)
        reject(err)
      }
    })
    // #endif
    // #ifndef MP-WEIXIN
    resolve({ accepted: [], rejected: [], skipped: true })
    // #endif
  })
}

/**
 * 调用云函数发送通知
 */
export async function sendNotification(params) {
  const token = uni.getStorageSync('auth_token') || ''
  if (!token) return { code: 401, message: '未登录' }

  // #ifdef MP-WEIXIN
  try {
    const res = await uni.cloud.callFunction({
      name: 'notification-service',
      data: { action: 'sendNotification', data: { ...params }, token },
    })
    return res.result || { code: 500, message: '调用失败' }
  } catch (e) {
    console.error('[notification] sendNotification error:', e)
    return { code: 500, message: e.message || '网络错误' }
  }
  // #endif
  return { code: 500, message: '非微信小程序环境' }
}

/**
 * 获取用户通知列表
 */
export async function getNotifications(opts = {}) {
  const token = uni.getStorageSync('auth_token') || ''
  // #ifdef MP-WEIXIN
  try {
    const res = await uni.cloud.callFunction({
      name: 'notification-service',
      data: {
        action: 'getNotifications',
        data: { page: opts.page || 1, pageSize: opts.pageSize || 20, ...opts },
        token,
      },
    })
    return res.result || { code: 500, message: '调用失败' }
  } catch (e) {
    return { code: 500, message: e.message || '网络错误' }
  }
  // #endif
  return { code: 500, message: '非微信小程序环境' }
}

/**
 * 获取未读通知数量
 */
export async function getUnreadCount() {
  const token = uni.getStorageSync('auth_token') || ''
  // #ifdef MP-WEIXIN
  try {
    const res = await uni.cloud.callFunction({
      name: 'notification-service',
      data: { action: 'getUnreadCount', data: {}, token },
    })
    return res.result || { code: 500, message: '调用失败' }
  } catch (e) {
    return { code: 500, message: e.message || '网络错误' }
  }
  // #endif
  return { code: 500, message: '非微信小程序环境' }
}

/**
 * 标记通知已读
 */
export async function markAsRead(notificationId) {
  const token = uni.getStorageSync('auth_token') || ''
  // #ifdef MP-WEIXIN
  try {
    const res = await uni.cloud.callFunction({
      name: 'notification-service',
      data: { action: 'markAsRead', data: { notificationId }, token },
    })
    return res.result || { code: 500, message: '调用失败' }
  } catch (e) {
    return { code: 500, message: e.message || '网络错误' }
  }
  // #endif
  return { code: 500, message: '非微信小程序环境' }
}

/**
 * 全部标记已读
 */
export async function markAllAsRead() {
  const token = uni.getStorageSync('auth_token') || ''
  // #ifdef MP-WEIXIN
  try {
    const res = await uni.cloud.callFunction({
      name: 'notification-service',
      data: { action: 'markAllAsRead', data: {}, token },
    })
    return res.result || { code: 500, message: '调用失败' }
  } catch (e) {
    return { code: 500, message: e.message || '网络错误' }
  }
  // #endif
  return { code: 500, message: '非微信小程序环境' }
}

/**
 * 删除通知
 */
export async function deleteNotification(notificationId) {
  const token = uni.getStorageSync('auth_token') || ''
  // #ifdef MP-WEIXIN
  try {
    const res = await uni.cloud.callFunction({
      name: 'notification-service',
      data: { action: 'deleteNotification', data: { notificationId }, token },
    })
    return res.result || { code: 500, message: '调用失败' }
  } catch (e) {
    return { code: 500, message: e.message || '网络错误' }
  }
  // #endif
  return { code: 500, message: '非微信小程序环境' }
}

/**
 * 通知类型中文名称
 */
export function getNotificationTypeName(type) {
  const map = { quota_warn: '额度告警', audit_result: '审核通知', announcement: '系统公告' }
  return map[type] || type
}

/**
 * 通知类型图标
 */
export function getNotificationTypeIcon(type) {
  const map = { quota_warn: '⚠️', audit_result: '📋', announcement: '📢' }
  return map[type] || '📩'
}

/**
 * 格式化时间（相对时间）
 */
export function formatNotificationTime(ts) {
  if (!ts) return ''
  const now = Date.now()
  const diff = now - ts
  const min = Math.floor(diff / 60000)
  const hour = Math.floor(diff / 3600000)
  const day = Math.floor(diff / 86400000)

  if (min < 1) return '刚刚'
  if (min < 60) return `${min}分钟前`
  if (hour < 24) return `${hour}小时前`
  if (day < 7) return `${day}天前`

  const d = new Date(ts)
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
}
