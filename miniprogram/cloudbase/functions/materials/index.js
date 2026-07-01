/**
 * cloudbase/functions/materials/index.js
 * ─────────────────────────────────────────────────────────────────────────────
 * 素材 CRUD 云函数 — CloudBase DB collection: materials
 *
 * 触发方式: wx.cloud.callFunction({ name: 'materials', data: { action, data } })
 *
 * Actions:
 *   createProduct  — 新建素材
 *   listProducts   — 查询列表（支持分页、关键词、状态过滤）
 *   getProduct     — 查询单条
 *   updateProduct  — 更新素材
 *   deleteProduct  — 删除素材（软删除可选）
 *   batchDelete    — 批量删除
 *   batchStatus    — 批量改状态
 *
 * Collection schema (materials):
 *   _id           string   CloudBase auto-id
 *   name          string   商品名称
 *   price         number   价格
 *   tags          string[] 标签数组
 *   custom_fields [{key,value}] 自定义字段
 *   image_url     string   图片 URL（云存储 fileID 或网络 URL）
 *   status        string   'draft' | 'published' | 'archived'
 *   relations     string[] 关联素材 _id 数组
 *   createdAt     number   时间戳 (Date.now())
 *   updatedAt     number   时间戳
 */

const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db   = cloud.database()
const col  = db.collection('materials')
const _    = db.command

// ─── Helpers ──────────────────────────────────────────────────────────────────

function now() { return Date.now() }

/**
 * Sanitise a raw input object into a valid material doc.
 * Returns only known fields; ignores extra keys.
 */
function sanitise(input = {}) {
  const doc = {}
  if (input.name        !== undefined) doc.name          = String(input.name || '').trim()
  if (input.price       !== undefined) doc.price         = parseFloat(input.price) || 0
  if (input.tags        !== undefined) doc.tags          = Array.isArray(input.tags) ? input.tags.map(String) : []
  if (input.custom_fields !== undefined) {
    doc.custom_fields = Array.isArray(input.custom_fields)
      ? input.custom_fields.map(f => ({ key: String(f.key || ''), value: String(f.value || '') }))
      : []
  }
  if (input.image_url       !== undefined) doc.image_url       = String(input.image_url       || '')
  if (input.thumbnail_url   !== undefined) doc.thumbnail_url   = String(input.thumbnail_url   || '')
  if (input.hd_url          !== undefined) doc.hd_url          = String(input.hd_url          || '')
  if (input.original_url    !== undefined) doc.original_url    = String(input.original_url    || '')
  if (input.image_urls      !== undefined && typeof input.image_urls === 'object') {
    doc.image_urls = input.image_urls
  }
  if (input.status      !== undefined) {
    // Match cloud.js / app schema: pending | active | archived
    const allowed = ['pending', 'active', 'archived']
    doc.status = allowed.includes(input.status) ? input.status : 'pending'
  }
  if (input.relations   !== undefined) doc.relations     = Array.isArray(input.relations) ? input.relations.map(String) : []
  return doc
}

// ─── Action handlers ──────────────────────────────────────────────────────────

/**
 * createProduct — insert a new material doc
 * After insert, if image_url is a cloud:// fileID, invoke image-service
 * to generate thumbnail / hd / original tiers and store as image_urls.
 */
async function createProduct(data) {
  if (!data.name) return { code: 400, message: 'name is required' }
  const doc = {
    ...sanitise(data),
    status:    data.status || 'pending',
    tags:      data.tags || [],
    custom_fields: data.custom_fields || [],
    relations: data.relations || { pairing: [], substitutes: [], recipes: [] },
    createdAt: now(),
    updatedAt: now(),
  }
  const result = await col.add({ data: doc })

  // ── 图片三层处理（非阻塞，失败不影响主流程）────────────────────
  if (doc.image_url && String(doc.image_url).startsWith('cloud://')) {
    try {
      const imgRes = await cloud.callFunction({
        name: 'image-service',
        data: {
          action: 'processImages',
          data:   { fileID: doc.image_url, prefix: 'materials' },
        },
      })
      if (imgRes.result && imgRes.result.code === 0) {
        const urls = imgRes.result.data   // { thumbnail, hd, original }
        await col.doc(result._id).update({
          data: { image_urls: urls, updatedAt: now() },
        })
        doc.image_urls = urls
      } else {
        console.warn('[materials] image-service returned non-0:', imgRes.result)
      }
    } catch (imgErr) {
      // Non-fatal: log and continue
      console.warn('[materials] image-service call failed (non-fatal):', imgErr)
    }
  }

  return { code: 0, data: { _id: result._id, ...doc } }
}

/**
 * listProducts — paginated query with optional keyword + status filter
 * data: { page=1, pageSize=20, keyword='', status='' }
 */
async function listProducts(data) {
  const page     = Math.max(1, parseInt(data.page)     || 1)
  const pageSize = Math.min(200, parseInt(data.pageSize) || 20)
  const keyword  = String(data.keyword || '').trim()
  const status   = String(data.status  || '').trim()

  let q = col
  // Status filter
  const where = {}
  if (status && ['pending', 'active', 'archived'].includes(status)) {
    where.status = status
  }
  // Apply where clause
  if (Object.keys(where).length) {
    q = q.where(where)
  }

  // Total count
  const countResult = await q.count()
  const total = countResult.total || 0

  // Fetch page
  const skip   = (page - 1) * pageSize
  let records = await q
    .orderBy('createdAt', 'desc')
    .skip(skip)
    .limit(pageSize)
    .get()

  let list = records.data || []

  // Client-side keyword filter (CloudBase free tier lacks regex queries)
  if (keyword) {
    const kw = keyword.toLowerCase()
    list = list.filter(item =>
      (item.name  || '').toLowerCase().includes(kw) ||
      (item.tags  || []).some(t => t.toLowerCase().includes(kw))
    )
  }

  return {
    code: 0,
    data: {
      list,
      total,
      page,
      pageSize,
      hasMore: skip + list.length < total,
    },
  }
}

/**
 * getProduct — fetch single doc by _id
 */
async function getProduct(data) {
  if (!data._id) return { code: 400, message: '_id is required' }
  const result = await col.doc(data._id).get()
  if (!result.data) return { code: 404, message: 'Not found' }
  return { code: 0, data: result.data }
}

/**
 * updateProduct — partial update by _id
 */
async function updateProduct(data) {
  if (!data._id) return { code: 400, message: '_id is required' }
  const updates = sanitise(data)
  updates.updatedAt = now()
  await col.doc(data._id).update({ data: updates })
  return { code: 0, data: { _id: data._id, ...updates } }
}

/**
 * deleteProduct — hard delete by _id
 */
async function deleteProduct(data) {
  if (!data._id) return { code: 400, message: '_id is required' }
  await col.doc(data._id).remove()
  return { code: 0, data: { _id: data._id } }
}

/**
 * batchDelete — delete multiple docs
 * data: { ids: string[] }
 */
async function batchDelete(data) {
  if (!Array.isArray(data.ids) || !data.ids.length) {
    return { code: 400, message: 'ids array is required' }
  }
  const results = []
  for (const id of data.ids) {
    try {
      await col.doc(id).remove()
      results.push({ _id: id, ok: true })
    } catch (e) {
      results.push({ _id: id, ok: false, error: e.message })
    }
  }
  return { code: 0, data: { results, total: results.length } }
}

/**
 * batchStatus — change status on multiple docs
 * data: { ids: string[], status: string }
 */
async function batchStatus(data) {
  if (!Array.isArray(data.ids) || !data.ids.length) {
    return { code: 400, message: 'ids array is required' }
  }
  const allowed = ['pending', 'active', 'archived']
  if (!allowed.includes(data.status)) {
    return { code: 400, message: `status must be one of: ${allowed.join(', ')}` }
  }
  const ts = now()
  const results = []
  for (const id of data.ids) {
    try {
      await col.doc(id).update({ data: { status: data.status, updatedAt: ts } })
      results.push({ _id: id, ok: true })
    } catch (e) {
      results.push({ _id: id, ok: false, error: e.message })
    }
  }
  return { code: 0, data: { results, status: data.status } }
}

// ─── Main handler ─────────────────────────────────────────────────────────────
exports.main = async (event, context) => {
  const { action, data = {} } = event

  try {
    switch (action) {
      case 'createProduct':  return await createProduct(data)
      case 'listProducts':   return await listProducts(data)
      case 'getProduct':     return await getProduct(data)
      case 'updateProduct':  return await updateProduct(data)
      case 'deleteProduct':  return await deleteProduct(data)
      case 'batchDelete':    return await batchDelete(data)
      case 'batchStatus':    return await batchStatus(data)
      case 'ping':           return { code: 0, data: { pong: true, ts: Date.now() } }
      default:
        return { code: 400, message: `Unknown action: ${action}` }
    }
  } catch (err) {
    console.error('[materials] error:', err)
    return { code: 500, message: err.message || 'Internal error' }
  }
}
