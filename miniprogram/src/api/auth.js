/**
 * api/auth.js — 鉴权 API 层
 *
 * 封装 utils/cloud.js 和 utils/auth.js 中的登录与凭证管理函数，
 * 提供统一的鉴权接口供页面层调用。
 */

import { login as cloudLogin } from '@/utils/cloud.js'
import {
  saveCredentials as _saveCredentials,
  getSavedCredentials as _getSavedCredentials,
  clearSavedCredentials as _clearSavedCredentials,
} from '@/utils/auth.js'

/**
 * 用户登录
 * @param {string} username - 用户名
 * @param {string} password - 明文密码（云端 bcrypt 比对）
 * @returns {Promise<{ token: string, username: string, role: string, is_pro: boolean, shop_id: string }>}
 */
export async function login(username, password) {
  return cloudLogin(username, password)
}

/**
 * 校验当前 Token 是否有效
 * @returns {{ valid: boolean, token: string }}
 */
export function verifyToken() {
  const token = uni.getStorageSync('auth_token') || ''
  return { valid: !!token, token }
}

/**
 * 保存登录凭证（Base64 编码存储）
 * @param {string} username - 用户名
 * @param {string} password - 密码
 */
export function saveCredentials(username, password) {
  return _saveCredentials(username, password)
}

/**
 * 获取已保存的登录凭证
 * @returns {{ username: string, password: string } | null}
 */
export function getSavedCredentials() {
  return _getSavedCredentials()
}

/**
 * 清除已保存的登录凭证
 */
export function clearSavedCredentials() {
  return _clearSavedCredentials()
}

export default {
  login,
  verifyToken,
  saveCredentials,
  getSavedCredentials,
  clearSavedCredentials,
}
