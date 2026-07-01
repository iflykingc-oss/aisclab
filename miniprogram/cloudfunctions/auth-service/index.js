/**
 * cloudfunctions/auth-service/index.js
 * ─────────────────────────────────────────────────────────────────────────────
 * CloudBase 云函数 — 账号密码登录鉴权
 *
 * 提供以下 action：
 *   login       — 账号密码验证，成功返回 Token + 用户基础信息
 *   verifyToken — 内部调用：验证 Token 是否有效，返回 user 信息
 *   initAdmin   — 一次性初始化：插入默认管理员账号（需安全调用）
 *
 * 安全原则：
 *   1. 前端只传明文密码，云函数用 bcryptjs.compare 与 DB 中哈希比对
 *   2. 数据库绝不存明文密码
 *   3. Token 使用随机串 + 时间戳，存储在 users 表（sessions 字段）
 *   4. 账号到期 / 禁用 均由 DB 字段控制
 *
 * users 集合 Schema：
 *   _id:        string      — 文档ID（如 "user_admin"）
 *   username:   string      — 登录账号（唯一）
 *   password:   string      — bcrypt 哈希（$2a$10$...）
 *   role:       string      — admin / shop_admin / employee / agent
 *   shop_id:    string|null — 所属店铺 ID
 *   agent_level:string|null — 代理级别
 *   enabled:    boolean     — 账号开关
 *   is_pro:     boolean     — 是否专业版
 *   expired_at: number|null — 到期时间戳（null = 永久有效）
 *   created_at: number      — 创建时间戳
 *   last_login: number|null — 最后登录时间戳
 *   sessions:   object      — { [token]: expiresAt }（Token 存储）
 *
 * 错误响应：{ code: number, message: string }
 * 成功响应：{ code: 0, data: any }
 */

'use strict'

const cloud  = require('wx-server-sdk')
const bcrypt = require('bcryptjs')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db      = cloud.database()
const _       = db.command
const COL     = 'users'

// Token 有效期：30天
const TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000

// ─── Entry point ─────────────────────────────────────────────────────────────
exports.main = async (event, context) => {
  const { action, data = {} } = event

  try {
    switch (action) {
      case 'login':            return await actionLogin(data)
      case 'verifyToken':      return await actionVerifyToken(data)
      case 'initAdmin':        return await actionInitAdmin(data)
      case 'listUsers':        return await actionListUsers(data, event)
      case 'createUser':       return await actionCreateUser(data, event)
      case 'updateUser':       return await actionUpdateUser(data, event)
      case 'deleteUser':       return await actionDeleteUser(data, event)
      case 'resetPassword':    return await actionResetPassword(data, event)
      case 'updateUserRole':   return await actionUpdateUserRole(data, event)
      case 'toggleUserStatus': return await actionToggleUserStatus(data, event)
      default:
        return _err(400, `未知 action：${action}`)
    }
  } catch (e) {
    console.error(`[auth-service] action=${action} error:`, e)
    return _err(500, e.message || '服务器内部错误')
  }
}

// ─── login ────────────────────────────────────────────────────────────────────
/**
 * 账号密码登录
 * 输入：{ username: string, password: string }
 * 成功：{ token, username, role, is_pro, shop_id }
 */
async function actionLogin(data) {
  const { username, password } = data

  // 基本校验
  if (!username || typeof username !== 'string' || !username.trim()) {
    return _err(400, '账号不能为空')
  }
  if (!password || typeof password !== 'string' || !password) {
    return _err(400, '密码不能为空')
  }

  const u = username.trim().toLowerCase()

  // 查询 users 表
  let userDoc
  try {
    const res = await db.collection(COL).where({ username: u }).limit(1).get()
    if (!res.data || res.data.length === 0) {
      // 账号不存在 → 返回通用错误，防止枚举
      return _err(401, '账号或密码错误')
    }
    userDoc = res.data[0]
  } catch (e) {
    console.error('[auth-service] DB query error:', e)
    return _err(500, '数据库查询失败')
  }

  // 账号禁用检查
  if (userDoc.enabled === false) {
    return _err(401, '账号已被禁用，请联系管理员')
  }

  // 账号过期检查
  if (userDoc.expired_at !== null && userDoc.expired_at !== undefined) {
    if (userDoc.expired_at < Date.now()) {
      return _err(403, '账号已过期，请联系管理员续费')
    }
  }

  // 密码验证（bcryptjs.compare：明文 vs 哈希）
  let passwordMatch = false
  try {
    passwordMatch = await bcrypt.compare(password, userDoc.password)
  } catch (e) {
    console.error('[auth-service] bcrypt.compare error:', e)
    return _err(500, '密码验证失败，请稍后重试')
  }

  if (!passwordMatch) {
    return _err(401, '账号或密码错误')
  }

  // 生成 Token（随机串 + 时间戳）
  const token    = _generateToken()
  const expiresAt = Date.now() + TOKEN_TTL_MS

  // 写入 Token 到 users 表（sessions 字段）
  // 使用 DB set 操作支持嵌套 key
  try {
    await db.collection(COL).doc(userDoc._id).update({
      data: {
        last_login: Date.now(),
        // 用 _.set 追加 Token，避免覆盖其他 session
        [`sessions.${token}`]: expiresAt,
      }
    })
  } catch (e) {
    // Token 写入失败不阻断登录，但记录日志
    console.warn('[auth-service] failed to persist token:', e)
  }

  // Fetch role permissions
  let permissions = null;
  try {
    const roleRes = await db.collection('roles').where({ name: userDoc.role }).limit(1).get();
    if (roleRes.data && roleRes.data.length > 0) {
      const roleDoc = roleRes.data[0];
      permissions = roleDoc.permissions || null;
    }
  } catch (e) {
    console.warn('[auth-service] failed to fetch role permissions:', e);
  }

  const quotaTotal = userDoc.quota_total !== undefined ? userDoc.quota_total
    : (userDoc.quota_limit !== undefined ? userDoc.quota_limit : 1000)
  const quotaUsed  = userDoc.quota_used  !== undefined ? userDoc.quota_used
    : (userDoc.used_quota  !== undefined ? userDoc.used_quota  : 0)

  return _ok({
    token,
    username:    userDoc.username,
    role:        userDoc.role        || 'staff',
    is_pro:      userDoc.is_pro      || false,
    shop_id:     userDoc.shop_id     || 'default_shop',
    permissions: permissions,
    tier:        userDoc.tier        || 'free',
    quota_total: quotaTotal,
    quota_used:  quotaUsed,
    quota_limit: quotaTotal,
    used_quota:  quotaUsed,
  })
}

// ─── verifyToken ──────────────────────────────────────────────────────────────
/**
 * 验证 Token 有效性（供 product-service / ai-service 内部调用）
 * 输入：{ token: string }
 * 成功：{ username, role, is_pro, shop_id }
 */
async function actionVerifyToken(data) {
  const { token } = data
  if (!token) return _err(401, '缺少 Token')

  let userDoc
  try {
    // 查找包含此 token 的 user
    // CloudBase 嵌套对象查询：sessions.<token> 字段存在且 > 0
    const res = await db.collection(COL)
      .where({ [`sessions.${token}`]: _.gt(0) })
      .limit(1)
      .get()
    if (!res.data || res.data.length === 0) {
      return _err(401, 'Token 无效或已过期')
    }
    userDoc = res.data[0]
  } catch (e) {
    console.error('[auth-service] verifyToken DB error:', e)
    return _err(500, 'Token 验证失败')
  }

  // 检查 Token 是否过期
  const expiresAt = userDoc.sessions && userDoc.sessions[token]
  if (!expiresAt || expiresAt < Date.now()) {
    // 清理过期 Token
    try {
      await db.collection(COL).doc(userDoc._id).update({
        data: { [`sessions.${token}`]: _.remove() }
      })
    } catch (_) {}
    return _err(401, 'Token 已过期，请重新登录')
  }

  // 账号状态二次校验（防止账号被禁后 Token 仍有效）
  if (userDoc.enabled === false) {
    return _err(401, '账号已被禁用')
  }
  if (userDoc.expired_at !== null && userDoc.expired_at !== undefined) {
    if (userDoc.expired_at < Date.now()) {
      return _err(403, '账号已过期')
    }
  }

  // Fetch role permissions
  let vPermissions = null;
  try {
    const vRoleRes = await db.collection('roles').where({ name: userDoc.role }).limit(1).get();
    if (vRoleRes.data && vRoleRes.data.length > 0) {
      const vRoleDoc = vRoleRes.data[0];
      vPermissions = vRoleDoc.permissions || null;
    }
  } catch (e) {
    console.warn('[auth-service] verifyToken failed to fetch role permissions:', e);
  }

  const vQuotaTotal = userDoc.quota_total !== undefined ? userDoc.quota_total
    : (userDoc.quota_limit !== undefined ? userDoc.quota_limit : 1000)
  const vQuotaUsed  = userDoc.quota_used  !== undefined ? userDoc.quota_used
    : (userDoc.used_quota  !== undefined ? userDoc.used_quota  : 0)

  return _ok({
    user_id:     userDoc._id,
    username:    userDoc.username,
    role:        userDoc.role        || 'staff',
    is_pro:      userDoc.is_pro      || false,
    shop_id:     userDoc.shop_id     || 'default_shop',
    permissions: vPermissions,
    tier:        userDoc.tier        || 'free',
    quota_total: vQuotaTotal,
    quota_used:  vQuotaUsed,
    quota_limit: vQuotaTotal,
    used_quota:  vQuotaUsed,
  })
}

// ─── initAdmin ────────────────────────────────────────────────────────────────
/**
 * 幂等初始化测试账号（可重复调用，已存在则跳过）
 *
 * 创建以下 3 个账号：
 *   admin        / admin123  (role: admin)
 *   test_manager / 123456    (role: shop_admin)
 *   test_employee/ 123456    (role: employee)
 */
async function actionInitAdmin(data) {
  const saltRounds = 10

  // 待创建账号列表
  const SEED_USERS = [
    {
      _id:         'user_admin',
      username:    'admin',
      rawPassword: data.adminPassword || 'admin123',
      role:        'admin',
      is_pro:      true,
    },
    {
      _id:         'user_test_manager',
      username:    'test_manager',
      rawPassword: '123456',
      role:        'shop_admin',
      is_pro:      false,
    },
    {
      _id:         'user_test_employee',
      username:    'test_employee',
      rawPassword: '123456',
      role:        'employee',
      is_pro:      false,
    },
  ]

  const results = []

  for (const seed of SEED_USERS) {
    // 1. 检查账号是否已存在（幂等：已存在则跳过）
    let exists = false
    try {
      const res = await db.collection(COL)
        .where({ username: seed.username })
        .limit(1)
        .get()
      exists = res.data && res.data.length > 0
    } catch (e) {
      // 集合可能不存在，继续尝试创建
      console.warn(`[auth-service] initAdmin check ${seed.username}:`, e.message)
    }

    if (exists) {
      console.log(`[auth-service] ${seed.username} 已存在，跳过`)
      results.push({ username: seed.username, status: 'skipped' })
      continue
    }

    // 2. 生成 bcrypt 哈希
    let hash
    try {
      hash = await bcrypt.hash(seed.rawPassword, saltRounds)
    } catch (e) {
      console.error(`[auth-service] bcrypt hash 失败 (${seed.username}):`, e)
      results.push({ username: seed.username, status: 'error', reason: `bcrypt hash 失败: ${e.message}` })
      continue
    }

    // 3. 插入文档
    const doc = {
      _id:         seed._id,
      username:    seed.username,
      password:    hash,          // bcrypt 哈希，非明文
      role:        seed.role,
      shop_id:     null,
      agent_level: null,
      enabled:     true,
      is_pro:      seed.is_pro,
      expired_at:  null,          // 永久有效
      created_at:  Date.now(),
      last_login:  null,
      sessions:    {},
    }

    try {
      await db.collection(COL).add({ data: doc })
      console.log(`[auth-service] 账号已创建: ${seed.username} (${seed.role})`)
      results.push({ username: seed.username, role: seed.role, status: 'created' })
    } catch (e) {
      console.error(`[auth-service] 插入失败 (${seed.username}):`, e)
      results.push({ username: seed.username, status: 'error', reason: e.message })
    }
  }

  // 汇总结果
  const created = results.filter(r => r.status === 'created').map(r => r.username)
  const skipped = results.filter(r => r.status === 'skipped').map(r => r.username)
  const errors  = results.filter(r => r.status === 'error')

  return _ok({
    message: `初始化完成：创建 ${created.length} 个，跳过 ${skipped.length} 个，失败 ${errors.length} 个`,
    created,
    skipped,
    errors,
    details: results,
  })
}

// ─── Admin permission check ───────────────────────────────────────────────────
function _requireAdmin(event) {
  const userInfo = event.userInfo
  if (!userInfo || userInfo.role !== 'admin') {
    return _err(403, '无权限，需要管理员身份')
  }
  return null
}

// ─── listUsers ────────────────────────────────────────────────────────────────
async function actionListUsers(data, event) {
  const authErr = _requireAdmin(event)
  if (authErr) return authErr

  const { username, phone, status, pageSize = 10, currentPage = 1 } = data
  const page = Math.max(1, parseInt(currentPage) || 1)
  const size = Math.min(100, Math.max(1, parseInt(pageSize) || 10))

  let query = {}
  if (username) query.username = db.RegExp({ regexp: username, options: 'i' })
  if (phone)    query.phone    = db.RegExp({ regexp: phone,    options: 'i' })
  if (status !== undefined && status !== null && status !== '') query.status = parseInt(status)

  const col = db.collection(COL)
  const [countRes, listRes] = await Promise.all([
    col.where(query).count(),
    col.where(query)
      .field({ password_hash: false })
      .skip((page - 1) * size)
      .limit(size)
      .get(),
  ])

  return _ok({
    list:        listRes.data,
    total:       countRes.total,
    pageSize:    size,
    currentPage: page,
  })
}

// ─── createUser ───────────────────────────────────────────────────────────────
async function actionCreateUser(data, event) {
  const authErr = _requireAdmin(event)
  if (authErr) return authErr

  const { username, password, nickname, role = 'employee', is_pro, shop_id, phone } = data

  if (!username || !password) return _err(400, 'username 和 password 为必填项')

  const u = username.trim().toLowerCase()

  // Unique check
  const exist = await db.collection(COL).where({ username: u }).limit(1).get()
  if (exist.data && exist.data.length > 0) return _err(409, '用户名已存在')

  const password_hash = bcrypt.hashSync(password, bcrypt.genSaltSync(10))

  const doc = {
    username:      u,
    password_hash,
    nickname:      nickname  || u,
    role,
    is_pro:        is_pro    || false,
    shop_id:       shop_id   || null,
    phone:         phone     || null,
    status:        1,
    created_at:    Date.now(),
  }

  const res = await db.collection(COL).add({ data: doc })
  return _ok({ _id: res._id })
}

// ─── updateUser ───────────────────────────────────────────────────────────────
async function actionUpdateUser(data, event) {
  const authErr = _requireAdmin(event)
  if (authErr) return authErr

  const { _id, nickname, phone, is_pro, shop_id } = data
  if (!_id) return _err(400, '缺少 _id')

  const update = {}
  if (nickname  !== undefined) update.nickname = nickname
  if (phone     !== undefined) update.phone    = phone
  if (is_pro    !== undefined) update.is_pro   = is_pro
  if (shop_id   !== undefined) update.shop_id  = shop_id

  await db.collection(COL).doc(_id).update({ data: update })
  return _ok({ updated: true })
}

// ─── deleteUser ───────────────────────────────────────────────────────────────
async function actionDeleteUser(data, event) {
  const authErr = _requireAdmin(event)
  if (authErr) return authErr

  const { _id } = data
  if (!_id) return _err(400, '缺少 _id')

  await db.collection(COL).doc(_id).update({ data: { status: 0 } })
  return _ok({ deleted: true })
}

// ─── resetPassword ────────────────────────────────────────────────────────────
async function actionResetPassword(data, event) {
  const authErr = _requireAdmin(event)
  if (authErr) return authErr

  const { _id, password } = data
  if (!_id || !password) return _err(400, '缺少 _id 或 password')

  const password_hash = bcrypt.hashSync(password, bcrypt.genSaltSync(10))
  await db.collection(COL).doc(_id).update({ data: { password_hash } })
  return _ok({ reset: true })
}

// ─── updateUserRole ───────────────────────────────────────────────────────────
async function actionUpdateUserRole(data, event) {
  const authErr = _requireAdmin(event)
  if (authErr) return authErr

  const { _id, role } = data
  if (!_id || !role) return _err(400, '缺少 _id 或 role')

  const VALID_ROLES = ['boss', 'employee', 'admin']
  if (!VALID_ROLES.includes(role)) return _err(400, `role 必须是 ${VALID_ROLES.join('/')}`)

  await db.collection(COL).doc(_id).update({ data: { role } })
  return _ok({ updated: true })
}

// ─── toggleUserStatus ─────────────────────────────────────────────────────────
async function actionToggleUserStatus(data, event) {
  const authErr = _requireAdmin(event)
  if (authErr) return authErr

  const { _id } = data
  if (!_id) return _err(400, '缺少 _id')

  const res = await db.collection(COL).doc(_id).get()
  if (!res.data) return _err(404, '用户不存在')

  const newStatus = res.data.status === 1 ? 0 : 1
  await db.collection(COL).doc(_id).update({ data: { status: newStatus } })
  return _ok({ status: newStatus })
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
/**
 * 生成随机 Token（36进制随机串 × 4段，共约 40 字符）
 */
function _generateToken() {
  const r = () => Math.random().toString(36).slice(2)
  return `${r()}${r()}${r()}${Date.now().toString(36)}`
}

function _ok(data)           { return { code: 0, data } }
function _err(code, message) { return { code, message } }
