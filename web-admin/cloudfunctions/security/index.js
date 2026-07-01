'use strict'

const cloudbase = require('@cloudbase/node-sdk')
const bcrypt = require('bcryptjs')

const app = cloudbase.init()
const db = app.database()
const _ = db.command

const USERS_COL = 'users'
const LOGIN_LOGS_COL = 'login_logs'
const SECURITY_COL = 'account_security'

// Account lockout: 5 failed attempts = 15 min lockout
const MAX_FAIL_ATTEMPTS = 5
const LOCKOUT_DURATION_MS = 15 * 60 * 1000

// Password strength requirements
const PASSWORD_MIN_LENGTH = 8
const PASSWORD_REGEX = {
  uppercase: /[A-Z]/,
  lowercase: /[a-z]/,
  digit: /[0-9]/,
  special: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/,
}

exports.main = async (event, context) => {
  const { action, data = {} } = event

  try {
    switch (action) {
      case 'changePassword':     return await changePassword(data, event)
      case 'checkPasswordStrength': return await checkPasswordStrength(data)
      case 'sendVerifyCode':     return await sendVerifyCode(data, event)
      case 'bindPhone':          return await bindPhone(data, event)
      case 'getSecuritySettings': return await getSecuritySettings(data, event)
      case 'getLoginLogs':       return await getLoginLogs(data, event)
      case 'recordLogin':        return await recordLogin(data)
      case 'checkAbnormalLogin': return await checkAbnormalLogin(data)
      case 'checkAccountLock':   return await checkAccountLock(data)
      case 'unlockAccount':      return await unlockAccount(data, event)
      default:
        return _err(400, `未知action: ${action}`)
    }
  } catch (e) {
    console.error(`[security] action=${action} error:`, e)
    return _err(500, e.message || '服务器内部错误')
  }
}

// ========== Change Password ==========
async function changePassword(data, event) {
  const user = await _getUser(event)
  if (!user) return _err(401, '未登录')

  const { old_password, new_password } = data
  if (!old_password || !new_password) return _err(400, '旧密码和新密码不能为空')

  // Verify old password
  const hash = user.password_hash || user.password
  const match = await bcrypt.compare(old_password, hash)
  if (!match) return _err(401, '旧密码错误')

  // Validate new password strength
  const strength = _validatePasswordStrength(new_password)
  if (!strength.valid) return _err(400, strength.message)

  // Hash new password
  const newHash = await bcrypt.hash(new_password, 10)
  await db.collection(USERS_COL).doc(user._id).update({
    data: { password_hash: newHash }
  })

  // Invalidate all existing sessions for security
  await db.collection(USERS_COL).doc(user._id).update({
    data: { sessions: {} }
  })

  return _ok({ message: '密码修改成功，请重新登录' })
}

// ========== Check Password Strength ==========
async function checkPasswordStrength(data) {
  const { password } = data
  if (!password) return _err(400, '密码不能为空')

  const result = _validatePasswordStrength(password)
  return _ok(result)
}

function _validatePasswordStrength(password) {
  const checks = {
    length: password.length >= PASSWORD_MIN_LENGTH,
    uppercase: PASSWORD_REGEX.uppercase.test(password),
    lowercase: PASSWORD_REGEX.lowercase.test(password),
    digit: PASSWORD_REGEX.digit.test(password),
    special: PASSWORD_REGEX.special.test(password),
  }

  const passed = Object.values(checks).filter(Boolean).length
  let message = ''
  let valid = false

  if (!checks.length) {
    message = `密码长度不能少于${PASSWORD_MIN_LENGTH}位`
  } else if (!checks.uppercase) {
    message = '密码必须包含大写字母'
  } else if (!checks.lowercase) {
    message = '密码必须包含小写字母'
  } else if (!checks.digit) {
    message = '密码必须包含数字'
  } else if (!checks.special) {
    message = '密码必须包含特殊字符'
  } else {
    valid = true
    message = '密码强度合格'
  }

  return { valid, score: passed, message, checks }
}

// ========== Send Verification Code ==========
async function sendVerifyCode(data, event) {
  const user = await _getUser(event)
  if (!user) return _err(401, '未登录')

  const { phone } = data
  if (!phone || !/^1[3-9]\d{9}$/.test(phone)) {
    return _err(400, '手机号格式不正确')
  }

  // Generate 6-digit code
  const code = String(Math.floor(100000 + Math.random() * 900000))
  const codeExpires = Date.now() + 5 * 60 * 1000 // 5 min

  // Store code in security collection
  const existing = await db.collection(SECURITY_COL)
    .where({ user_id: user._id })
    .limit(1)
    .get()

  if (existing.data && existing.data.length > 0) {
    await db.collection(SECURITY_COL).doc(existing.data[0]._id).update({
      data: {
        verify_phone: phone,
        verify_code: code,
        verify_code_expires: codeExpires,
      }
    })
  } else {
    await db.collection(SECURITY_COL).add({
      data: {
        user_id: user._id,
        verify_phone: phone,
        verify_code: code,
        verify_code_expires: codeExpires,
        bound_phone: null,
        phone_verified: false,
      }
    })
  }

  // In production, send SMS via SMS service
  // For now, log the code for testing
  console.log(`[security] Verification code for ${phone}: ${code}`)

  return _ok({ message: '验证码已发送', hint: `测试验证码: ${code}` })
}

// ========== Bind Phone ==========
async function bindPhone(data, event) {
  const user = await _getUser(event)
  if (!user) return _err(401, '未登录')

  const { phone, code } = data
  if (!phone || !code) return _err(400, '手机号和验证码不能为空')

  const secDoc = await db.collection(SECURITY_COL)
    .where({ user_id: user._id })
    .limit(1)
    .get()

  if (!secDoc.data || secDoc.data.length === 0) {
    return _err(400, '请先发送验证码')
  }

  const sec = secDoc.data[0]
  if (sec.verify_phone !== phone) {
    return _err(400, '手机号与发送验证码时不同')
  }
  if (sec.verify_code !== code) {
    return _err(400, '验证码错误')
  }
  if (sec.verify_code_expires < Date.now()) {
    return _err(400, '验证码已过期，请重新发送')
  }

  // Update security record
  await db.collection(SECURITY_COL).doc(sec._id).update({
    data: {
      bound_phone: phone,
      phone_verified: true,
      verify_code: '',
      verify_code_expires: 0,
    }
  })

  // Update user record
  await db.collection(USERS_COL).doc(user._id).update({
    data: { phone }
  })

  return _ok({ message: '手机号绑定成功' })
}

// ========== Get Security Settings ==========
async function getSecuritySettings(data, event) {
  const user = await _getUser(event)
  if (!user) return _err(401, '未登录')

  const secDoc = await db.collection(SECURITY_COL)
    .where({ user_id: user._id })
    .limit(1)
    .get()

  const sec = secDoc.data && secDoc.data.length > 0 ? secDoc.data[0] : null

  // Get recent login logs
  const logsRes = await db.collection(LOGIN_LOGS_COL)
    .where({ user_id: user._id })
    .orderBy('login_time', 'desc')
    .limit(10)
    .get()

  return _ok({
    phone_bound: sec ? sec.phone_verified : false,
    phone: sec && sec.bound_phone ? _maskPhone(sec.bound_phone) : '',
    last_login_ip: user.last_login_ip || '',
    last_login_time: user.last_login || null,
    login_logs: logsRes.data || [],
    account_locked: user.locked_until ? user.locked_until > Date.now() : false,
    locked_until: user.locked_until || null,
  })
}

// ========== Get Login Logs ==========
async function getLoginLogs(data, event) {
  const user = await _getUser(event)
  if (!user) return _err(401, '未登录')

  const { pageSize = 20, currentPage = 1 } = data
  const page = Math.max(1, parseInt(currentPage) || 1)
  const size = Math.min(100, Math.max(1, parseInt(pageSize) || 20))

  const [countRes, listRes] = await Promise.all([
    db.collection(LOGIN_LOGS_COL).where({ user_id: user._id }).count(),
    db.collection(LOGIN_LOGS_COL)
      .where({ user_id: user._id })
      .orderBy('login_time', 'desc')
      .skip((page - 1) * size)
      .limit(size)
      .get(),
  ])

  return _ok({
    list: listRes.data,
    total: countRes.total,
    pageSize: size,
    currentPage: page,
  })
}

// ========== Record Login ==========
async function recordLogin(data) {
  const { user_id, ip, user_agent, status, fail_reason } = data
  if (!user_id) return _err(400, '缺少user_id')

  const device = _parseDevice(user_agent || '')
  const location = '' // Can integrate IP geolocation service

  await db.collection(LOGIN_LOGS_COL).add({
    data: {
      user_id,
      ip: ip || '',
      user_agent: user_agent || '',
      device,
      location,
      login_time: Date.now(),
      status: status || 'success',
      fail_reason: fail_reason || '',
    }
  })

  // Update user's last login info on success
  if (status === 'success') {
    await db.collection(USERS_COL).doc(user_id).update({
      data: {
        last_login: Date.now(),
        last_login_ip: ip || '',
      }
    })
  }

  return _ok({ recorded: true })
}

// ========== Check Abnormal Login ==========
async function checkAbnormalLogin(data) {
  const { user_id, ip, user_agent } = data
  if (!user_id) return _err(400, '缺少user_id')

  // Get last successful login
  const lastLogins = await db.collection(LOGIN_LOGS_COL)
    .where({ user_id, status: 'success' })
    .orderBy('login_time', 'desc')
    .limit(1)
    .get()

  const result = {
    is_abnormal: false,
    reason: '',
    new_device: false,
    new_location: false,
    ip_changed: false,
  }

  if (!lastLogins.data || lastLogins.data.length === 0) {
    return _ok(result)
  }

  const lastLogin = lastLogins.data[0]

  // Check IP change
  if (lastLogin.ip && ip && lastLogin.ip !== ip) {
    result.ip_changed = true
    result.is_abnormal = true
    result.reason = '登录IP发生变化'
  }

  // Check device change
  const currentDevice = _parseDevice(user_agent || '')
  if (lastLogin.device && currentDevice && lastLogin.device !== currentDevice) {
    result.new_device = true
    result.is_abnormal = true
    result.reason = result.reason ? result.reason + '，设备变更' : '检测到新设备登录'
  }

  return _ok(result)
}

// ========== Check Account Lock ==========
async function checkAccountLock(data) {
  const { username } = data
  if (!username) return _err(400, '缺少用户名')

  const userRes = await db.collection(USERS_COL)
    .where({ username: username.trim().toLowerCase() })
    .limit(1)
    .get()

  if (!userRes.data || userRes.data.length === 0) {
    return _ok({ locked: false, fail_count: 0 })
  }

  const user = userRes.data[0]
  const locked = user.locked_until && user.locked_until > Date.now()
  const failCount = user.login_fail_count || 0

  // Auto-unlock if lockout expired
  if (user.locked_until && user.locked_until <= Date.now()) {
    await db.collection(USERS_COL).doc(user._id).update({
      data: {
        login_fail_count: 0,
        locked_until: _.remove(),
      }
    })
    return _ok({ locked: false, fail_count: 0 })
  }

  return _ok({
    locked,
    fail_count: failCount,
    locked_until: user.locked_until || null,
    remaining_seconds: locked ? Math.ceil((user.locked_until - Date.now()) / 1000) : 0,
  })
}

// ========== Unlock Account ==========
async function unlockAccount(data, event) {
  const user = await _getUser(event)
  if (!user) return _err(401, '未登录')

  // Only admin can unlock
  if (user.role !== 'admin') return _err(403, '需要管理员权限')

  const { target_user_id } = data
  if (!target_user_id) return _err(400, '缺少目标用户ID')

  await db.collection(USERS_COL).doc(target_user_id).update({
    data: {
      login_fail_count: 0,
      locked_until: _.remove(),
    }
  })

  return _ok({ message: '账号已解锁' })
}

// ========== Helper Functions ==========

async function _getUser(event) {
  const token = event.token
  if (!token) return null
  const res = await db.collection(USERS_COL)
    .where({ [`sessions.${token}`]: _.gt(0) })
    .limit(1)
    .get()
  if (!res.data || res.data.length === 0) return null
  return res.data[0]
}

function _maskPhone(phone) {
  if (!phone || phone.length < 7) return phone
  return phone.substring(0, 3) + '****' + phone.substring(7)
}

function _parseDevice(ua) {
  if (!ua) return 'Unknown'
  if (ua.includes('Windows')) return 'Windows'
  if (ua.includes('Mac OS')) return 'macOS'
  if (ua.includes('Linux')) return 'Linux'
  if (ua.includes('Android')) return 'Android'
  if (ua.includes('iPhone') || ua.includes('iPad')) return 'iOS'
  return 'Other'
}

function _ok(data) { return { code: 0, data } }
function _err(code, message) { return { code, message } }
