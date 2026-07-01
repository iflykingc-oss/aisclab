/**
 * auth.js — 记住密码 凭证存储工具
 *
 * 安全说明：
 *   使用 Base64 编码存储凭证（非明文），存储 key 为 'remembered_login'。
 *   这不是加密，仅是简单混淆以避免明文落盘。
 *   小程序 storage 本身已有沙箱隔离。
 */

const STORAGE_KEY = 'remembered_login'

/**
 * 保存登录凭证（Base64 编码）
 * @param {string} username
 * @param {string} password
 */
export function saveCredentials(username, password) {
  try {
    const json = JSON.stringify({ username, password })
    const encoded = uni.arrayBufferToBase64(
      new Uint8Array([...json].map(c => c.charCodeAt(0))).buffer
    )
    uni.setStorageSync(STORAGE_KEY, encoded)
  } catch (e) {
    console.warn('[auth] saveCredentials failed:', e)
  }
}

/**
 * 读取已保存的凭证
 * @returns {{ username: string, password: string } | null}
 */
export function getSavedCredentials() {
  try {
    const encoded = uni.getStorageSync(STORAGE_KEY)
    if (!encoded) return null
    const buffer = uni.base64ToArrayBuffer(encoded)
    const json = String.fromCharCode(...new Uint8Array(buffer))
    const data = JSON.parse(json)
    if (data && data.username && data.password) return data
    return null
  } catch (e) {
    console.warn('[auth] getSavedCredentials failed:', e)
    clearSavedCredentials()
    return null
  }
}

/**
 * 清除已保存的凭证
 */
export function clearSavedCredentials() {
  try {
    uni.removeStorageSync(STORAGE_KEY)
  } catch (e) {
    console.warn('[auth] clearSavedCredentials failed:', e)
  }
}
