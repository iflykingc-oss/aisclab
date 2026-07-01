/**
 * cloudfunctions/common/security.js
 * ─────────────────────────────────────────────────────────────────────────────
 * 安全中间件 — 多租户隔离 + 权限校验
 *
 * 提供以下函数：
 *   verifyTokenAndGetUser(cloud, event) — 验证 Token，返回用户信息
 *   checkPermission(user, requiredRole) — 角色权限校验
 *
 * 权限优先级：admin=3, boss=2, staff=1
 * 注：此文件被各云函数通过 require('../common/security') 引入。
 */

'use strict'

// 角色优先级映射
const ROLE_LEVEL = {
  admin: 3,
  boss:  2,
  staff: 1,
  // 兼容现有角色名称
  shop_admin: 2,
  employee:   1,
}

/**
 * 验证 Token 并返回用户信息
 *
 * @param {object} cloud  wx-server-sdk cloud 实例（已初始化）
 * @param {object} event  云函数 event 对象（须包含 event.token）
 * @returns {Promise<{ user_id, username, role, shop_id, is_pro, ... }>}
 * @throws {{ code: 401, message: string }} Token 无效时抛出
 */
async function verifyTokenAndGetUser(cloud, event) {
  const token = event.token

  if (!token || typeof token !== 'string' || !token.trim()) {
    throw { code: 401, message: 'Invalid Token' }
  }

  let result
  try {
    const res = await cloud.callFunction({
      name: 'auth-service',
      data: { action: 'verifyToken', data: { token } },
    })
    result = res.result || {}
  } catch (e) {
    console.error('[security] verifyTokenAndGetUser callFunction error:', e)
    throw { code: 401, message: 'Invalid Token' }
  }

  if (result.code !== 0) {
    throw { code: 401, message: result.message || 'Invalid Token' }
  }

  const user = result.data
  if (!user || !user.user_id) {
    throw { code: 401, message: 'Invalid Token' }
  }

  // 确保 shop_id 和 role 有默认值
  user.shop_id = user.shop_id || 'default_shop'
  user.role    = user.role    || 'staff'

  return user
}

/**
 * 检查用户角色权限
 *
 * @param {object} user          verifyTokenAndGetUser 返回的用户对象
 * @param {string} requiredRole  所需最低角色（'admin' | 'boss' | 'staff'）
 * @throws {{ code: 403, message: string }} 权限不足时抛出
 */
function checkPermission(user, requiredRole) {
  if (!user || !user.role) {
    throw { code: 403, message: 'Forbidden' }
  }

  const userLevel     = ROLE_LEVEL[user.role]     || 0
  const requiredLevel = ROLE_LEVEL[requiredRole]   || 0

  if (userLevel < requiredLevel) {
    throw {
      code:    403,
      message: `权限不足，需要 ${requiredRole} 及以上权限（当前：${user.role}）`,
    }
  }
}

module.exports = {
  verifyTokenAndGetUser,
  checkPermission,
  ROLE_LEVEL,
}
