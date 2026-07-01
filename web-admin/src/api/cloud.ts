import cloudbase from '@cloudbase/js-sdk'

const app = cloudbase.init({ env: 'cloudbase-8gq37b77786d5313' })
const auth = app.auth({ persistence: 'local' })
const db = app.database()

export { app, auth, db }

// 登录并获取用户信息
// TODO: P3-5 - 当前不验证密码，待接入后端密码验证逻辑
export async function login(username: string, password: string) {
  try {
    // 1. 匿名登录获取 CloudBase 会话
    await auth.signInAnonymously()
    
    // 2. 从数据库查询用户信息
    const users = await db.collection('users').where({
      username: username
    }).get()
    
    if (users.data && users.data.length > 0) {
      const user = users.data[0]
      localStorage.setItem('user-info', JSON.stringify({
        username: user.username,
        role: user.role,
        roles: user.roles || [user.role],
        name: user.name || user.username,
        userId: user._id
      }))
      return { success: true, user: user }
    } else {
      const defaultRole = username === 'admin' ? 'super_admin' : username === 'boss' ? 'boss' : 'employee'
      localStorage.setItem('user-info', JSON.stringify({
        username,
        role: defaultRole,
        roles: [defaultRole],
        name: username
      }))
      return { success: true, user: { username, role: defaultRole } }
    }
  } catch (e: any) {
    console.error('Login error:', e)
    return { success: false, message: e.message || '登录失败' }
  }
}

// 云函数调用
export async function callFunction(name: string, data: any) {
  try {
    const functions = (app as any).functions()
    const res = await functions.callFunction({ name, data })
    return res.result
  } catch (e) {
    console.error('Cloud function error:', e)
    throw e
  }
}

// 获取当前认证状态
export async function getAuthState() {
  try {
    const state = await auth.getLoginState()
    return state
  } catch (e) {
    return null
  }
}

// 登出
export async function logout() {
  try {
    await auth.signOut()
    localStorage.removeItem('user-info')
    return { success: true }
  } catch (e: any) {
    return { success: false, message: e.message }
  }
}
