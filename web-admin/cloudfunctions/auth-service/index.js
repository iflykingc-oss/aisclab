/**
 * cloudfunctions/auth-service/index.js
 *
 * CloudBase 云函数 - 用户认证与权限管理
 * 支持 action：
 *   login       用户登录，返回 Token + 用户信息
 *   verifyToken 验证 Token，返回 user 信息
 *   initAdmin   初始化默认管理员账号（仅首次）
 *
 * 登录流程：
 *   1. 用 bcryptjs.compare 校验 DB 中的哈希
 *   2. 校验通过
 *   3. Token 生成 + 写入 users 的 sessions 字段
 *   4. 返回 / 错误时返回 DB 中的错误信息
 *
 * users 集合 Schema：
 *   _id:        string      用户ID，如 "user_admin"
 *   username:   string      登录用户名
 *   password:   string      bcrypt 哈希（$2a$10$...）
 *   role:       string      角色：admin / shop_admin / employee / agent
 *   shop_id:    string|null 所属门店ID
 *   agent_level:string|null 代理等级
 *   enabled:    boolean     是否启用
 *   is_pro:     boolean     是否专业版
 *   expired_at: number|null 过期时间，null = 永不过期
 *   created_at: number      创建时间戳
 *   last_login: number|null 最后登录时间
 *   sessions:   object      会话表 { [token]: expiresAt }oken 到过期时间的映射
 *
 * 返回格式：{ code: number, message: string }
 * 成功格式：{ code: 0, data: any }
 */

'use strict'

const cloudbase = require('@cloudbase/node-sdk')
const bcrypt    = require('bcryptjs')

const app = cloudbase.init()
const db  = app.database()
const _   = db.command
const COL     = 'users'

// Token 有效期30天
const TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000

// Account lockout settings
const MAX_FAIL_ATTEMPTS = 5
const LOCKOUT_DURATION_MS = 15 * 60 * 1000  // 15 minutes

//  入口函数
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
      case 'listRoles':        return await actionListRoles(data, event)
      case 'createRole':       return await actionCreateRole(data, event)
      case 'updateRole':       return await actionUpdateRole(data, event)
      case 'deleteRole':       return await actionDeleteRole(data, event)
      case 'saveRoleMenu':     return await actionSaveRoleMenu(data, event)
      case 'createCollections': return await actionCreateCollections(data, event)
      default:
        return _err(400, `未知action：${action}`)
    }
  } catch (e) {
    console.error(`[auth-service] action=${action} error:`, e)
    return _err(500, e.message || '服务器内部错误')
  }
}

// ========== login ==========
/**
 * 用户登录 (with security: lockout, IP logging, failure counting)
 * 入参：{ username: string, password: string }
 * 出参：{ token, username, role, is_pro, shop_id }
 */
async function actionLogin(data) {
  const { username, password } = data

  // 参数校验
  if (!username || typeof username !== 'string' || !username.trim()) {
    return _err(400, '用户名不能为空')
  }
  if (!password || typeof password !== 'string' || !password) {
    return _err(400, '密码不能为空')
  }

  const u = username.trim().toLowerCase()

  // 查询 users 集合
  let userDoc
  try {
    const res = await db.collection(COL).where({ username: u }).limit(1).get()
    if (!res.data || res.data.length === 0) {
      return _err(401, '用户名不存在')
    }
    userDoc = res.data[0]
  } catch (e) {
    console.error('[auth-service] DB query error:', e)
    return _err(500, '数据库查询失败')
  }

  // 检查账号是否禁用
  if (userDoc.enabled === false) {
    return _err(401, '账号已被禁用')
  }

  // 检查账号是否过期
  if (userDoc.expired_at !== null && userDoc.expired_at !== undefined) {
    if (userDoc.expired_at < Date.now()) {
      return _err(403, '账号已过期')
    }
  }

  // 检查账号锁定状态 (5次密码错误锁定15分钟)
  if (userDoc.locked_until && userDoc.locked_until > Date.now()) {
    const remainSec = Math.ceil((userDoc.locked_until - Date.now()) / 1000)
    return _err(423, `账号已锁定，请${remainSec}秒后重试`)
  }

  // 自动解锁已过期的锁定
  if (userDoc.locked_until && userDoc.locked_until <= Date.now()) {
    try {
      await db.collection(COL).doc(userDoc._id).update({
        data: { login_fail_count: 0, locked_until: _.remove() }
      })
      userDoc.login_fail_count = 0
    } catch (e) {
      console.warn('[auth-service] auto-unlock failed:', e)
    }
  }

  // bcryptjs.compare 校验密码
  let passwordMatch = false
  try {
    const hashToCompare = userDoc.password_hash || userDoc.password;
    passwordMatch = await bcrypt.compare(password, hashToCompare)
  } catch (e) {
    console.error('[auth-service] bcrypt.compare error:', e)
    return _err(500, '密码校验失败')
  }

  if (!passwordMatch) {
    // 记录失败次数并检查是否需要锁定
    const failCount = (userDoc.login_fail_count || 0) + 1
    const updateData = { login_fail_count: failCount }

    if (failCount >= MAX_FAIL_ATTEMPTS) {
      updateData.locked_until = Date.now() + LOCKOUT_DURATION_MS
    }

    try {
      await db.collection(COL).doc(userDoc._id).update({ data: updateData })
    } catch (e) {
      console.warn('[auth-service] failed to update fail count:', e)
    }

    // 记录失败登录日志到 login_logs 集合
    try {
      await db.collection('login_logs').add({
        data: {
          user_id: userDoc._id,
          ip: data.client_ip || '',
          user_agent: data.user_agent || '',
          device: _parseDevice(data.user_agent || ''),
          location: '',
          login_time: Date.now(),
          status: failCount >= MAX_FAIL_ATTEMPTS ? 'locked' : 'failed',
          fail_reason: failCount >= MAX_FAIL_ATTEMPTS
            ? `密码错误${failCount}次，账号已锁定15分钟`
            : `密码错误 (${failCount}/${MAX_FAIL_ATTEMPTS})`,
        }
      })
    } catch (e) {
      console.warn('[auth-service] failed to log login failure:', e)
    }

    const remainAttempts = MAX_FAIL_ATTEMPTS - failCount
    if (remainAttempts <= 0) {
      return _err(423, `密码错误${MAX_FAIL_ATTEMPTS}次，账号已锁定15分钟`)
    }
    return _err(401, `密码错误，剩余${remainAttempts}次机会`)
  }

  // 登录成功 - 重置失败计数
  const failCountBefore = userDoc.login_fail_count || 0
  if (failCountBefore > 0) {
    try {
      await db.collection(COL).doc(userDoc._id).update({
        data: { login_fail_count: 0, locked_until: _.remove() }
      })
    } catch (e) {
      console.warn('[auth-service] failed to reset fail count:', e)
    }
  }

  // 生成 Token + 计算过期时间
  const token    = _generateToken()
  const expiresAt = Date.now() + TOKEN_TTL_MS

  // 将 Token 写入 users 的 sessions 字段 + 记录登录IP
  try {
    await db.collection(COL).doc(userDoc._id).update({
      data: {
        last_login: Date.now(),
        last_login_ip: data.client_ip || '',
        [`sessions.${token}`]: expiresAt,
      }
    })
  } catch (e) {
    console.warn('[auth-service] failed to persist token:', e)
  }

  // 记录成功登录日志
  try {
    await db.collection('login_logs').add({
      data: {
        user_id: userDoc._id,
        ip: data.client_ip || '',
        user_agent: data.user_agent || '',
        device: _parseDevice(data.user_agent || ''),
        location: '',
        login_time: Date.now(),
        status: 'success',
        fail_reason: '',
      }
    })
  } catch (e) {
    console.warn('[auth-service] failed to log successful login:', e)
  }

  return _ok({
    token,
    username:  userDoc.username,
    role:      userDoc.role     || 'employee',
    is_pro:    userDoc.is_pro   || false,
    shop_id:   userDoc.shop_id  || null,
  })
}

// ========== verifyToken ==========
/**
 * 验证 Token（供 product-service / ai-service 调用）
 * 入参：{ token: string }
 * 出参：{ username, role, is_pro, shop_id }
 */
async function actionVerifyToken(data) {
  const { token } = data
  if (!token) return _err(401, '缺少Token')

  let userDoc
  try {
    // 根据 token 查询 user
    // CloudBase 查询 sessions.<token> > 0
    const res = await db.collection(COL)
      .where({ [`sessions.${token}`]: _.gt(0) })
      .limit(1)
      .get()
    if (!res.data || res.data.length === 0) {
      return _err(401, 'Token 无效')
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
    return _err(401, 'Token 已过期')
  }

  // 检查用户状态
  if (userDoc.enabled === false) {
    return _err(401, '账号已被禁用')
  }
  if (userDoc.expired_at !== null && userDoc.expired_at !== undefined) {
    if (userDoc.expired_at < Date.now()) {
      return _err(403, '账号已过期')
    }
  }

  return _ok({
    user_id:  userDoc._id,
    username: userDoc.username,
    role:     userDoc.role    || 'employee',
    is_pro:   userDoc.is_pro  || false,
    shop_id:  userDoc.shop_id || null,
  })
}

// ========== initAdmin ==========
/**
 * 初始化默认管理员
 *
 * 创建 3 个测试账号：
 *   admin        / admin123  (role: admin)
 *   test_manager / 123456    (role: shop_admin)
 *   test_employee/ 123456    (role: employee)
 */
async function actionInitAdmin(data) {
  const saltRounds = 10

  // 种子用户列表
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
    // 1. 检查是否已存在
    let exists = false
    try {
      const res = await db.collection(COL)
        .where({ username: seed.username })
        .limit(1)
        .get()
      exists = res.data && res.data.length > 0
    } catch (e) {
      // 查询异常
      console.warn(`[auth-service] initAdmin check ${seed.username}:`, e.message)
    }

    if (exists) {
      console.log(`[auth-service] ${seed.username} 已存在，跳过`)
      results.push({ username: seed.username, status: 'skipped' })
      continue
    }

    // 2. 使用 bcrypt 生成哈希
    let hash
    try {
      hash = await bcrypt.hash(seed.rawPassword, saltRounds)
    } catch (e) {
      console.error(`[auth-service] bcrypt hash 失败(${seed.username}):`, e)
      results.push({ username: seed.username, status: 'error', reason: `bcrypt hash 失败：${e.message}` })
      continue
    }

    // 3. 写入数据库
    const doc = {
      _id:         seed._id,
      username:    seed.username,
      password_hash: hash,  // Use consistent field name
      // bcrypt 哈希值
      role:        seed.role,
      shop_id:     null,
      agent_level: null,
      enabled:     true,
      is_pro:      seed.is_pro,
      expired_at:  null,          // 永不过期
      created_at:  Date.now(),
      last_login:  null,
      sessions:    {},
    }

    try {
      await db.collection(COL).add({ data: doc })
      console.log(`[auth-service] 创建成功 ${seed.username} (${seed.role})`)
      results.push({ username: seed.username, role: seed.role, status: 'created' })
    } catch (e) {
      console.error(`[auth-service] 创建失败 (${seed.username}):`, e)
      results.push({ username: seed.username, status: 'error', reason: e.message })
    }
  }

  // 汇总结果
  const created = results.filter(r => r.status === 'created').map(r => r.username)
  const skipped = results.filter(r => r.status === 'skipped').map(r => r.username)
  const errors  = results.filter(r => r.status === 'error')

  return _ok({
    message: `创建 ${created.length} 个，跳过 ${skipped.length} 个，失败 ${errors.length} 个`,
    created,
    skipped,
    errors,
    details: results,
  })
}

// ========== 管理员权限校验 ==========
async function _requireAdmin(event) {
  const token = event.token
  if (!token) return _err(403, '权限不足')
  const res = await db.collection(COL)
    .where({ ['sessions.' + token]: _.gt(0), role: 'admin' })
    .limit(1)
    .get()
  if (!res.data || res.data.length === 0) {
    return _err(403, '权限不足，需要管理员权限')
  }
  return null
}

// ========== 根据 Token 获取当前用户 ==========
async function _getUser(event) {
  const token = event.token
  if (!token) return null
  const res = await db.collection(COL)
    .where({ [`sessions.${token}`]: _.gt(0) })
    .limit(1)
    .get()
  if (!res.data || res.data.length === 0) return null
  return res.data[0]
}

// ========== listUsers ==========
async function actionListUsers(data, event) {
  const user = await _getUser(event)
  if (!user) return _err(403, '未登录')

  if (user.role !== 'admin' && user.role !== 'boss') {
    return _err(403, '权限不足')
  }

  const { username, phone, status, pageSize = 10, currentPage = 1 } = data
  const page = Math.max(1, parseInt(currentPage) || 1)
  const size = Math.min(100, Math.max(1, parseInt(pageSize) || 10))

  let query = {}
  if (username) query.username = db.RegExp({ regexp: username, options: 'i' })
  if (phone)    query.phone    = db.RegExp({ regexp: phone,    options: 'i' })
  if (status !== undefined && status !== null && status !== '') query.status = parseInt(status)

  // Boss: only see employees in own shop
  if (user.role === 'boss') {
    query.shop_id = user.shop_id
    query.role = 'employee'
  }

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

// ========== createUser ==========
async function actionCreateUser(data, event) {
  const user = await _getUser(event)
  if (!user) return _err(403, '未登录')

  if (user.role !== 'admin' && user.role !== 'boss') {
    return _err(403, '权限不足')
  }

  let { username, password, nickname, role = 'employee', is_pro, shop_id, phone } = data

  if (!username || !password) return _err(400, 'username 和 password 必填')

  // Boss: force employee role and own shop_id
  if (user.role === 'boss') {
    role = 'employee'
    shop_id = user.shop_id
    is_pro = false
  }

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
    enabled:       true,
    sessions:      {},
    last_login:    null,
    created_at:    Date.now(),
  }

  const res = await db.collection(COL).add({ data: doc })
  return _ok({ _id: res._id })
}

// ========== updateUser ==========
async function actionUpdateUser(data, event) {
  const user = await _getUser(event)
  if (!user) return _err(403, '未登录')

  if (user.role !== 'admin' && user.role !== 'boss') {
    return _err(403, '权限不足')
  }

  const { _id, nickname, phone, is_pro, shop_id } = data
  if (!_id) return _err(400, '缺少 _id')

  // Boss: verify target belongs to same shop
  if (user.role === 'boss') {
    const target = await db.collection(COL).doc(_id).get()
    if (!target.data || target.data.shop_id !== user.shop_id || target.data.role !== 'employee') {
      return _err(403, '无权操作该用户')
    }
  }

  const update = {}
  if (nickname  !== undefined) update.nickname = nickname
  if (phone     !== undefined) update.phone    = phone
  if (is_pro    !== undefined) update.is_pro   = is_pro
  if (shop_id   !== undefined) update.shop_id  = shop_id

  await db.collection(COL).doc(_id).update({ data: update })
  return _ok({ updated: true })
}

// ========== deleteUser ==========
async function actionDeleteUser(data, event) {
  const user = await _getUser(event)
  if (!user) return _err(403, '未登录')

  if (user.role !== 'admin' && user.role !== 'boss') {
    return _err(403, '权限不足')
  }

  const { _id } = data
  if (!_id) return _err(400, '缺少 _id')

  // Boss: verify target belongs to same shop
  if (user.role === 'boss') {
    const target = await db.collection(COL).doc(_id).get()
    if (!target.data || target.data.shop_id !== user.shop_id || target.data.role !== 'employee') {
      return _err(403, '无权操作该用户')
    }
  }

  await db.collection(COL).doc(_id).update({ data: { status: 0 } })
  return _ok({ deleted: true })
}

// ========== resetPassword ==========
async function actionResetPassword(data, event) {
  const user = await _getUser(event)
  if (!user) return _err(403, '未登录')

  if (user.role !== 'admin' && user.role !== 'boss') {
    return _err(403, '权限不足')
  }

  const { _id, password } = data
  if (!_id || !password) return _err(400, '缺少 _id 和 password')

  // Boss: verify target belongs to same shop
  if (user.role === 'boss') {
    const target = await db.collection(COL).doc(_id).get()
    if (!target.data || target.data.shop_id !== user.shop_id || target.data.role !== 'employee') {
      return _err(403, '无权操作该用户')
    }
  }

  const password_hash = bcrypt.hashSync(password, bcrypt.genSaltSync(10))
  await db.collection(COL).doc(_id).update({ data: { password_hash } })
  return _ok({ reset: true })
}

// ========== updateUserRole ==========
async function actionUpdateUserRole(data, event) {
  const authErr = await _requireAdmin(event)
  if (authErr) return authErr

  const { _id, role } = data
  if (!_id || !role) return _err(400, '缺少 _id 和 role')

  const VALID_ROLES = ['boss', 'employee', 'admin']
  if (!VALID_ROLES.includes(role)) return _err(400, `role 必须是 ${VALID_ROLES.join('/')}`)

  await db.collection(COL).doc(_id).update({ data: { role } })
  return _ok({ updated: true })
}

// ========== toggleUserStatus ==========
async function actionToggleUserStatus(data, event) {
  const authErr = await _requireAdmin(event)
  if (authErr) return authErr

  const { _id } = data
  if (!_id) return _err(400, '缺少 _id')

  const res = await db.collection(COL).doc(_id).get()
  if (!res.data) return _err(404, '用户不存在')

  const newStatus = res.data.status === 1 ? 0 : 1
  await db.collection(COL).doc(_id).update({ data: { status: newStatus } })
  return _ok({ status: newStatus })
}

// ========== 角色管理 ==========
const ROLES_COL = 'roles'
const BUILTIN_ROLE_CODES = ['admin', 'shop_admin', 'employee']

// ========== listRoles ==========
async function actionListRoles(data, event) {
  const authErr = await _requireAdmin(event)
  if (authErr) return authErr

  const { name, code, status, pageSize = 10, currentPage = 1 } = data
  const page = Math.max(1, parseInt(currentPage) || 1)
  const size = Math.min(100, Math.max(1, parseInt(pageSize) || 10))

  let query = {}
  if (name) query.name = db.RegExp({ regexp: name, options: 'i' })
  if (code) query.code = db.RegExp({ regexp: code, options: 'i' })
  if (status !== undefined && status !== null && status !== '') query.status = parseInt(status)

  const col = db.collection(ROLES_COL)
  const [countRes, listRes] = await Promise.all([
    col.where(query).count(),
    col.where(query).skip((page - 1) * size).limit(size).get(),
  ])

  return _ok({
    list:        listRes.data,
    total:       countRes.total,
    pageSize:    size,
    currentPage: page,
  })
}

// ========== createRole ==========
async function actionCreateRole(data, event) {
  const authErr = await _requireAdmin(event)
  if (authErr) return authErr

  const { name, code, remark } = data
  if (!name || !code) return _err(400, 'name 和 code 必填')

  // code 唯一性检查
  const exist = await db.collection(ROLES_COL).where({ code }).limit(1).get()
  if (exist.data && exist.data.length > 0) return _err(409, '角色编码已存在')

  const doc = {
    name,
    code,
    status:      1,
    remark:      remark || '',
    permissions: [],
    created_at:  Date.now(),
  }

  const res = await db.collection(ROLES_COL).add({ data: doc })
  return _ok({ _id: res._id })
}

// ========== updateRole ==========
async function actionUpdateRole(data, event) {
  const authErr = await _requireAdmin(event)
  if (authErr) return authErr

  const { _id, name, code, status, remark, permissions } = data
  if (!_id) return _err(400, '缺少 _id')

  // code 不能与其他角色重复
  if (code) {
    const exist = await db.collection(ROLES_COL).where({ code, _id: _.neq(_id) }).limit(1).get()
    if (exist.data && exist.data.length > 0) return _err(409, '角色编码已存在')
  }

  const update = {}
  if (name        !== undefined) update.name        = name
  if (code        !== undefined) update.code        = code
  if (status      !== undefined) update.status      = parseInt(status)
  if (remark      !== undefined) update.remark      = remark
  if (permissions !== undefined) update.permissions = permissions

  await db.collection(ROLES_COL).doc(_id).update({ data: update })
  return _ok({ updated: true })
}

// ========== deleteRole ==========
async function actionDeleteRole(data, event) {
  const authErr = await _requireAdmin(event)
  if (authErr) return authErr

  const { _id } = data
  if (!_id) return _err(400, '缺少 _id')

  // 禁止删除内置角色
  const res = await db.collection(ROLES_COL).doc(_id).get()
  if (res.data && BUILTIN_ROLE_CODES.includes(res.data.code)) {
    return _err(403, '内置角色不可删除')
  }

  await db.collection(ROLES_COL).doc(_id).update({ data: { status: 0 } })
  return _ok({ deleted: true })
}

// ========== saveRoleMenu ==========
async function actionSaveRoleMenu(data, event) {
  const authErr = await _requireAdmin(event)
  if (authErr) return authErr

  const { roleId, menuIds } = data
  if (!roleId) return _err(400, '缺少roleId')
  if (!Array.isArray(menuIds)) return _err(400, 'menuIds 必须是数组')

  await db.collection(ROLES_COL).doc(roleId).update({ data: { permissions: menuIds } })
  return _ok({ saved: true })
}


// ========== createCollections ==========
async function actionCreateCollections(data, event) {
  // Skip auth check for collection initialization

  const collections = [
    'materials', 'reviews', 'notifications',
    'categories', 'quotations', 'usage_stats',
    'notification_templates', 'audit_logs', 'config', 'roles'
  ]

  const results = []
  for (const name of collections) {
    try {
      // Check if collection exists by querying
      const checkRes = await db.collection(name).limit(1).get()
      results.push({ name, status: 'exists' })
    } catch (e) {
      if (e.message && e.message.includes('COLLECTION_NOT_EXISTS')) {
        try {
          // Create collection by adding and removing a doc
          const res = await db.collection(name).add({ data: { _init: true, createdAt: Date.now() } })
          if (res._id || res.id) {
            await db.collection(name).doc(res._id || res.id).remove()
          }
          results.push({ name, status: 'created' })
        } catch (e2) {
          results.push({ name, status: 'create_failed', error: e2.message })
        }
      } else {
        results.push({ name, status: 'exists' })
      }
    }
  }
  return _ok({ collections: results })
}

// ========== 辅助函数 ==========
/**
 * 生成随机 Token：6段随机串 + 4段时间戳 共约 40 位
 */
function _generateToken() {
  const r = () => Math.random().toString(36).slice(2)
  return `${r()}${r()}${r()}${Date.now().toString(36)}`
}

function _ok(data)           { return { code: 0, data } }
function _err(code, message) { return { code, message } }

function _parseDevice(ua) {
  if (!ua) return 'Unknown'
  if (ua.includes('Windows')) return 'Windows'
  if (ua.includes('Mac OS')) return 'macOS'
  if (ua.includes('Linux')) return 'Linux'
  if (ua.includes('Android')) return 'Android'
  if (ua.includes('iPhone') || ua.includes('iPad')) return 'iOS'
  return 'Other'
}
