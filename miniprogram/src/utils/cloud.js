/**
 * cloud.js — 数据层（CloudBase + 云函数路由 + localStorage 离线降级）
 *
 * 数据写入/读取路径（P5-4 起）：
 *   前端 → uni.cloud.callFunction('product-service') → CloudBase DB
 *
 * AI 能力路径：
 *   前端 → uni.cloud.callFunction('ai-service') → DashScope API
 *
 * 鉴权路径（架构变更）：
 *   前端 → callAuthService('login', { username, password }) → Token
 *   所有云函数调用自动携带 { token: getStorageSync('auth_token') }
 *
 * 离线降级：
 *   云函数不可用时，自动回退到 localStorage（materials_cache / material_list）。
 */

import { clearSavedCredentials } from '@/utils/auth.js'

// ─── Auth helpers ─────────────────────────────────────────────────────────────
/**
 * 登录：账号密码 → Token
 * 只传明文密码给云函数，本地绝不做哈希、绝不存密码。
 * @param {string} username
 * @param {string} password  明文密码（云端 bcrypt 比对）
 * @returns {Promise<{ token, username, role, is_pro, shop_id }>}
 */
export async function login(username, password) {
  // #ifdef MP-WEIXIN
  try {
    const res = await uni.cloud.callFunction({
      name: 'auth-service',
      data: {
        shop_id: _getShopId(), action: 'login', data: { username, password } },
    })
    const result = res.result || {}
    if (result.code !== 0) {
      const err = new Error(result.message || '登录失败')
      err.code = result.code
      throw err
    }
    return result.data
  } catch (e) {
    // 保留 code 属性方便上层判断
    if (!e.code) e.code = 500
    throw e
  }
  // #endif
  // #ifndef MP-WEIXIN
  throw new Error('登录仅支持微信小程序环境')
  // #endif
}

/**
 * 获取当前 Token（供所有云函数调用使用）
 */
function _getToken() {
  return uni.getStorageSync('auth_token') || ''
}

/**
 * 获取当前店铺 ID（租户隔离）
 */
function _getShopId() {
  const userInfo = uni.getStorageSync('user_info') || {}
  return userInfo.shop_id || ''
}

/**
 * Token 失效处理：清除本地凭证并跳转登录页
 */
function _handleTokenExpired() {
  uni.removeStorageSync('auth_token')
  uni.removeStorageSync('user_info')
  uni.removeStorageSync('is_pro_member')
  clearSavedCredentials()
  // 通知 App.vue 的 cf_error 处理器（也会跳转）
  uni.$emit('cf_error', { action: 'token_expired', code: 401, message: '登录已过期' })
}

// ─── CloudBase SDK initialisation (only used for legacy direct-DB fallback) ──
let _db
const COLLECTION = 'materials'

function getDB() {
  if (!_db) {
    const envId = uni.getStorageSync('cloudbase_env_id') || ''
    // #ifdef MP-WEIXIN
    _db = uni.cloud.database({ env: envId })
    // #endif
  }
  return _db
}

// ─── Collection-not-exists error detector ────────────────────────────────────
/**
 * Returns true when a CloudBase DB error indicates the collection doesn't exist yet.
 * This is a recoverable state — we simply fall back to cached / local data.
 */
function _isCloudCollectionMissing(e) {
  if (!e) return false
  const msg  = (e.message || '').toLowerCase()
  const code = e.errCode || e.code || 0
  return (
    msg.includes('collection not exist') ||
    msg.includes('collection does not exist') ||
    msg.includes('不存在') ||
    code === -502003
  )
}

// ─── Cloud function mode check ────────────────────────────────────────────────
/**
 * 返回用户在 Settings 页配置的"云函数模式"开关状态。
 * 默认为 true（开启），可在设置页关闭以强制走直连 DB。
 */
function isCFModeEnabled() {
  const val = uni.getStorageSync('app:cf_mode_enabled')
  // Default to true if never set
  return val !== false && val !== 'false'
}

// ─── Cloud function caller ────────────────────────────────────────────────────
/**
 * 调用 product-service 云函数
 * 自动注入 auth_token，云函数端校验 Token 有效性。
 * @returns {Promise<any>}  云函数 data 字段（已 unwrap）
 */
export async function callProductService(action, data = {}) {
  // Respect CF mode toggle
  if (!isCFModeEnabled()) return null

  // 无 Token 时拦截请求，跳转登录页
  const token = _getToken()
  if (!token) {
    console.warn('[cloud] callProductService: no token, redirecting to login')
    uni.navigateTo({ url: '/pages/login/index' })
    throw new Error('请先登录')
  }

  // #ifdef MP-WEIXIN
  try {
    const res = await uni.cloud.callFunction({
      name: 'product-service',
      // token 注入：所有请求携带登录凭证
      data: { shop_id: _getShopId(), action, data, token },
    })
    const result = res.result || {}
    if (result.code === 401) {
      // Token 失效：清除凭证并跳转登录
      _handleTokenExpired()
      throw new Error('登录已过期，请重新登录')
    }
    if (result.code !== 0) {
      throw new Error(result.message || `product-service/${action} failed`)
    }
    return result.data
  } catch (e) {
    // If cloud function not deployed yet, fall back to direct DB
    if (e.errCode === -1 || (e.message && e.message.includes('not found'))) {
      console.warn('[cloud] product-service not deployed, falling back to direct DB')
      return null  // caller handles null → direct DB path
    }
    throw e
  }
  // #endif
  // #ifndef MP-WEIXIN
  return null  // non-WeChat platform → direct DB
  // #endif
}

/**
 * 调用 ai-service 云函数
 * 自动注入 auth_token。
 */
export async function callAIService(action, data = {}) {
  // 无 Token 时拦截请求，跳转登录页
  const token = _getToken()
  if (!token) {
    console.warn('[cloud] callAIService: no token, redirecting to login')
    uni.navigateTo({ url: '/pages/login/index' })
    throw new Error('请先登录')
  }

  // #ifdef MP-WEIXIN
  try {
    const res = await uni.cloud.callFunction({
      name: 'ai-service',
      data: {
        shop_id: _getShopId(), action, data, token },
    })
    const result = res.result || {}
    if (result.code === 401) {
      _handleTokenExpired()
      throw new Error('登录已过期，请重新登录')
    }
    if (result.code !== 0) {
      throw new Error(result.message || `ai-service/${action} failed (code ${result.code})`)
    }
    return result.data
  } catch (e) {
    console.error('[cloud] callAIService error:', e)
    throw e
  }
  // #endif
  // #ifndef MP-WEIXIN
  throw new Error('AI 服务仅支持微信小程序环境')
  // #endif
}

// ─── addMaterial ─────────────────────────────────────────────────────────────
export async function addMaterial(data) {
  const payload = {
    ...data,
    relations: data.relations || { pairing: [], substitutes: [], recipes: [] },
    status:    data.status || 'pending',
  }

  // Try cloud function first
  try {
    const cfResult = await callProductService('createProduct', payload)
    if (cfResult) {
      _updateCache('add', cfResult)
      return { id: cfResult._id }
    }
  } catch (cfErr) {
    console.warn('[cloud] addMaterial via CF failed, trying direct DB:', cfErr)
  }

  // Fallback: direct DB
  try {
    const database = getDB()
    const fullPayload = { ...payload, createdAt: Date.now() }
    const res = await database.collection(COLLECTION).add(fullPayload)
    _updateCache('add', { _id: res.id, ...fullPayload })
    return res
  } catch (e) {
    if (_isCloudCollectionMissing(e)) {
      console.warn('[cloud] addMaterial: collection "materials" not created yet, saving locally')
    } else {
      console.error('[cloud] addMaterial 失败:', e)
    }
    // Offline / collection-missing fallback: store locally
    const list = uni.getStorageSync('material_list') || []
    const item = { id: 'local_' + Date.now(), ...data, createdAt: Date.now() }
    list.push(item)
    uni.setStorageSync('material_list', list)
    return { id: item.id }
  }
}

/**
 * 批量添加素材
 */
export async function addMaterialBatch(dataArray, onProgress) {
  if (!Array.isArray(dataArray)) {
    await addMaterial(dataArray)
    if (onProgress) onProgress(1, 1)
    return { success: 1, fail: 0 }
  }
  let success = 0, fail = 0
  for (let i = 0; i < dataArray.length; i++) {
    try {
      await addMaterial(dataArray[i])
      success++
    } catch (e) {
      console.error('[cloud] addMaterialBatch item failed:', e)
      fail++
    }
    if (onProgress) onProgress(i + 1, dataArray.length)
  }
  return { success, fail }
}

// ─── getMaterials ─────────────────────────────────────────────────────────────
export async function getMaterials(filter = {}) {
  // Try cloud function first
  try {
    const cfResult = await callProductService('listProducts', {
      page:      1,
      pageSize:  200,
      status:    filter.status,
      keyword:   filter.keyword,
      sortBy:    'createdAt',
      sortOrder: 'desc',
    })
    if (cfResult) {
      const list = cfResult.list || []
      try { uni.setStorageSync('materials_cache', list) } catch (_) {}
      return list
    }
  } catch (cfErr) {
    console.warn('[cloud] getMaterials via CF failed, trying direct DB:', cfErr)
  }

  // Fallback: direct DB
  try {
    const database = getDB()
    let query = database.collection(COLLECTION).orderBy('createdAt', 'desc').limit(100)
    if (filter.status) {
      query = query.where({ status: filter.status })
    } else {
      const _cmd = database.command
      query = query.where({ status: _cmd.neq('deleted') })
    }
    if (filter.keyword) {
      const _ = database.command
      query = query.where(_.or([
        { tags: _.eq(filter.keyword) },
        { name: database.RegExp({ regexp: filter.keyword, options: 'i' }) }
      ]))
    }
    const res  = await query.get()
    const list = res.data || []
    try { uni.setStorageSync('materials_cache', list) } catch (_) {}
    return list
  } catch (e) {
    if (_isCloudCollectionMissing(e)) {
      console.warn('[cloud] getMaterials: collection "materials" not created yet, using cache')
    } else {
      console.error('[cloud] getMaterials 失败:', e)
    }
    const cache = uni.getStorageSync('materials_cache')
    if (Array.isArray(cache) && cache.length > 0) return cache.filter(i => i.status !== 'deleted')
    return (uni.getStorageSync('material_list') || []).filter(i => i.status !== 'deleted')
  }
}

// ─── deleteMaterial ───────────────────────────────────────────────────────────
export async function deleteMaterial(id) {
  // Try cloud function first
  try {
    const cfResult = await callProductService('deleteProduct', { id })
    if (cfResult) {
      _updateCache('remove', id)
      return
    }
  } catch (cfErr) {
    console.warn('[cloud] deleteMaterial via CF failed, trying direct DB:', cfErr)
  }

  // Fallback: direct DB
  try {
    const database = getDB()
    await database.collection(COLLECTION).doc(id).update({ status: 'deleted' })
    _updateCache('remove', id)
  } catch (e) {
    if (_isCloudCollectionMissing(e)) {
      console.warn('[cloud] deleteMaterial: collection "materials" not found, syncing local only')
    } else {
      console.error('[cloud] deleteMaterial 失败:', e)
    }
    const list = uni.getStorageSync('material_list') || []
    uni.setStorageSync(
      'material_list',
      list.filter(item => String(item.id) !== String(id) && String(item._id) !== String(id))
    )
  }
}

// ─── updateMaterial ───────────────────────────────────────────────────────────
export async function updateMaterial(id, changes) {
  const updateData = typeof changes === 'string' ? { status: changes } : changes

  // Try cloud function first
  try {
    const cfResult = await callProductService('updateProduct', { id, changes: updateData })
    if (cfResult) {
      _updateCache('update', { id, changes: updateData })
      return
    }
  } catch (cfErr) {
    console.warn('[cloud] updateMaterial via CF failed, trying direct DB:', cfErr)
  }

  // Fallback: direct DB
  try {
    const database = getDB()
    await database.collection(COLLECTION).doc(id).update(updateData)
    _updateCache('update', { id, changes: updateData })
  } catch (e) {
    if (_isCloudCollectionMissing(e)) {
      console.warn('[cloud] updateMaterial: collection "materials" not found, syncing local only')
    } else {
      console.error('[cloud] updateMaterial 失败:', e)
    }
    // Offline fallback
    const list = uni.getStorageSync('material_list') || []
    const li = list.findIndex(
      item => String(item.id) === String(id) || String(item._id) === String(id)
    )
    if (li >= 0) {
      Object.assign(list[li], updateData)
      uni.setStorageSync('material_list', list)
    }
  }
}

export async function updateMaterialStatus(id, newStatus) {
  return updateMaterial(id, typeof newStatus === 'string' ? { status: newStatus } : newStatus)
}

export async function batchUpdate(ids, changes) {
  // Try cloud function batch delete / update
  try {
    const cfResult = await callProductService('updateProduct', { ids, changes })
    if (cfResult) {
      for (const id of ids) _updateCache('update', { id, changes })
      return ids.length
    }
  } catch (_) {}

  // Fallback: loop
  let success = 0
  for (const id of ids) {
    try { await updateMaterial(id, changes); success++ } catch (e) {
      console.error('[cloud] batchUpdate item failed:', id, e)
    }
  }
  return success
}

// ─── Local cache helpers ──────────────────────────────────────────────────────
function _updateCache(op, payload) {
  try {
    const cache = uni.getStorageSync('materials_cache') || []
    if (op === 'add') {
      cache.unshift(payload)
    } else if (op === 'remove') {
      const id = typeof payload === 'string' ? payload : (payload._id || payload.id)
      const idx = cache.findIndex(item => item._id === id || item.id === id)
      if (idx >= 0) cache.splice(idx, 1)
      // Also sync local list
      const list = uni.getStorageSync('material_list') || []
      uni.setStorageSync('material_list', list.filter(
        item => String(item.id) !== String(id) && String(item._id) !== String(id)
      ))
    } else if (op === 'update') {
      const { id, changes } = payload
      const idx = cache.findIndex(item => item._id === id || item.id === id)
      if (idx >= 0) Object.assign(cache[idx], changes)
      const list = uni.getStorageSync('material_list') || []
      const li = list.findIndex(
        item => String(item.id) === String(id) || String(item._id) === String(id)
      )
      if (li >= 0) { Object.assign(list[li], changes); uni.setStorageSync('material_list', list) }
    }
    uni.setStorageSync('materials_cache', cache)
  } catch (e) {
    console.warn('[cloud] _updateCache error:', e)
  }
}

// ─── pingCloud ────────────────────────────────────────────────────────────────
/**
 * 简单 ping 云函数，返回 { ok: boolean, message?: string }
 * 供 Settings 页"云连接测试"按钮复用。
 * 注意：注入 token 以便通过 product-service 鉴权；
 *       401 不代表网络故障，视为「云端可达但未登录」。
 */
export async function pingCloud() {
  // #ifdef MP-WEIXIN
  try {
    if (typeof wx === 'undefined' || !uni.cloud || !uni.cloud.callFunction) {
      return { ok: false, message: 'uni.cloud not available' }
    }
    const res = await uni.cloud.callFunction({
      name: 'product-service',
      data: {
        shop_id: _getShopId(), action: 'ping', data: {}, token: _getToken() },
      timeout: 8000,
    })
    const result = res.result || {}
    // code=0 → 正常; code=401 → 云端可达但 token 无效（对 ping 测试来说仍算可达）
    if (result.code === 0 || result.code === 401) return { ok: true }
    return { ok: false, message: result.message || `code ${result.code}` }
  } catch (e) {
    return { ok: false, message: e.message || '调用失败' }
  }
  // #endif
  // #ifndef MP-WEIXIN
  return { ok: false, message: '非微信小程序环境' }
  // #endif
}

// ─── Compatibility aliases ────────────────────────────────────────────────────
export function getMaterialList() { return getMaterials() }
export function addMaterialItem(data) { return addMaterial(data) }

// ─── 会员分级 / 用量统计 ──────────────────────────────────────────────────────

function trackOCRUsage_DEPRECATED() {
  const key   = 'ocr_count_' + _todayKey()
  const count = (uni.getStorageSync(key) || 0) + 1
  uni.setStorageSync(key, count)
  return count
}

function trackAIUsage_DEPRECATED() {
  const key   = 'ai_count_' + _todayKey()
  const count = (uni.getStorageSync(key) || 0) + 1
  uni.setStorageSync(key, count)
  return count
}

function getDailyOCRCount_DEPRECATED() {
  return uni.getStorageSync('ocr_count_' + _todayKey()) || 0
}

function getDailyAICount_DEPRECATED() {
  return uni.getStorageSync('ai_count_' + _todayKey()) || 0
}

/**
 * 获取当前用户的云端真实配额数据
 * 调用 product-service 的 getMyQuota action，拉取 quota_total / quota_used / tier 等字段。
 * @returns {Promise<{ quota_total, quota_used, remaining, role, tier, expiryDate }>}
 */
export async function getUserQuota() {
  // #ifdef MP-WEIXIN
  try {
    const data = await callProductService('getMyQuota')
    if (data && data.total !== undefined) {
      const result = {
        quota_total: data.total,
        quota_used:  data.used !== undefined ? data.used : (data.total - data.remaining),
        remaining:   data.remaining !== undefined ? data.remaining : (data.total - (data.used || 0)),
        total:       data.total,
        role:        data.role        || '',
        tier:        data.tier        || 'free',
        expiryDate:  data.expiryDate  || '',
      }
      try { uni.setStorageSync('user_quota', result) } catch (_) {}
      return result
    }
  } catch (e) {
    console.warn('[cloud] getUserQuota CF failed, using local cache:', e)
  }
  const cached = uni.getStorageSync('user_quota')
  if (cached && cached.quota_total !== undefined) return cached
  // 终极降级：从 login 数据构造
  const userInfo = uni.getStorageSync('user_info') || {}
  const qt = userInfo.quota_total || userInfo.quota_limit || 1000
  const qu = userInfo.quota_used  || userInfo.used_quota  || 0
  return {
    quota_total: qt,
    quota_used:  qu,
    remaining:   Math.max(0, qt - qu),
    total:       qt,
    role:        userInfo.role   || '',
    tier:        userInfo.tier   || 'free',
    expiryDate:  userInfo.expiryDate || '',
  }
  // #endif
  // #ifndef MP-WEIXIN
  return { quota_total: 1000, quota_used: 0, remaining: 1000, total: 1000, role: '', tier: 'free', expiryDate: '' }
  // #endif
}

function checkOCRLimit_DEPRECATED() {
  return true
}

function checkAILimit_DEPRECATED() {
  return true
}

export async function getMaterialQRCode(materialId) {
  try {
    const res = await uni.cloud.callFunction({
      name: 'getWxacode',
      data: {
        shop_id: _getShopId(),
        scene: encodeURIComponent(materialId),
        page:  'pages/library/index',
      }
    })
    return res.result?.fileID || null
  } catch (e) {
    console.error('[cloud] getMaterialQRCode error:', e)
    return null
  }
}

function _todayKey() {
  const d = new Date()
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
}

// ─── 3-Tier Image Upload ──────────────────────────────────────────────────────
/**
 * 三层云端图片资产管线 (3-Tier Storage)
 *
 * 使用 wx.chooseMedia 同时获取 original + compressed 路径，
 * 各自上传到云存储，存入 image_urls 对象：
 *   { thumbnail, preview, original }
 *
 * @param {object} opts
 * @param {string} opts.originalPath  - 原始文件路径 (tempFilePath)
 * @param {string} opts.compressedPath - 压缩文件路径 (可与 original 相同)
 * @param {string} [opts.prefix]       - 云存储前缀，默认 'materials'
 * @returns {Promise<{ thumbnail, preview, original }>}
 */
export async function uploadImageTiers({ originalPath, compressedPath, prefix = 'materials' }) {
  // #ifdef MP-WEIXIN
  const ts = Date.now()
  const rand = Math.random().toString(36).slice(2, 8)

  // Helper: upload a single file to cloud storage, returns cloud fileID
  function _upload(filePath, suffix) {
    return new Promise((resolve, reject) => {
      uni.cloud.uploadFile({
        cloudPath: `${prefix}/${ts}_${rand}_${suffix}.jpg`,
        filePath,
        success: res => resolve(res.fileID),
        fail: err => reject(err)
      })
    })
  }

  try {
    // Upload both tiers in parallel for speed
    const [compressedId, originalId] = await Promise.all([
      _upload(compressedPath, 'compressed'),
      _upload(originalPath, 'original')
    ])

    return {
      thumbnail: compressedId,  // 列表/看板用 (小)
      preview:   compressedId,  // 预览/分享用 (中，同 compressed)
      original:  originalId     // 海报/商用用 (原图)
    }
  } catch (e) {
    console.error('[cloud] uploadImageTiers 失败:', e)
    throw e
  }
  // #endif
  // #ifndef MP-WEIXIN
  // Non-WeChat fallback: return temp paths as-is
  return {
    thumbnail: compressedPath || originalPath,
    preview:   compressedPath || originalPath,
    original:  originalPath
  }
  // #endif
}

/**
 * 选图并上传三层 (封装 wx.chooseMedia)
 * 返回 { imagePaths: { thumbnail, preview, original }, tempPath }
 *
 * @param {'camera'|'album'|string[]} sourceType
 */
export function chooseAndUploadImage(sourceType = ['camera', 'album']) {
  return new Promise((resolve, reject) => {
    // #ifdef MP-WEIXIN
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: Array.isArray(sourceType) ? sourceType : [sourceType],
      sizeType: ['original', 'compressed'],  // 同时获取原图和压缩图
      success: async (res) => {
        const file = res.tempFiles[0]
        if (!file) return reject(new Error('未选择图片'))

        const originalPath   = file.tempFilePath
        // wx.chooseMedia: compressedFilePath 仅在 sizeType 包含 compressed 时存在
        const compressedPath = file.tempFilePath  // fallback: same as original

        try {
          uni.showLoading({ title: '图片上传中...', mask: true })
          const imagePaths = await uploadImageTiers({ originalPath, compressedPath })
          uni.hideLoading()
          resolve({ imagePaths, tempPath: originalPath })
        } catch (e) {
          uni.hideLoading()
          console.error('[cloud] chooseAndUploadImage upload error:', e)
          // Fallback: return local path, skip cloud upload
          resolve({
            imagePaths: { thumbnail: originalPath, preview: originalPath, original: originalPath },
            tempPath: originalPath
          })
        }
      },
      fail: err => {
        if (err?.errMsg && err.errMsg.includes('cancel')) return reject(new Error('cancel'))
        reject(err)
      }
    })
    // #endif
    // #ifndef MP-WEIXIN
    uni.chooseImage({
      count: 1,
      sourceType: Array.isArray(sourceType) ? sourceType : [sourceType],
      success: (res) => {
        const p = res.tempFilePaths[0]
        resolve({ imagePaths: { thumbnail: p, preview: p, original: p }, tempPath: p })
      },
      fail: reject
    })
    // #endif
  })
}

// Favorites - Cloud sync with localStorage fallback
const FAVORITES_KEY = 'favorites_ids'
let cloudFavoritesCache = null

export async function syncFavoritesToCloud(favorites) {
  try {
    const token = uni.getStorageSync('token')
    if (!token) return { success: false }
    const res = await uni.cloud.callFunction({
      name: 'product-service',
      data: {
        shop_id: _getShopId(), action: 'syncFavorites', data: { favorites } }
    })
    return res.result || {}
  } catch (e) {
    console.error('[syncFavoritesToCloud] error:', e)
    return { success: false }
  }
}

export async function loadCloudFavorites() {
  try {
    const token = uni.getStorageSync('token')
    if (!token) return []
    const res = await uni.cloud.callFunction({
      name: 'product-service',
      data: {
        shop_id: _getShopId(), action: 'getCloudFavorites', data: {} }
    })
    const result = res.result || {}
    if (result.success) {
      cloudFavoritesCache = result.favorites || []
      uni.setStorageSync(FAVORITES_KEY, JSON.stringify(cloudFavoritesCache))
      return cloudFavoritesCache
    }
    return JSON.parse(uni.getStorageSync(FAVORITES_KEY) || '[]')
  } catch (e) {
    console.error('[loadCloudFavorites] error:', e)
    return JSON.parse(uni.getStorageSync(FAVORITES_KEY) || '[]')
  }
}

export function getFavorites() {
  if (cloudFavoritesCache) return cloudFavoritesCache
  return JSON.parse(uni.getStorageSync(FAVORITES_KEY) || '[]')
}

export function setFavorites(ids) {
  cloudFavoritesCache = ids
  uni.setStorageSync(FAVORITES_KEY, JSON.stringify(ids))
  syncFavoritesToCloud(ids)
}

export function toggleFavorite(itemId) {
  const favs = getFavorites()
  const idx = favs.indexOf(itemId)
  if (idx > -1) favs.splice(idx, 1)
  else favs.unshift(itemId)
  setFavorites(favs)
}

export function isFavorite(itemId) {
  return getFavorites().includes(itemId)
}


// Search History - Cloud sync with localStorage fallback
const SEARCH_HISTORY_KEY = 'search_history'
let cloudSearchHistoryCache = null

export async function syncSearchHistoryToCloud(history) {
  try {
    const token = uni.getStorageSync('token')
    if (!token) return { success: false }
    const res = await uni.cloud.callFunction({
      name: 'product-service',
      data: {
        shop_id: _getShopId(), action: 'syncSearchHistory', data: { history } }
    })
    return res.result || {}
  } catch (e) {
    console.error('[syncSearchHistoryToCloud] error:', e)
    return { success: false }
  }
}

export async function loadCloudSearchHistory() {
  try {
    const token = uni.getStorageSync('token')
    if (!token) return []
    const res = await uni.cloud.callFunction({
      name: 'product-service',
      data: {
        shop_id: _getShopId(), action: 'getCloudSearchHistory', data: {} }
    })
    const result = res.result || {}
    if (result.success) {
      cloudSearchHistoryCache = result.history || []
      uni.setStorageSync(SEARCH_HISTORY_KEY, JSON.stringify(cloudSearchHistoryCache))
      return cloudSearchHistoryCache
    }
    return JSON.parse(uni.getStorageSync(SEARCH_HISTORY_KEY) || '[]')
  } catch (e) {
    console.error('[loadCloudSearchHistory] error:', e)
    return JSON.parse(uni.getStorageSync(SEARCH_HISTORY_KEY) || '[]')
  }
}

export function getSearchHistory() {
  if (cloudSearchHistoryCache) return cloudSearchHistoryCache
  return JSON.parse(uni.getStorageSync(SEARCH_HISTORY_KEY) || '[]')
}

export function addToSearchHistory(keyword) {
  const history = getSearchHistory()
  const idx = history.indexOf(keyword)
  if (idx > -1) history.splice(idx, 1)
  history.unshift(keyword)
  const limited = history.slice(0, 20)
  cloudSearchHistoryCache = limited
  uni.setStorageSync(SEARCH_HISTORY_KEY, JSON.stringify(limited))
  syncSearchHistoryToCloud(limited)
}

export function clearSearchHistory() {
  cloudSearchHistoryCache = []
  uni.setStorageSync(SEARCH_HISTORY_KEY, '[]')
  syncSearchHistoryToCloud([])
}


// Template Market - Cloud sync for custom prompts
export async function saveTemplate(template) {
  try {
    const token = uni.getStorageSync('token')
    if (!token) return { success: false, message: 'Not logged in' }
    const res = await uni.cloud.callFunction({
      name: 'product-service',
      data: {
        shop_id: _getShopId(), action: 'createCustomPrompt', data: template }
    })
    return res.result || {}
  } catch (e) {
    return { success: false, message: e.message }
  }
}

export async function loadTemplates() {
  try {
    const token = uni.getStorageSync('token')
    if (!token) return { success: true, prompts: [] }
    const res = await uni.cloud.callFunction({
      name: 'product-service',
      data: {
        shop_id: _getShopId(), action: 'getCustomPrompts', data: {} }
    })
    return res.result || { success: true, prompts: [] }
  } catch (e) {
    return { success: false, message: e.message }
  }
}

export async function deleteTemplate(id) {
  try {
    const res = await uni.cloud.callFunction({
      name: 'product-service',
      data: {
        shop_id: _getShopId(), action: 'deleteCustomPrompt', data: { id } }
    })
    return res.result || {}
  } catch (e) {
    return { success: false, message: e.message }
  }
}

/**
 * 全局 429 / 额度不足错误处理
 * @param {Error|Object} err - 捕获到的错误对象
 * @param {string} actionName - 操作名称，用于提示信息
 * @returns {boolean} true 表示已处理，调用方应直接 return
 */
export function handleQuotaError(err, actionName) {
  const code = err?.statusCode || err?.code
  const msg = (err?.message || err?.errMsg || '').toLowerCase()
  if (code === 429 || msg.includes('quota')) {
    uni.showModal({
      title: '额度不足',
      content: `${actionName || 'AI功能'}额度不足，请联系管理员升级套餐`,
      confirmText: '去升级',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) uni.navigateTo({ url: '/pages/plan-info/index' })
      }
    })
    return true
  }
  return false
}
