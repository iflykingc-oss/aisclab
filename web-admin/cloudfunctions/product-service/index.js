/**
 * functions/product-service/index.js
 * ─────────────────────────────────────────────────────────────────────────────
 * CloudBase 云函数 — 商品数据服务
 *
 * 提供以下 action：
 *   createProduct  — 创建商品（含图片 URL 处理）
 *   updateProduct  — 更新商品信息
 *   deleteProduct  — 软删除商品（status → 'deleted'）
 *   listProducts   — 分页查询（筛选 + 排序）
 *   exportData     — 服务端生成 CSV（防内存溢出）
 *
 * 部署方式：将此目录上传至微信云开发云函数控制台，
 *           或通过 tcb-cli: `tcb fn:deploy product-service`
 *
 * 鉴权（架构变更）：
 *   所有操作要求 event.token 有效（由 auth-service.verifyToken 校验）。
 *   不再依赖微信 OPENID，使用 user_id（users 表 _id）作为审计标识。
 *
 * 错误响应格式：{ code: number, message: string }
 * 成功响应格式：{ code: 0, data: any }
 */

'use strict'

const cloudbase = require('@cloudbase/node-sdk')

const app = cloudbase.init({ env: 'cloudbase-8gq37b77786d5313' })
const db = app.database()
const _   = db.command
const COL = 'materials'

// ─── Token 验证辅助函数 ────────────────────────────────────────────────────────
/**
 * 调用 auth-service 验证 Token 有效性
 * 返回 { user_id, username, role, is_pro, shop_id } 或抛出错误
 */
async function _verifyToken(token) {
  if (!token) {
    const e = new Error('未登录，无法调用此服务')
    e.code = 401
    throw e
  }
  try {
    const res = await cloud.callFunction({
      name: 'auth-service',
      data: { action: 'verifyToken', data: { token } },
    })
    const result = res.result || {}
    if (result.code !== 0) {
      const e = new Error(result.message || 'Token 验证失败')
      e.code = result.code || 401
      throw e
    }
    return result.data
  } catch (e) {
    if (!e.code) e.code = 401
    throw e
  }
}

/**
 * Extract shop_id from JWT token (fallback if auth-service unavailable)
 */
function extractShopId(event) {
  const token = event && event.token ? event.token : '';
  if (!token) return null;
  try {
    const parts = token.split('.');
    if (parts.length === 3) {
      const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString());
      return payload.shop_id || null;
    }
  } catch (e) { console.warn('[product-service] Token parse failed:', e.message); }
  return null;
}

// ─── Permission Projection ───────────────────────────────────────────────────
const SENSITIVE_FIELDS = ['cost_price', 'profit_margin', 'supplier_cost', 'commission_rate']

/**
 * Build a MongoDB projection object based on the caller's permissions.
 * Returns null if the user is admin (no filtering needed).
 */
function _buildProjection(permissions) {
  if (!Array.isArray(permissions)) return {}
  if (permissions.includes('*:*:*')) return null

  const projection = {}
  for (const field of SENSITIVE_FIELDS) {
    const permKey = `material:view_field:${field}`
    if (!permissions.includes(permKey)) {
      projection[field] = 0
    }
  }
  return projection
}

// ─── Entry point ─────────────────────────────────────────────────────────────
exports.main = async (event, context) => {
  // 1. 鉴权：验证 Token（替代原 OPENID 校验）
  let caller
  try {
    caller = await _verifyToken(event.token)
  } catch (e) {
    return _err(e.code || 401, e.message || '鉴权失败')
  }

  // caller.user_id 用于审计（createdBy / updatedBy）
  const userId = caller.user_id

  // Extract shop_id for data isolation
  const shopId = caller.shop_id || extractShopId(event)

  const { action, data = {} } = event

  try {
    switch (action) {
      case 'createProduct': return await createProduct(data, userId, caller, shopId)
      case 'updateProduct': return await updateProduct(data, userId, shopId)
      case 'deleteProduct': return await deleteProduct(data, userId, shopId)
      case 'listProducts':  return await listProducts(data, userId, caller, shopId)
      case 'exportData':    return await exportData(data, userId, shopId)
      case 'ping':          return await pingService()
      case 'getQuotaList':        return await getQuotaList(data, userId)
      case 'getMyQuota':          return await getMyQuota(data, userId, caller)
      case 'adjustQuota':         return await adjustQuota(data, userId)
      case 'updateAuditStatus':   return await updateAuditStatus(data, userId, caller)
      case 'getPosterList':       return await getPosterList(data, userId)
      case 'exportPosters':       return await exportPosters(data, userId)
      case 'getModelConfig':      return await getModelConfig(data, userId)
      case 'updateModelConfig':   return await updateModelConfig(data, userId)
      case 'getPendingOrders':    return await getPendingOrders(data, userId)
      case 'processOrder':        return await processOrder(data, userId)
      case 'batchImportOrders':   return await batchImportOrders(data, userId)
      case 'getDashboardStats':   return await getDashboardStats(data, userId, caller)
      case 'getDashboardTrends':  return await getDashboardTrends(data, userId)
      case 'getDashboardCategories': return await getDashboardCategories(data, userId)
      case 'getRecentOrders':     return await getRecentOrders(data, userId)
      case 'getRoleList':         return await getRoleList(data, userId)
      case 'createRole':          return await createRole(data, userId)
      case 'updateRole':          return await updateRole(data, userId)
      case 'deleteRole':          return await deleteRole(data, userId)
      case 'getRolePermissions':  return await getRolePermissions(data, userId)
      case 'createAuditLog':      return await createAuditLog(event, userId)
      case 'getAuditLogs':        return await getAuditLogs(data, userId)
      case 'listCategories':      return await listCategories(data, userId)
      case 'createCategory':      return await createCategory(data, userId)
      case 'updateCategory':      return await updateCategory(data, userId)
      case 'deleteCategory':      return await deleteCategory(data, userId)
      case 'getIndustryPrompts':   return await getIndustryPrompts(data, userId, caller)
      case 'updateIndustryPrompts': return await updateIndustryPrompts(data, userId, caller)
      case 'getAllowedIndustries':  return await getAllowedIndustries(data, userId, caller)
      case 'setAllowedIndustries':  return await setAllowedIndustries(data, userId, caller)
      case 'createCustomPrompt':   return await createCustomPrompt(data, userId, caller)
      case 'updateCustomPrompt':   return await updateCustomPrompt(data, userId, caller)
      case 'deleteCustomPrompt':   return await deleteCustomPrompt(data, userId, caller)
      case 'getCustomPrompts':     return await getCustomPrompts(data, userId, caller)
      case 'getPendingAudit':      return await getPendingAudit(data, userId, caller)
      case 'approveMaterial':      return await approveMaterial(data, userId, caller)
      case 'rejectMaterial':       return await rejectMaterial(data, userId, caller)
      case 'getAuditRecords':      return await getAuditRecords(data, userId, caller)
      case 'getRealTimeQuota':     return await getRealTimeQuota(data, userId)
      case 'submitForAudit':       return await submitForAudit(data, userId, shopId)
      case 'createAnnouncement':   return await createAnnouncement(data, userId)
      case 'createTag':             return await createTag(data, userId, caller, shopId)
      case 'updateTag':             return await updateTag(data, userId, caller, shopId)
      case 'deleteTag':             return await deleteTag(data, userId, caller, shopId)
      case 'listTags':              return await listTags(data, userId, caller, shopId)
      case 'syncTags':              return await syncTags(data, userId, caller, shopId)
      case 'batchUpdateStatus':     return await batchUpdateStatus(data, userId, caller, shopId)
      case 'batchDeleteMaterials':  return await batchDeleteMaterials(data, userId, caller, shopId)
      case 'batchUpdateTags':       return await batchUpdateTags(data, userId, caller, shopId)
      case 'syncFavorites':          return await syncFavorites(data, userId, caller, shopId)
      case 'getCloudFavorites':      return await getCloudFavorites(data, userId, caller, shopId)
      case 'syncSearchHistory':      return await syncSearchHistory(data, userId, caller, shopId)
      case 'getCloudSearchHistory':  return await getCloudSearchHistory(data, userId, caller, shopId)
      case 'getUserList':          return await getUserList(data, userId)
      case 'getPlanList':          return await getPlanList(data, userId)
      case 'createPlan':           return await createPlan(data, userId)
      case 'updatePlan':           return await updatePlan(data, userId)
      case 'deletePlan':           return await deletePlan(data, userId)
      case 'adjustUserQuota':      return await adjustUserQuota(data, userId)
      case 'applyPlanToUser':      return await applyPlanToUser(data, userId)
      case 'seedPlans':            return await seedPlans(data, userId)
      default:
        return _err(400, `未知 action：${action}`)
    }
  } catch (e) {
    console.error(`[product-service] action=${action} error:`, e)
    // 区分常见错误类型
    if (e.errCode === -502005 || (e.message && e.message.includes('LIMIT'))) {
      return _err(429, '请求过于频繁，请稍后重试')
    }
    if (e.errCode === -502001 || (e.message && e.message.includes('PERMISSION'))) {
      return _err(403, '权限不足')
    }
    return _err(500, e.message || '服务器内部错误')
  }
}

// ─── Plan Management ──────────────────────────────────────────────────────────
async function getPlanList(data, userId) {
  try {
    const res = await db.collection('plans').orderBy('sort_order', 'asc').get()
    return _ok({ list: res.data || [] })
  } catch (e) { return _err(500, 'Failed to get plans: ' + e.message) }
}

async function createPlan(data, userId) {
  try {
    const plan = { ...data, _id: data._id || 'plan_' + Date.now(), createdAt: new Date(), updatedAt: new Date(), createdBy: userId }
    await db.collection('plans').add({ data: plan })
    return _ok({ message: 'Plan created successfully' })
  } catch (e) { return _err(500, 'Failed to create plan: ' + e.message) }
}

async function updatePlan(data, userId) {
  try {
    const { _id, ...rest } = data
    await db.collection('plans').doc(_id).update({ data: { ...rest, updatedAt: new Date(), updatedBy: userId } })
    return _ok({ message: 'Plan updated successfully' })
  } catch (e) { return _err(500, 'Failed to update plan: ' + e.message) }
}

async function deletePlan(data, userId) {
  try {
    await db.collection('plans').doc(data._id).remove()
    return _ok({ message: 'Plan deleted successfully' })
  } catch (e) { return _err(500, 'Failed to delete plan: ' + e.message) }
}

async function applyPlanToUser(data, userId) {
  try {
    const { user_id, plan_id } = data
    const planRes = await db.collection('plans').doc(plan_id).get()
    const plan = planRes.data
    if (!plan) return _err(404, 'Plan not found')
    await db.collection('users').doc(user_id).update({
      data: { plan_id, plan_name: plan.name, quota_remaining: { ...plan.quotas }, features: plan.permissions || [], updatedAt: new Date() }
    })
    return _ok({ message: 'Plan applied successfully' })
  } catch (e) { return _err(500, 'Failed to apply plan: ' + e.message) }
}

async function seedPlans(data, userId) {
  try {
    const DEFAULT_PLANS = [
      { _id: 'plan_trial', name: '体验版', description: '商家测试/试用，基础 AI 功能体验', is_default: true, sort_order: 1, status: 'active', quotas: { max_members: 1, max_materials: 500, daily_ocr: 10, daily_copy: 20, daily_poster: 0, daily_voice: 0, daily_insight: 0 }, permissions: ['ai_copywriting', 'ocr'] },
      { _id: 'plan_basic', name: '基础版', description: '单店日常运营，覆盖核心 AI 场景', is_default: false, sort_order: 2, status: 'active', quotas: { max_members: 3, max_materials: 2000, daily_ocr: 50, daily_copy: 50, daily_poster: 10, daily_voice: 10, daily_insight: 3 }, permissions: ['ai_copywriting', 'ocr', 'ai_poster', 'voice_input'] },
      { _id: 'plan_pro', name: '专业版', description: '活跃商家/多员工，完整 AI 营销能力', is_default: false, sort_order: 3, status: 'active', quotas: { max_members: 10, max_materials: 10000, daily_ocr: 200, daily_copy: 200, daily_poster: 50, daily_voice: 30, daily_insight: 10 }, permissions: ['ai_copywriting', 'ocr', 'ai_poster', 'voice_input', 'data_export', 'ai_insight', 'audit_flow', 'custom_prompt', 'watermark_branding'] },
      { _id: 'plan_enterprise', name: '企业版', description: '连锁/深度使用，无限制 + 高级功能', is_default: false, sort_order: 4, status: 'active', quotas: { max_members: 50, max_materials: 999999, daily_ocr: 999999, daily_copy: 999999, daily_poster: 999999, daily_voice: 999999, daily_insight: 999999 }, permissions: ['ai_copywriting', 'ocr', 'ai_poster', 'voice_input', 'data_export', 'ai_insight', 'audit_flow', 'custom_prompt', 'watermark_branding', 'custom_model'] }
    ];
    let created = 0, updated = 0;
    for (const p of DEFAULT_PLANS) {
      const exist = await db.collection('plans').where({ _id: p._id }).get();
      if (exist.data.length > 0) {
        await db.collection('plans').doc(p._id).update({ data: p });
        updated++;
      } else {
        await db.collection('plans').add({ data: p });
        created++;
      }
    }
    return _ok({ message: 'Seed complete', created, updated });
  } catch (e) { return _err(500, 'Seed failed: ' + e.message) }
}

async function getUserList(data, userId) {
  try {
    const page = Math.max(1, parseInt(data.page, 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(data.pageSize, 10) || 20));
    const offset = (page - 1) * pageSize;
    const where = {};
    if (data.role) where.role = data.role;
    if (data.shop_id) where.shop_id = data.shop_id;
    const countRes = await db.collection('users').where(where).count();
    const total = countRes.total || 0;
    const res = await db.collection('users').where(where).orderBy('created_at', 'desc').skip(offset).limit(pageSize).get();
    return _ok({ list: res.data || [], total, page, pageSize });
  } catch (e) { return _err(500, '获取用户列表失败: ' + e.message); }
}

async function adjustUserQuota(data, userId) {
  try {
    const { user_id, quotas } = data;
    if (!user_id) return _err(400, '缺少 user_id');
    if (!quotas || typeof quotas !== 'object') return _err(400, '缺少 quotas');
    const updateData = {};
    if (quotas.max_members !== undefined) updateData['quota_remaining.max_members'] = Number(quotas.max_members);
    if (quotas.max_materials !== undefined) updateData['quota_remaining.max_materials'] = Number(quotas.max_materials);
    if (quotas.daily_ocr !== undefined) updateData['quota_remaining.daily_ocr'] = Number(quotas.daily_ocr);
    if (quotas.daily_copy !== undefined) updateData['quota_remaining.daily_copy'] = Number(quotas.daily_copy);
    if (quotas.daily_poster !== undefined) updateData['quota_remaining.daily_poster'] = Number(quotas.daily_poster);
    if (quotas.daily_voice !== undefined) updateData['quota_remaining.daily_voice'] = Number(quotas.daily_voice);
    if (quotas.daily_insight !== undefined) updateData['quota_remaining.daily_insight'] = Number(quotas.daily_insight);
    updateData.updatedAt = new Date();
    await db.collection('users').doc(user_id).update({ data: updateData });
    return _ok({ message: '额度调整成功' });
  } catch (e) { return _err(500, '调整额度失败: ' + e.message); }
}

// ─── pingService ─────────────────────────────────────────────────────────────
/**
 * 健康检查：尝试对 materials 集合执行 count 查询，验证 DB 可用
 */
async function pingService() {
  try {
    const countRes = await db.collection(COL).where({ status: db.command.exists(true) }).count()
    return _ok({ pong: true, total: countRes.total || 0, ts: Date.now() })
  } catch (e) {
    // Collection may not exist yet — that is OK, DB is still reachable
    if (e.errCode === -502005 || (e.message && e.message.includes('not exist'))) {
      return _ok({ pong: true, total: 0, note: 'collection not yet created', ts: Date.now() })
    }
    return _err(500, `DB ping failed: ${e.message}`)
  }
}

// ─── createProduct ───────────────────────────────────────────────────────────
/**
 * 创建商品
 * @param {object} data
 *   name          {string}  商品名（必填）
 *   price         {number}  价格（必填）
 *   tags          {Array}   标签
 *   custom_fields {Array}   自定义字段 [{key, value}]
 *   image_url     {string}  图片 URL（云存储 fileID 或 https）
 *   image_urls    {object}  已处理的三层图片 { thumbnail, hd, original }（可选，优先使用）
 *   status        {string}  'pending' | 'active' | 'archived'
 *   relations     {object}  { pairing, substitutes, recipes }
 */
async function createProduct(data, userId, caller, shopId) {
  // 参数校验
  if (!data.name || typeof data.name !== 'string' || !data.name.trim()) {
    return _err(400, '商品名称不能为空')
  }
  const price = Number(data.price)
  if (isNaN(price) || price < 0) {
    return _err(400, '价格格式不正确')
  }

  // ── 多租户隔离：从 Token 获取 shop_id，不信任前端传入 ─────────────────────
  const finalShopId = shopId || (caller && caller.shop_id) || null
  const callerIsAdmin = (caller && caller.permissions && caller.permissions.includes('*:*:*')) || (caller && caller.role === 'admin')
  if (!finalShopId && !callerIsAdmin) {
    return _err(403, '无法确定店铺归属，请重新登录')
  }

  // ── 自动审核：读取 audit_settings，决定初始 status ─────────────────────────
  const callerPermissions = (caller && Array.isArray(caller.permissions)) ? caller.permissions : []
  const isAdmin = callerPermissions.includes('*:*:*') || (caller && caller.role === 'admin')
  let initialStatus = 'pending'
  if (isAdmin) {
    initialStatus = data.status ? (_allowedStatus(data.status) || 'published') : 'published'
  } else {
    try {
      const auditRes = await db.collection('audit_settings').limit(1).get()
      const auditCfg = (auditRes.data || [])[0]
      const auditEnabled = auditCfg ? (auditCfg.enabled !== false) : true
      initialStatus = auditEnabled ? 'pending' : 'published'
    } catch (e) {
      console.warn('[product-service] audit_settings read failed, defaulting to pending:', e.message)
      initialStatus = 'pending'
    }
  }

  // 图片 URL 安全处理：只允许云存储 fileID 或 https 链接
  const imageUrl = _sanitizeImageUrl(data.image_url)

  // ── 三层图片处理 ─────────────────────────────────────────────
  // 若前端已提供 image_urls 则直接使用；
  // 否则当 image_url 是 cloud:// fileID 时，调用 image-service 生成三层。
  let imageTiers = null

  if (data.image_urls &&
      data.image_urls.thumbnail &&
      data.image_urls.original) {
    // 前端已传入处理后的三层 URL（直接使用）
    imageTiers = {
      thumbnail: String(data.image_urls.thumbnail),
      hd:        String(data.image_urls.hd || data.image_urls.thumbnail),
      original:  String(data.image_urls.original),
    }
  } else if (imageUrl.startsWith('cloud://')) {
    // 调用 image-service 异步生成三层缩略图
    try {
      const imgRes = await cloud.callFunction({
        name: 'image-service',
        data: { action: 'processImages', data: { fileID: imageUrl, prefix: 'materials' } },
      })
      const imgResult = imgRes.result || {}
      if (imgResult.code === 0 && imgResult.data) {
        imageTiers = {
          thumbnail: imgResult.data.thumbnail,
          hd:        imgResult.data.hd,
          original:  imgResult.data.original,
        }
      } else {
        console.warn('[product-service] image-service returned error:', imgResult.message)
      }
    } catch (e) {
      // image-service 失败不阻断商品创建，只记录警告
      console.warn('[product-service] image-service call failed (non-blocking):', e.message)
    }
  }

  const payload = {
    name:          data.name.trim(),
    price,
    tags:          Array.isArray(data.tags) ? data.tags.map(String) : [],
    custom_fields: _sanitizeCustomFields(data.custom_fields),
    image_url:     imageUrl,
    // image_urls 存在时写入，否则省略该字段（保持 schema 兼容）
    ...(imageTiers ? { image_urls: imageTiers } : {}),
    status:        initialStatus,
    shop_id:       finalShopId,
    relations: {
      pairing:     Array.isArray(data.relations?.pairing)     ? data.relations.pairing     : [],
      substitutes: Array.isArray(data.relations?.substitutes) ? data.relations.substitutes : [],
      recipes:     Array.isArray(data.relations?.recipes)     ? data.relations.recipes     : [],
    },
    createdAt:     Date.now(),
    updatedAt:     Date.now(),
    createdBy:     userId,
  }

  const res = await db.collection(COL).add({ data: payload })
  console.log('[product-service] createProduct id:', res._id)
  return _ok({ _id: res._id, ...payload })
}

// ─── updateProduct ───────────────────────────────────────────────────────────
/**
 * 更新商品信息
 * @param {object} data
 *   id      {string}    单个商品 _id（与 ids 二选一）
 *   ids     {string[]}  批量更新 _id 数组（优先使用）
 *   changes {object}    要更新的字段（白名单过滤）
 */
async function updateProduct(data, userId, shopId) {
  const { changes = {} } = data

  // 支持 ids 数组批量更新，或单个 id 更新
  const ids = Array.isArray(data.ids) && data.ids.length > 0
    ? data.ids
    : data.id
      ? [data.id]
      : null

  if (!ids) return _err(400, '缺少商品 id')
  if (ids.length > 100) return _err(400, '单次最多更新 100 条')

  // 字段白名单
  const allowed  = ['name', 'price', 'tags', 'custom_fields', 'image_url', 'image_urls', 'status', 'relations', 'remark']
  const filtered = {}
  for (const k of allowed) {
    if (changes[k] !== undefined) filtered[k] = changes[k]
  }

  // 类型修正
  if (filtered.price !== undefined) {
    const p = Number(filtered.price)
    if (isNaN(p) || p < 0) return _err(400, '价格格式不正确')
    filtered.price = p
  }
  if (filtered.status !== undefined) {
    const s = _allowedStatus(filtered.status)
    if (!s) return _err(400, `无效状态：${filtered.status}`)
    filtered.status = s
  }
  if (filtered.image_url !== undefined) {
    filtered.image_url = _sanitizeImageUrl(filtered.image_url)
  }
  if (filtered.image_urls !== undefined) {
    // Validate and sanitize the image_urls sub-object
    const iu = filtered.image_urls
    if (iu && typeof iu === 'object') {
      filtered.image_urls = {
        thumbnail: _sanitizeImageUrl(iu.thumbnail || ''),
        hd:        _sanitizeImageUrl(iu.hd || iu.thumbnail || ''),
        original:  _sanitizeImageUrl(iu.original || iu.thumbnail || ''),
      }
    } else {
      delete filtered.image_urls  // reject invalid shape
    }
  }
  if (filtered.custom_fields !== undefined) {
    filtered.custom_fields = _sanitizeCustomFields(filtered.custom_fields)
  }

  if (Object.keys(filtered).length === 0) {
    return _err(400, '没有可更新的字段')
  }

  filtered.updatedAt = Date.now()
  filtered.updatedBy = userId

  // Shop isolation: only update materials belonging to this shop
  const shopFilter = shopId ? { shop_id: shopId } : {}

  // 单条更新
  if (ids.length === 1) {
    if (shopId) {
      const query = db.collection(COL).where({ _id: ids[0], shop_id: shopId })
      const existing = await query.get()
      if (!existing.data || existing.data.length === 0) {
        return _err(404, '商品不存在或无权限访问')
      }
    }
    await db.collection(COL).doc(ids[0]).update({ data: filtered })
    return _ok({ id: ids[0], updated: filtered })
  }

  // 批量更新：逐条执行（CloudBase 不支持多 doc 批量 update）
  let success = 0, fail = 0
  for (const id of ids) {
    try {
      if (shopId) {
        const query = db.collection(COL).where({ _id: id, shop_id: shopId })
        const existing = await query.get()
        if (!existing.data || existing.data.length === 0) {
          fail++
          continue
        }
      }
      await db.collection(COL).doc(id).update({ data: filtered })
      success++
    } catch (e) {
      console.error('[product-service] updateProduct id:', id, e)
      fail++
    }
  }
  return _ok({ ids, success, fail, total: ids.length, updated: filtered })
}

// ─── deleteProduct ───────────────────────────────────────────────────────────
/**
 * 软删除商品（将 status 设为 'deleted'，保留数据可恢复）
 * @param {object} data
 *   id     {string}          单个 id
 *   ids    {string[]}        批量 id 数组（优先使用）
 *   hard   {boolean}         true = 物理删除（需 admin 角色）
 */
async function deleteProduct(data, userId, shopId) {
  const ids = Array.isArray(data.ids) && data.ids.length > 0
    ? data.ids
    : data.id
      ? [data.id]
      : null

  if (!ids) return _err(400, '缺少商品 id')
  if (ids.length > 100) return _err(400, '单次最多删除 100 条')

  const isHard = data.hard === true

  // 硬删除需要 admin 权限（此处通过 openid 白名单或 DB 记录判断，MVP 阶段仅允许软删除）
  if (isHard) {
    return _err(403, '物理删除需要管理员权限，当前版本仅支持软删除')
  }

  let success = 0, fail = 0
  for (const id of ids) {
    try {
      if (shopId) {
        const query = db.collection(COL).where({ _id: id, shop_id: shopId })
        const existing = await query.get()
        if (!existing.data || existing.data.length === 0) {
          fail++
          continue
        }
      }
      await db.collection(COL).doc(id).update({
        data: { status: 'deleted', deletedAt: Date.now(), deletedBy: userId }
      })
      success++
    } catch (e) {
      console.error('[product-service] deleteProduct id:', id, e)
      fail++
    }
  }

  return _ok({ success, fail, total: ids.length })
}

// ─── listProducts ─────────────────────────────────────────────────────────────
/**
 * 分页查询商品
 * @param {object} data
 *   page      {number}  页码（从 1 开始，默认 1）
 *   pageSize  {number}  每页条数（默认 20，最大 100）
 *   status    {string}  按状态筛选（不传则排除 'deleted'）
 *   keyword   {string}  按名称模糊搜索（CloudBase 正则查询）
 *   sortBy    {string}  排序字段（createdAt / price / name，默认 createdAt）
 *   sortOrder {string}  'asc' | 'desc'（默认 desc）
 *   tags      {string[]} 按标签筛选（精确匹配任一）
 */
async function listProducts(data, userId, caller, shopId) {
  const page      = Math.max(1, parseInt(data.page, 10) || 1)
  const pageSize  = Math.min(100, Math.max(1, parseInt(data.pageSize, 10) || 20))
  const offset    = (page - 1) * pageSize
  const sortBy    = ['createdAt', 'price', 'name', 'updatedAt'].includes(data.sortBy)
    ? data.sortBy : 'createdAt'
  const sortOrder = data.sortOrder === 'asc' ? 'asc' : 'desc'

  // Build where clause
  const where = {}

  // ── 多租户隔离：强制按 shop_id 过滤，绝不返回其他店铺的数据 ──────────────
  const callerShopId = shopId || (caller && caller.shop_id) || null
  if (callerShopId) {
    where.shop_id = callerShopId
  }

  // Status filter — default excludes soft-deleted
  if (data.status && _allowedStatus(data.status)) {
    where.status = data.status
  } else {
    where.status = _.neq('deleted')
  }

  // Tag filter (any match)
  if (Array.isArray(data.tags) && data.tags.length > 0) {
    where.tags = _.in(data.tags)
  }

  // Keyword search via regex on name field
  if (data.keyword && typeof data.keyword === 'string') {
    const kw = data.keyword.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    if (kw) where.name = db.RegExp({ regexp: kw, options: 'i' })
  }

  // Count total (CloudBase count API)
  let total = 0
  try {
    const countRes = await db.collection(COL).where(where).count()
    total = countRes.total
  } catch (e) {
    // Collection may not exist yet when the app is first deployed
    if (e.errCode === -502005 || (e.message && e.message.includes('not exist'))) {
      console.warn('[product-service] collection not yet created, returning empty list')
      return _ok({ list: [], total: 0, page, pageSize, hasMore: false })
    }
    console.warn('[product-service] count error:', e)
  }

  // Build field projection based on caller permissions
  const permissions = (caller && Array.isArray(caller.permissions)) ? caller.permissions : []
  const projection = _buildProjection(permissions)

  // Fetch page
  let res
  try {
    let query = db.collection(COL)
      .where(where)
      .orderBy(sortBy, sortOrder)
      .skip(offset)
      .limit(pageSize)
    if (projection && Object.keys(projection).length > 0) {
      query = query.field(projection)
    }
    res = await query.get()
  } catch (e) {
    if (e.errCode === -502005 || (e.message && e.message.includes('not exist'))) {
      console.warn('[product-service] collection not yet created, returning empty list')
      return _ok({ list: [], total: 0, page, pageSize, hasMore: false })
    }
    throw e
  }

  return _ok({
    list:     res.data || [],
    total,
    page,
    pageSize,
    hasMore:  offset + pageSize < total,
  })
}

// ─── exportData ──────────────────────────────────────────────────────────────
/**
 * 服务端导出 CSV（避免前端 OOM 问题）
 * 采用分批读取 → 流式拼接 → 返回 CSV 字符串
 * @param {object} data
 *   status   {string}  状态筛选
 *   tags     {string[]}
 *   fields   {string[]} 要导出的字段列表（默认全部）
 */
async function exportData(data, userId, shopId) {
  const DEFAULT_FIELDS = ['name', 'price', 'tags', 'status', 'createdAt', 'image_url', 'remark']
  const fields = (Array.isArray(data.fields) && data.fields.length > 0)
    ? data.fields : DEFAULT_FIELDS

  const FIELD_LABELS = {
    name: '商品名称', price: '价格（元）', tags: '标签', status: '状态',
    createdAt: '创建时间', image_url: '图片URL', remark: '备注',
  }

  // Build where
  const where = {}
  if (data.status && _allowedStatus(data.status)) {
    where.status = data.status
  } else {
    where.status = _.neq('deleted')
  }
  if (Array.isArray(data.tags) && data.tags.length > 0) {
    where.tags = _.in(data.tags)
  }

  // Batch fetch (CloudBase max 100/query × 10 batches = 1000 records max)
  const MAX_BATCHES = 10
  const BATCH_SIZE  = 100
  let allData       = []

  for (let i = 0; i < MAX_BATCHES; i++) {
    const res = await db.collection(COL)
      .where(where)
      .orderBy('createdAt', 'desc')
      .skip(i * BATCH_SIZE)
      .limit(BATCH_SIZE)
      .get()

    const rows = res.data || []
    allData = allData.concat(rows)

    if (rows.length < BATCH_SIZE) break  // no more data
  }

  if (allData.length === 0) {
    return _ok({ csv: '', count: 0, message: '无符合条件的商品' })
  }

  // Build CSV
  const STATUS_MAP = { pending: '待上架', active: '在售', archived: '停售', deleted: '已删除' }

  const header = fields.map(f => FIELD_LABELS[f] || f).join(',')
  const rows   = allData.map(item => {
    return fields.map(f => {
      let val = item[f]
      if (f === 'tags') val = Array.isArray(val) ? val.join('|') : (val || '')
      else if (f === 'status') val = STATUS_MAP[val] || val || ''
      else if (f === 'createdAt') val = val ? new Date(val).toLocaleString('zh-CN') : ''
      else if (f === 'price') val = Number(val || 0).toFixed(2)
      else val = val !== undefined && val !== null ? String(val) : ''

      // CSV escape: wrap in quotes if contains comma/newline/quote
      if (/[,"\n\r]/.test(val)) val = `"${val.replace(/"/g, '""')}"`
      return val
    }).join(',')
  })

  const csv = '\uFEFF' + [header, ...rows].join('\n')  // BOM for Excel UTF-8
  return _ok({ csv, count: allData.length })
}

// ─── getQuotaList ─────────────────────────────────────────────────────────────
async function getQuotaList(data, userId) {
  try {
    const where = {}
    if (data.name) {
      // Search by username or shop_id (regex)
      const kw = data.name.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      where.$or = [
        { username: db.RegExp({ regexp: kw, options: 'i' }) },
        { shop_id: db.RegExp({ regexp: kw, options: 'i' }) }
      ]
    }
    if (data.status) where.status = data.status

    const res = await db.collection('users').where(where).limit(100).get()
    const users = res.data || []

    // Fetch usage stats from ai_usage collection
    // ai_usage docs have format: { _id: "userId_type_date", count: N, type: "copy" | "poster" }
    // We need to aggregate total used for each user.
    // Since aggregation is expensive, we'll do a simplified lookup or just return totals if usage isn't tracked per user in a separate table.
    // For now, we assume users table might track used counts, OR we calculate from ai_usage.
    // Let's try to sum up from ai_usage for accuracy.

    const list = []
    for (const u of users) {
      // Get copy usage
      const copyRes = await db.collection('ai_usage')
        .where({ userId: u._id, type: 'copy' })
        .field({ count: 1 })
        .get()
      const copyUsed = copyRes.data.reduce((sum, item) => sum + (item.count || 0), 0)

      // Get poster usage (assuming type 'poster' exists, or we track it differently)
      // Note: current ai-service tracks 'ocr' and 'copy'. It doesn't seem to track 'poster' usage explicitly in ai_usage yet.
      // We'll default posterUsed to 0 for now.
      const posterUsed = 0

      list.push({
        id: u._id,
        name: u.username || u.shop_id || '未知用户',
        copywritingUsed: copyUsed,
        copywritingTotal: u.copywritingTotal || 0,
        posterUsed: posterUsed,
        posterTotal: u.posterTotal || 0,
        status: u.status || 'active',
      })
    }
    return _ok({ list, total: list.length })
  } catch (e) {
    return _err(500, e.message || '查询配额失败')
  }
}

// ─── getMyQuota ───────────────────────────────────────────────────────────────
/**
 * 查询当前登录用户的配额信息
 * 返回 { remaining, total, expiryDate, role } 供小程序端使用
 */
async function getMyQuota(data, userId, caller) {
  try {
    const userRes = await db.collection('users').doc(userId).get()
    const user = userRes.data || {}

    const copywritingTotal = user.copywritingTotal || 0
    const posterTotal      = user.posterTotal      || 0

    // 计算已用量（从 ai_usage 汇总）
    const copyRes = await db.collection('ai_usage')
      .where({ userId, type: 'copy' })
      .field({ count: 1 })
      .get()
    const copyUsed = (copyRes.data || []).reduce((sum, item) => sum + (item.count || 0), 0)

    const ocrRes = await db.collection('ai_usage')
      .where({ userId, type: 'ocr' })
      .field({ count: 1 })
      .get()
    const ocrUsed = (ocrRes.data || []).reduce((sum, item) => sum + (item.count || 0), 0)

    // 行业访问权限
    let industries = ['通用']
    try {
      const tenantId = caller.shop_id || userId
      const accessRes = await db.collection('tenant_industry_access')
        .where({ tenantId })
        .limit(1)
        .get()
      const access = (accessRes.data || [])[0]
      if (access && Array.isArray(access.industries)) {
        industries = access.industries
      }
    } catch (e) {
      console.warn('[product-service] getMyQuota tenant_industry_access error:', e.message)
    }

    const remaining = Math.max(0, copywritingTotal - copyUsed)

    // 额度告警：使用量超过80%时触发
    if (copywritingTotal > 0) {
      const usageRate = copyUsed / copywritingTotal
      const lastWarnKey = 'quota_warn_sent_at'
      const lastWarnTime = user[lastWarnKey] || 0
      if (usageRate >= 0.8 && (Date.now() - lastWarnTime > 24 * 60 * 60 * 1000)) {
        try {
          await _sendNotification(userId, 'quota_warn',
            '额度即将用完',
            '您的素材额度已使用 ' + Math.round(usageRate * 100) + '%，剩余 ' + remaining + ' 次。请及时续费，以免影响正常使用。',
            { used: copyUsed, total: copywritingTotal, remaining, usageRate: Math.round(usageRate * 100) }
          )
          await db.collection('users').doc(userId).update({ data: { [lastWarnKey]: Date.now() } })
        } catch (e) { console.warn('[product-service] quota warn failed:', e.message) }
      }
    }

    return _ok({
      remaining,
      total:        copywritingTotal,
      copyUsed,
      ocrUsed,
      posterTotal,
      expiryDate:   user.plan_expiry || null,
      role:         user.role || (caller && caller.role) || 'employee',
      industries,
    })
  } catch (e) {
    return _err(500, e.message || '查询配额失败')
  }
}

// ─── updateAuditStatus ────────────────────────────────────────────────────────
/**
 * Web Admin 专用：更新素材/图片的审核状态
 * @param {object} data
 *   id      {string}  素材 _id
 *   status  {string}  'approved' | 'rejected' | 'pending' | 'published'
 *   remark  {string}  审核备注（可选）
 */
async function updateAuditStatus(data, userId, caller) {
  try {
    const callerPermissions = (caller && Array.isArray(caller.permissions)) ? caller.permissions : []
    const isAdmin = callerPermissions.includes('*:*:*') || (caller && (caller.role === 'admin' || caller.role === 'shop_admin'))
    if (!isAdmin) {
      return _err(403, '仅管理员可操作审核状态')
    }
    if (!data.id) return _err(400, '缺少素材 id')
    const allowedStatuses = ['pending', 'approved', 'rejected', 'published', 'active', 'archived']
    if (!data.status || !allowedStatuses.includes(data.status)) {
      return _err(400, `无效审核状态：${data.status}`)
    }
    const update = {
      status:      data.status,
      auditBy:     userId,
      auditAt:     Date.now(),
      updatedAt:   Date.now(),
      updatedBy:   userId,
    }
    if (data.remark) update.auditRemark = String(data.remark).slice(0, 200)
    await db.collection(COL).doc(data.id).update({ data: update })

    // 审核结果通知：通知素材创建者
    try {
      const matRes = await db.collection(COL).doc(data.id).get()
      const material = matRes.data
      if (material && material.createdBy) {
        const statusMap = { approved: '审核通过', rejected: '审核未通过', published: '已上架', active: '已上架', pending: '待审核', archived: '已归档' }
        const statusText = statusMap[data.status] || '审核状态已更新'
        let notifContent = '您的素材「' + (material.name || data.id) + '」' + statusText
        if (data.remark) notifContent += '。备注：' + data.remark
        await _sendNotification(material.createdBy, 'audit_result', statusText, notifContent, { materialId: data.id, newStatus: data.status, remark: data.remark })
      }
    } catch (e) { console.warn('[product-service] audit notif failed:', e.message) }

    return _ok({ id: data.id, status: data.status })
  } catch (e) {
    return _err(500, e.message || '更新审核状态失败')
  }
}

// ─── adjustQuota ──────────────────────────────────────────────────────────────
async function adjustQuota(data, userId) {
  try {
    const targetId = data.id || data.userId || data.shopId
    if (!targetId) return _err(400, '缺少 userId 或 shopId')
    const update = {}
    if (data.copywritingTotal !== undefined) update.copywritingTotal = Number(data.copywritingTotal)
    if (data.posterTotal !== undefined) update.posterTotal = Number(data.posterTotal)
    if (Object.keys(update).length === 0) return _err(400, '无可更新字段')
    update.updatedAt = Date.now()
    await db.collection('users').doc(targetId).update({ data: update })
    return _ok({ id: targetId, updated: update })
  } catch (e) {
    return _err(500, e.message || '调整配额失败')
  }
}

// ─── getPosterList ────────────────────────────────────────────────────────────
async function getPosterList(data, userId) {
  try {
    const page     = Math.max(1, parseInt(data.page, 10) || 1)
    const pageSize = Math.min(100, Math.max(1, parseInt(data.pageSize, 10) || 20))
    const offset   = (page - 1) * pageSize
    const where    = { type: 'poster' }
    if (data.status) where.status = data.status
    const countRes = await db.collection(COL).where(where).count()
    const total    = countRes.total || 0
    const res      = await db.collection(COL).where(where).orderBy('createdAt', 'desc').skip(offset).limit(pageSize).get()
    return _ok({ list: res.data || [], total, page, pageSize, hasMore: offset + pageSize < total })
  } catch (e) {
    return _err(500, e.message || '查询海报列表失败')
  }
}

// ─── exportPosters ────────────────────────────────────────────────────────────
async function exportPosters(data, userId) {
  try {
    const ids = Array.isArray(data.ids) ? data.ids : []
    if (ids.length === 0) return _err(400, '缺少 ids')
    const items = []
    for (const id of ids) {
      try {
        const res = await db.collection(COL).doc(id).get()
        if (res.data) items.push(res.data)
      } catch (e) {
        console.warn('[product-service] exportPosters: missing id', id)
      }
    }
    return _ok({ items, count: items.length, note: '请前端生成 ZIP/PDF' })
  } catch (e) {
    return _err(500, e.message || '导出海报失败')
  }
}

// ─── getModelConfig ───────────────────────────────────────────────────────────
async function getModelConfig(data, userId) {
  try {
    const res = await db.collection('ai_config').limit(1).get()
    const cfg = (res.data || [])[0] || {}
    return _ok(cfg)
  } catch (e) {
    return _err(500, e.message || '读取模型配置失败')
  }
}

// ─── updateModelConfig ────────────────────────────────────────────────────────
async function updateModelConfig(data, userId) {
  try {
    // Accept both old style (provider, modelName) and new style (copywritingModel, posterModel)
    const allowed = ['provider', 'modelName', 'apiKey', 'maxTokens', 'temperature', 'copywritingModel', 'posterModel']
    const update  = {}
    for (const k of allowed) {
      if (data[k] !== undefined) update[k] = data[k]
    }
    if (Object.keys(update).length === 0) return _err(400, '无可更新字段')
    update.updatedAt = Date.now()
    update.updatedBy = userId
    const existing = await db.collection('ai_config').limit(1).get()
    if (existing.data && existing.data.length > 0) {
      await db.collection('ai_config').doc(existing.data[0]._id).update({ data: update })
    } else {
      await db.collection('ai_config').add({ data: update })
    }
    const { apiKey, ...safe } = update
    return _ok(safe)
  } catch (e) {
    return _err(500, e.message || '更新模型配置失败')
  }
}

// ─── getPendingOrders ─────────────────────────────────────────────────────────
async function getPendingOrders(data, userId) {
  try {
    const page     = Math.max(1, parseInt(data.page, 10) || 1)
    const pageSize = Math.min(100, Math.max(1, parseInt(data.pageSize, 10) || 20))
    const offset   = (page - 1) * pageSize
    const where    = {}
    if (data.status) where.status = data.status
    if (data.shopId) where.shop_id = data.shopId
    const countRes = await db.collection('pending_orders').where(where).count()
    const total    = countRes.total || 0
    const res      = await db.collection('pending_orders').where(where).orderBy('createdAt', 'desc').skip(offset).limit(pageSize).get()
    return _ok({ list: res.data || [], total, page, pageSize, hasMore: offset + pageSize < total })
  } catch (e) {
    return _err(500, e.message || '查询待处理订单失败')
  }
}

// ─── processOrder ─────────────────────────────────────────────────────────────
async function processOrder(data, userId) {
  try {
    const { orderId, action: orderAction, remark } = data
    if (!orderId) return _err(400, '缺少 orderId')
    const VALID_ACTIONS = ['approve', 'reject', 'process']
    if (!VALID_ACTIONS.includes(orderAction)) return _err(400, `无效 action: ${orderAction}`)
    const update = {
      status:      orderAction,
      processedAt: Date.now(),
      processedBy: userId,
    }
    if (remark) update.remark = String(remark).slice(0, 200)
    await db.collection('pending_orders').doc(orderId).update({ data: update })
    return _ok({ orderId, status: orderAction })
  } catch (e) {
    return _err(500, e.message || '处理订单失败')
  }
}

// ─── batchImportOrders ────────────────────────────────────────────────────────
async function batchImportOrders(data, userId) {
  try {
    const orders = Array.isArray(data.orders) ? data.orders : []
    if (orders.length === 0) return _err(400, '缺少 orders 数组')
    if (orders.length > 200) return _err(400, '单次最多导入 200 条')
    let success = 0, fail = 0
    for (const order of orders) {
      try {
        await db.collection('pending_orders').add({
          data: { ...order, createdAt: Date.now(), createdBy: userId, status: order.status || 'pending' }
        })
        success++
      } catch (e) {
        console.error('[product-service] batchImportOrders item error:', e)
        fail++
      }
    }
    return _ok({ success, fail, total: orders.length })
  } catch (e) {
    return _err(500, e.message || '批量导入订单失败')
  }
}

// ─── getDashboardStats ────────────────────────────────────────────────────────
async function getDashboardStats(data, userId, caller) {
  try {
    const permissions = (caller && Array.isArray(caller.permissions)) ? caller.permissions : []
    const isAdmin = permissions.includes('*:*:*')
    const canViewRevenue = isAdmin || permissions.includes('material:view_field:revenue')

    const [matCount, pendingCount, activeCount, archivedCount, orderCount] = await Promise.all([
      db.collection(COL).where({ status: _.neq('deleted') }).count(),
      db.collection(COL).where({ status: 'pending' }).count(),
      db.collection(COL).where({ status: 'active' }).count(),
      db.collection(COL).where({ status: 'archived' }).count(),
      db.collection('pending_orders').where({}).count().catch(() => ({ total: 0 })),
    ])
    const stats = {
      totalMaterials:    matCount.total || 0,
      pendingMaterials:  pendingCount.total || 0,
      activeMaterials:   activeCount.total || 0,
      archivedMaterials: archivedCount.total || 0,
      totalOrders:       orderCount.total || 0,
      totalRevenue:      canViewRevenue ? (data.totalRevenue || 0) : '****',
      totalCost:         canViewRevenue ? (data.totalCost || 0)    : '****',
    }
    return _ok(stats)
  } catch (e) {
    return _err(500, e.message || '获取看板统计失败')
  }
}

// ─── getDashboardTrends ───────────────────────────────────────────────────────
async function getDashboardTrends(data, userId) {
  try {
    const days = Math.min(30, Math.max(1, parseInt(data && data.days) || 7))
    const since = Date.now() - days * 24 * 60 * 60 * 1000
    const prevSince = Date.now() - days * 2 * 24 * 60 * 60 * 1000

    // Current period data
    const currentRes = await db.collection(COL)
      .where({ createdAt: _.gte(since), status: _.neq('deleted') })
      .orderBy('createdAt', 'asc')
      .limit(1000)
      .get()

    // Previous period data for comparison
    const prevRes = await db.collection(COL)
      .where({ createdAt: _.gte(prevSince).and(_.lt(since)), status: _.neq('deleted') })
      .orderBy('createdAt', 'asc')
      .limit(1000)
      .get()

    // Bucket by day
    const currentBuckets = {}
    const prevBuckets = {}

    for (const item of (currentRes.data || [])) {
      const d = new Date(item.createdAt)
      const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
      currentBuckets[key] = (currentBuckets[key] || 0) + 1
    }

    for (const item of (prevRes.data || [])) {
      const d = new Date(item.createdAt)
      const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
      prevBuckets[key] = (prevBuckets[key] || 0) + 1
    }

    // Build trends array with comparison
    const dates = Object.keys(currentBuckets).sort()
    const trends = dates.map(date => {
      const current = currentBuckets[date] || 0
      const prev = prevBuckets[date] || 0
      const change = prev > 0 ? ((current - prev) / prev * 100).toFixed(1) : 0
      return { date, count: current, prevCount: prev, change: parseFloat(change) }
    })

    // Calculate overall metrics
    const totalCurrent = Object.values(currentBuckets).reduce((a, b) => a + b, 0)
    const totalPrev = Object.values(prevBuckets).reduce((a, b) => a + b, 0)
    const overallChange = totalPrev > 0 ? ((totalCurrent - totalPrev) / totalPrev * 100).toFixed(1) : 0

    return _ok({
      trends,
      days,
      totalCurrent,
      totalPrev,
      overallChange: parseFloat(overallChange),
      trend: overallChange > 0 ? 'up' : overallChange < 0 ? 'down' : 'flat'
    })
  } catch (e) {
    return _err(500, e.message || 'Failed to get trends')
  }
}


async function getDashboardCategories(data, userId) {
  try {
    const res = await db.collection(COL)
      .where({ status: _.neq('deleted') })
      .limit(1000)
      .get()
    const tagMap = {}
    for (const item of (res.data || [])) {
      const tags = Array.isArray(item.tags) ? item.tags : []
      if (tags.length === 0) {
        tagMap['未分类'] = (tagMap['未分类'] || 0) + 1
      } else {
        for (const tag of tags.slice(0, 3)) {
          tagMap[tag] = (tagMap[tag] || 0) + 1
        }
      }
    }
    const categories = Object.entries(tagMap)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 20)
    return _ok({ categories })
  } catch (e) {
    return _err(500, e.message || '获取分类数据失败')
  }
}

// ─── getRecentOrders ──────────────────────────────────────────────────────────
async function getRecentOrders(data, userId) {
  try {
    const limit = Math.min(50, Math.max(1, parseInt(data.limit, 10) || 10))
    const res   = await db.collection('pending_orders')
      .orderBy('createdAt', 'desc')
      .limit(limit)
      .get()
    return _ok({ list: res.data || [], count: (res.data || []).length })
  } catch (e) {
    return _err(500, e.message || '获取最近订单失败')
  }
}

// ─── getRealTimeQuota ─────────────────────────────────────────────────────────
/**
 * 实时查询当前用户的配额使用情况（used / limit）
 * 从 users 集合读取 limit 字段，从 ai_usage 集合汇总 used。
 * @param {object} data  (unused, quota is always for the calling user)
 * @param {string} userId
 * @returns {{ copyUsed, copyLimit, ocrUsed, ocrLimit }}
 */
async function getRealTimeQuota(data, userId) {
  try {
    const userRes = await db.collection('users').doc(userId).get()
    const user = userRes.data || {}

    const copyLimit = user.copywritingTotal || 0
    const ocrLimit  = user.ocrTotal         || 0

    const [copyRes, ocrRes] = await Promise.all([
      db.collection('ai_usage').where({ userId, type: 'copy' }).field({ count: 1 }).get(),
      db.collection('ai_usage').where({ userId, type: 'ocr'  }).field({ count: 1 }).get(),
    ])

    const copyUsed = (copyRes.data || []).reduce((sum, item) => sum + (item.count || 0), 0)
    const ocrUsed  = (ocrRes.data  || []).reduce((sum, item) => sum + (item.count || 0), 0)

    return _ok({ copyUsed, copyLimit, ocrUsed, ocrLimit })
  } catch (e) {
    return _err(500, e.message || '查询实时配额失败')
  }
}

// ─── submitForAudit ───────────────────────────────────────────────────────────
/**
 * 提交素材进入审核流程：将素材以 status='pending' 写入 materials 集合。
 * 与 createProduct 不同，此接口强制 status='pending'，不受 audit_settings 影响，
 * 适用于需要显式触发审核的场景（如二次提审、批量提交等）。
 *
 * @param {object} data
 *   name          {string}  商品名（必填）
 *   price         {number}  价格
 *   tags          {Array}   标签
 *   custom_fields {Array}   自定义字段 [{key, value}]
 *   image_url     {string}  图片 URL
 *   relations     {object}  图谱关联 { pairing, substitutes, recipes }
 *   id            {string}  若传入则更新已有素材（仅限当前用户创建的）
 * @param {string} userId
 * @returns {{ _id: string, status: 'pending' }}
 */
async function submitForAudit(data, userId, shopId) {
  try {
    if (!data.name || typeof data.name !== 'string' || !data.name.trim()) {
      return _err(400, '商品名称不能为空')
    }

    const price = Number(data.price)
    if (isNaN(price) || price < 0) {
      return _err(400, '价格格式不正确')
    }

    const imageUrl = _sanitizeImageUrl(data.image_url)

    const payload = {
      name:          data.name.trim(),
      price,
      tags:          Array.isArray(data.tags) ? data.tags.map(String) : [],
      custom_fields: _sanitizeCustomFields(data.custom_fields),
      image_url:     imageUrl,
      status:        'pending',
      relations: {
        pairing:     Array.isArray(data.relations?.pairing)     ? data.relations.pairing     : [],
        substitutes: Array.isArray(data.relations?.substitutes) ? data.relations.substitutes : [],
        recipes:     Array.isArray(data.relations?.recipes)     ? data.relations.recipes     : [],
      },
      updatedAt: Date.now(),
      updatedBy: userId,
    }

    if (data.id) {
      await db.collection(COL).doc(data.id).update({ data: payload })
      return _ok({ _id: data.id, status: 'pending' })
    }

    payload.createdAt = Date.now()
    payload.createdBy = userId
    const res = await db.collection(COL).add({ data: payload })
    console.log('[product-service] submitForAudit id:', res._id)
    return _ok({ _id: res._id, status: 'pending' })
  } catch (e) {
    return _err(500, e.message || '提交审核失败')
  }
}

// ─── Notification helper ─────────────────────────────────────────────────────
async function _sendNotification(userId, type, title, content, extra = {}) {
  try {
    await cloud.callFunction({
      name: 'notification-service',
      data: { action: 'sendNotification', data: { userId, type, title, content, extra } },
    })
  } catch (e) { console.warn('[notification] send failed:', e.message) }
}

async function _broadcastNotification(type, title, content, extra = {}) {
  try {
    const userRes = await db.collection('users').field({ _id: 1, role: 1 }).get()
    for (const user of (userRes.data || [])) {
      await _sendNotification(user._id, type, title, content, extra)
    }
  } catch (e) { console.warn('[notification] broadcast failed:', e.message) }
}

// ─── createAnnouncement ───────────────────────────────────────────────────────
async function createAnnouncement(data, userId) {
  try {
    const { title, content, visibility = 'all', sendPush = false } = data
    if (!title || !title.trim()) return _err(400, '公告标题不能为空')
    if (!content || !content.trim()) return _err(400, '公告内容不能为空')
    const payload = {
      title: title.trim().slice(0, 100),
      content: content.trim().slice(0, 2000),
      visibility,
      author: userId || 'system',
      publishedAt: Date.now(),
      createdAt: Date.now(),
    }
    const res = await db.collection('announcements').add({ data: payload })
    payload._id = res._id
    if (sendPush) {
      if (visibility === 'all') {
        await _broadcastNotification('announcement', title, content, { announcementId: res._id })
      } else if (visibility === 'boss') {
        const bossRes = await db.collection('users').where({ role: 'boss' }).field({ _id: 1 }).get()
        for (const user of (bossRes.data || [])) {
          await _sendNotification(user._id, 'announcement', title, content, { announcementId: res._id })
        }
      }
    }
    return _ok({ _id: res._id, ...payload })
  } catch (e) { return _err(500, e.message || '发布公告失败') }
}

// ─── Shared helpers ───────────────────────────────────────────────────────────
function _ok(data) { return { code: 0, data } }
function _err(code, message) { return { code, message } }

function _allowedStatus(s) {
  const VALID = ['pending', 'active', 'archived', 'deleted', 'approved', 'rejected', 'published']
  return VALID.includes(s) ? s : null
}

function _sanitizeImageUrl(url) {
  if (!url) return ''
  const s = String(url).trim()
  // Allow cloud:// fileIDs and https URLs only
  if (s.startsWith('cloud://') || s.startsWith('https://')) return s
  return ''  // reject http or other schemes
}

function _sanitizeCustomFields(cf) {
  if (!Array.isArray(cf)) return []
  return cf
    .filter(f => f && typeof f.key === 'string' && typeof f.value === 'string')
    .slice(0, 20)  // max 20 custom fields
    .map(f => ({ key: f.key.trim().slice(0, 30), value: f.value.trim().slice(0, 100) }))
}

// ─── RBAC: getRoleList ────────────────────────────────────────────────────────
async function getRoleList(data, userId) {
  try {
    const res = await db.collection('roles').orderBy('createdAt', 'asc').limit(100).get()
    return _ok({ list: res.data || [], total: (res.data || []).length })
  } catch (e) {
    return _err(500, e.message || '查询角色列表失败')
  }
}

// ─── RBAC: createRole ─────────────────────────────────────────────────────────
async function createRole(data, userId) {
  try {
    if (!data.name || !data.name.trim()) return _err(400, '角色名称不能为空')
    const payload = {
      name:        data.name.trim().slice(0, 50),
      description: String(data.description || '').slice(0, 200),
      permissions: data.permissions || { modules: {} },
      dataScope:   ['all', 'self', 'shops'].includes(data.dataScope) ? data.dataScope : 'self',
      shopIds:     Array.isArray(data.shopIds) ? data.shopIds : [],
      isBuiltIn:   false,
      createdAt:   Date.now(),
      updatedAt:   Date.now(),
      createdBy:   userId,
    }
    const res = await db.collection('roles').add({ data: payload })
    return _ok({ _id: res._id, ...payload })
  } catch (e) {
    return _err(500, e.message || '创建角色失败')
  }
}

// ─── RBAC: updateRole ─────────────────────────────────────────────────────────
async function updateRole(data, userId) {
  try {
    if (!data.id) return _err(400, '缺少角色 id')
    const allowed = ['name', 'description', 'permissions', 'dataScope', 'shopIds']
    const update  = {}
    for (const k of allowed) {
      if (data[k] !== undefined) update[k] = data[k]
    }
    if (Object.keys(update).length === 0) return _err(400, '无可更新字段')
    if (update.dataScope && !['all', 'self', 'shops'].includes(update.dataScope)) {
      return _err(400, `无效 dataScope: ${update.dataScope}`)
    }
    update.updatedAt = Date.now()
    update.updatedBy = userId
    await db.collection('roles').doc(data.id).update({ data: update })
    return _ok({ id: data.id, updated: update })
  } catch (e) {
    return _err(500, e.message || '更新角色失败')
  }
}

// ─── RBAC: deleteRole ─────────────────────────────────────────────────────────
const BUILT_IN_ROLE_NAMES = ['admin', 'shop_admin', 'employee']

async function deleteRole(data, userId) {
  try {
    if (!data.id) return _err(400, '缺少角色 id')
    const roleRes = await db.collection('roles').doc(data.id).get()
    const role    = roleRes.data
    if (!role) return _err(404, '角色不存在')
    if (role.isBuiltIn || BUILT_IN_ROLE_NAMES.includes(role.name)) {
      return _err(403, '内置角色不允许删除')
    }
    await db.collection('roles').doc(data.id).remove()
    return _ok({ id: data.id, deleted: true })
  } catch (e) {
    return _err(500, e.message || '删除角色失败')
  }
}

// ─── RBAC: getRolePermissions ─────────────────────────────────────────────────
async function getRolePermissions(data, userId) {
  try {
    const roleName = data.roleName
    if (!roleName) return _err(400, '缺少 roleName')
    const res = await db.collection('roles').where({ name: roleName }).limit(1).get()
    const role = (res.data || [])[0]
    if (!role) return _err(404, `角色不存在: ${roleName}`)
    return _ok({ roleName, permissions: role.permissions || { modules: {} }, dataScope: role.dataScope })
  } catch (e) {
    return _err(500, e.message || '查询角色权限失败')
  }
}

// ─── createAuditLog ───────────────────────────────────────────────────────────
async function createAuditLog(event, userId) {
  try {
    const { data = {} } = event
    const payload = {
      userId:    data.userId    || userId,
      action:    String(data.action  || '').slice(0, 100),
      target:    String(data.target  || '').slice(0, 200),
      detail:    data.detail   || null,
      ip:        String(data.ip      || '').slice(0, 64),
      timestamp: Date.now(),
    }
    const res = await db.collection('audit_logs').add({ data: payload })
    return _ok({ _id: res._id, ...payload })
  } catch (e) {
    return _err(500, e.message || '写入审计日志失败')
  }
}

// ─── getAuditLogs ─────────────────────────────────────────────────────────────
async function getAuditLogs(data, userId) {
  try {
    const skip   = Math.max(0, parseInt(data.skip,  10) || 0)
    const limit  = Math.min(100, Math.max(1, parseInt(data.limit, 10) || 20))
    const where  = {}
    if (data.userId) where.userId = data.userId
    if (data.action) where.action = data.action

    const countRes = await db.collection('audit_logs').where(where).count()
    const total    = countRes.total || 0
    const res      = await db.collection('audit_logs')
      .where(where)
      .orderBy('timestamp', 'desc')
      .skip(skip)
      .limit(limit)
      .get()
    return _ok({ list: res.data || [], total, skip, limit })
  } catch (e) {
    return _err(500, e.message || '查询审计日志失败')
  }
}

// ─── Material Category Management ─────────────────────────────────────────────
const COL_CATEGORIES = 'material_categories'

async function listCategories(data, userId) {
  try {
    const res = await db.collection(COL_CATEGORIES)
      .orderBy('sort', 'asc')
      .orderBy('createdAt', 'desc')
      .limit(1000)
      .get()
    return _ok({ list: res.data || [], total: (res.data || []).length })
  } catch (e) {
    if (e.errCode === -502005 || (e.message && e.message.includes('not exist'))) {
      return _ok({ list: [], total: 0 })
    }
    return _err(500, e.message || '查询分类列表失败')
  }
}

async function createCategory(data, userId) {
  try {
    if (!data.name || !data.name.trim()) return _err(400, '分类名称不能为空')
    if (!data.code || !data.code.trim()) return _err(400, '分类编码不能为空')

    const existing = await db.collection(COL_CATEGORIES).where({ code: data.code }).count()
    if (existing.total > 0) return _err(400, '分类编码已存在')

    const payload = {
      name: data.name.trim().slice(0, 50),
      code: data.code.trim().slice(0, 50),
      parentId: data.parentId || null,
      sort: parseInt(data.sort, 10) || 0,
      status: data.status || 'normal',
      remark: String(data.remark || '').slice(0, 200),
      createdAt: Date.now(),
      updatedAt: Date.now(),
      createdBy: userId
    }

    const res = await db.collection(COL_CATEGORIES).add({ data: payload })
    return _ok({ _id: res._id, ...payload })
  } catch (e) {
    return _err(500, e.message || '创建分类失败')
  }
}

async function updateCategory(data, userId) {
  try {
    if (!data.id) return _err(400, '缺少分类 id')
    const { changes = {} } = data

    const allowed = ['name', 'code', 'parentId', 'sort', 'status', 'remark']
    const update = {}
    for (const k of allowed) {
      if (changes[k] !== undefined) update[k] = changes[k]
    }
    if (Object.keys(update).length === 0) return _err(400, '无可更新字段')

    if (update.code) {
      const existing = await db.collection(COL_CATEGORIES)
        .where({ code: update.code, _id: db.command.neq(data.id) })
        .count()
      if (existing.total > 0) return _err(400, '分类编码已存在')
    }

    update.updatedAt = Date.now()
    update.updatedBy = userId
    await db.collection(COL_CATEGORIES).doc(data.id).update({ data: update })
    return _ok({ id: data.id, updated: update })
  } catch (e) {
    return _err(500, e.message || '更新分类失败')
  }
}

async function deleteCategory(data, userId) {
  try {
    const ids = Array.isArray(data.ids) ? data.ids : []
    if (ids.length === 0) return _err(400, '缺少分类 id')
    if (ids.length > 50) return _err(400, '单次最多删除 50 条')

    let success = 0, fail = 0
    for (const id of ids) {
      try {
        const children = await db.collection(COL_CATEGORIES).where({ parentId: id }).count()
        if (children.total > 0) {
          fail++
          continue
        }
        await db.collection(COL_CATEGORIES).doc(id).remove()
        success++
      } catch (e) {
        fail++
      }
    }
    return _ok({ success, fail, total: ids.length })
  } catch (e) {
    return _err(500, e.message || '删除分类失败')
  }
}

// ─── Industry Prompts Collections ─────────────────────────────────────────────
const COL_INDUSTRY_PROMPTS = 'industry_prompts'
const COL_CUSTOM_PROMPTS   = 'custom_prompts'
const COL_TENANT_ACCESS    = 'tenant_industry_access'

const VALID_INDUSTRIES = ['烘焙', '食材', '五金', '通用']
const VALID_TONES      = ['专业', '活泼', '简洁', '促销', '高端', '亲民']
const VALID_SUB_TYPES  = ['标题', '描述', '卖点']

/**
 * 获取调用者角色 (admin / boss / employee)
 * 依赖 caller 对象的 permissions 或 role 字段
 */
function _getRole(caller) {
  if (!caller) return 'employee'
  const perms = Array.isArray(caller.permissions) ? caller.permissions : []
  if (perms.includes('*:*:*')) return 'admin'
  if (caller.role === 'shop_admin' || caller.role === 'boss') return 'boss'
  return caller.role || 'employee'
}

// ─── getIndustryPrompts ───────────────────────────────────────────────────────
/**
 * 读取行业提示词（预设 + 自定义）
 * @param {object} data
 *   industry  {string}  行业名（可选，不传返回全部）
 * @param {string} userId
 * @param {object} caller
 */
async function getIndustryPrompts(data, userId, caller) {
  try {
    const role = _getRole(caller)

    // 1. 查询预设模板
    const presetWhere = { isPreset: true }
    if (data.industry && VALID_INDUSTRIES.includes(data.industry)) {
      presetWhere.industry = data.industry
    }
    let presets = []
    try {
      const res = await db.collection(COL_INDUSTRY_PROMPTS).where(presetWhere).limit(1000).get()
      presets = res.data || []
    } catch (e) {
      if (!(e.errCode === -502005 || (e.message && e.message.includes('not exist')))) throw e
    }

    // 2. 查询自定义 Prompt（Boss 只能看自己租户的，Admin 看全部）
    const customWhere = {}
    if (data.industry && VALID_INDUSTRIES.includes(data.industry)) {
      customWhere.industry = data.industry
    }
    if (role === 'boss') {
      customWhere.ownerId = userId
    }
    let customs = []
    try {
      const res = await db.collection(COL_CUSTOM_PROMPTS).where(customWhere).limit(1000).get()
      customs = res.data || []
    } catch (e) {
      if (!(e.errCode === -502005 || (e.message && e.message.includes('not exist')))) throw e
    }

    return _ok({ presets, customs, role })
  } catch (e) {
    return _err(500, e.message || '查询行业提示词失败')
  }
}

// ─── updateIndustryPrompts ────────────────────────────────────────────────────
/**
 * 保存编辑后的行业提示词
 * Admin 可编辑预设模板；Boss 只能保存到 custom_prompts
 * @param {object} data
 *   industry  {string}  行业名
 *   category  {string}  分类
 *   subType   {string}  子类型（标题/描述/卖点）
 *   templates {Array}   模板数组 [{ tone, content }]
 *   promptId  {string}  预设模板 _id（编辑已有模板时传入）
 */
async function updateIndustryPrompts(data, userId, caller) {
  try {
    const role = _getRole(caller)
    if (!data.industry || !VALID_INDUSTRIES.includes(data.industry)) {
      return _err(400, '无效行业类型')
    }
    if (!data.subType || !VALID_SUB_TYPES.includes(data.subType)) {
      return _err(400, '无效子类型')
    }
    if (!Array.isArray(data.templates)) {
      return _err(400, '模板数据格式不正确')
    }

    // 验证 templates 中的 tone
    const sanitizedTemplates = data.templates
      .filter(t => t && typeof t.content === 'string')
      .map(t => ({
        tone: VALID_TONES.includes(t.tone) ? t.tone : '通用',
        content: String(t.content).slice(0, 2000)
      }))

    if (role === 'admin') {
      // Admin 编辑预设模板
      const payload = {
        industry:  data.industry,
        category:  String(data.category || '').slice(0, 50),
        subType:   data.subType,
        templates: sanitizedTemplates,
        isPreset:  true,
        updatedAt: Date.now(),
        updatedBy: userId
      }

      if (data.promptId) {
        // 更新已有
        await db.collection(COL_INDUSTRY_PROMPTS).doc(data.promptId).update({ data: payload })
        return _ok({ id: data.promptId, updated: payload })
      } else {
        // 新增
        payload.createdAt = Date.now()
        payload.createdBy = userId
        const res = await db.collection(COL_INDUSTRY_PROMPTS).add({ data: payload })
        return _ok({ _id: res._id, ...payload })
      }
    } else if (role === 'boss') {
      // Boss 保存到 custom_prompts（不改预设）
      const payload = {
        name:      `${data.industry}-${data.subType}`,
        content:   JSON.stringify(sanitizedTemplates),
        tags:      [data.industry, data.subType],
        industry:  data.industry,
        tone:      sanitizedTemplates[0]?.tone || '通用',
        ownerId:   userId,
        tenantId:  caller.shop_id || '',
        updatedAt: Date.now(),
        updatedBy: userId
      }

      if (data.promptId) {
        // Boss 只能编辑自己创建的
        const existing = await db.collection(COL_CUSTOM_PROMPTS).doc(data.promptId).get()
        if (!existing.data || existing.data.ownerId !== userId) {
          return _err(403, '无权编辑此提示词')
        }
        await db.collection(COL_CUSTOM_PROMPTS).doc(data.promptId).update({ data: payload })
        return _ok({ id: data.promptId, updated: payload })
      } else {
        payload.createdAt = Date.now()
        payload.createdBy = userId
        const res = await db.collection(COL_CUSTOM_PROMPTS).add({ data: payload })
        return _ok({ _id: res._id, ...payload })
      }
    } else {
      return _err(403, '无权编辑行业提示词')
    }
  } catch (e) {
    return _err(500, e.message || '保存行业提示词失败')
  }
}

// ─── getAllowedIndustries ─────────────────────────────────────────────────────
/**
 * 返回租户可访问的行业列表
 * Admin 看全部租户；Boss 只看自己租户
 * @param {object} data
 *   tenantId {string}  租户 ID（Admin 查指定租户）
 */
async function getAllowedIndustries(data, userId, caller) {
  try {
    const role = _getRole(caller)

    if (role === 'admin' && !data.tenantId) {
      // Admin: 返回全部租户行业分配
      let list = []
      try {
        const res = await db.collection(COL_TENANT_ACCESS).limit(1000).get()
        list = res.data || []
      } catch (e) {
        if (!(e.errCode === -502005 || (e.message && e.message.includes('not exist')))) throw e
      }
      return _ok({ list, allIndustries: VALID_INDUSTRIES })
    }

    // 查询指定租户
    const tenantId = data.tenantId || caller.shop_id || userId
    let access = null
    try {
      const res = await db.collection(COL_TENANT_ACCESS).where({ tenantId }).limit(1).get()
      access = (res.data || [])[0] || null
    } catch (e) {
      if (!(e.errCode === -502005 || (e.message && e.message.includes('not exist')))) throw e
    }

    if (!access) {
      // 没有记录则默认只能访问 '通用'
      return _ok({ tenantId, industries: ['通用'], quota: 0, allIndustries: VALID_INDUSTRIES })
    }

    return _ok({
      tenantId,
      industries: access.industries || ['通用'],
      quota: access.quota || 0,
      allIndustries: VALID_INDUSTRIES
    })
  } catch (e) {
    return _err(500, e.message || '查询行业权限失败')
  }
}

// ─── setAllowedIndustries ─────────────────────────────────────────────────────
/**
 * Admin 设置租户行业访问权限
 * @param {object} data
 *   tenantId   {string}    租户 ID
 *   industries {string[]}  允许的行业列表
 *   quota      {number}    配额（可选）
 */
async function setAllowedIndustries(data, userId, caller) {
  try {
    const role = _getRole(caller)
    if (role !== 'admin') {
      return _err(403, '仅管理员可设置行业权限')
    }
    if (!data.tenantId) return _err(400, '缺少 tenantId')
    if (!Array.isArray(data.industries) || data.industries.length === 0) {
      return _err(400, '行业列表不能为空')
    }

    // 验证行业名
    const industries = data.industries.filter(i => VALID_INDUSTRIES.includes(i))
    if (industries.length === 0) {
      return _err(400, '无有效行业名称')
    }

    const payload = {
      tenantId:  data.tenantId,
      industries,
      quota:     parseInt(data.quota, 10) || 0,
      updatedAt: Date.now(),
      updatedBy: userId
    }

    // Upsert: 查询是否已有记录
    let existing = null
    try {
      const res = await db.collection(COL_TENANT_ACCESS).where({ tenantId: data.tenantId }).limit(1).get()
      existing = (res.data || [])[0] || null
    } catch (e) {
      if (!(e.errCode === -502005 || (e.message && e.message.includes('not exist')))) throw e
    }

    if (existing) {
      await db.collection(COL_TENANT_ACCESS).doc(existing._id).update({ data: payload })
      return _ok({ id: existing._id, updated: payload })
    } else {
      payload.createdAt = Date.now()
      payload.createdBy = userId
      const res = await db.collection(COL_TENANT_ACCESS).add({ data: payload })
      return _ok({ _id: res._id, ...payload })
    }
  } catch (e) {
    return _err(500, e.message || '设置行业权限失败')
  }
}

// ─── createCustomPrompt ───────────────────────────────────────────────────────
/**
 * 创建自定义 Prompt
 * @param {object} data
 *   name     {string}  名称
 *   content  {string}  内容
 *   tags     {string[]}标签
 *   industry {string}  行业
 *   tone     {string}  语气
 */
async function createCustomPrompt(data, userId, caller) {
  try {
    if (!data.name || !data.name.trim()) return _err(400, '名称不能为空')
    if (!data.content || !data.content.trim()) return _err(400, '内容不能为空')

    const payload = {
      name:      data.name.trim().slice(0, 100),
      content:   data.content.trim().slice(0, 5000),
      tags:      Array.isArray(data.tags) ? data.tags.map(String).slice(0, 10) : [],
      industry:  VALID_INDUSTRIES.includes(data.industry) ? data.industry : '通用',
      tone:      VALID_TONES.includes(data.tone) ? data.tone : '通用',
      ownerId:   userId,
      tenantId:  caller.shop_id || '',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      createdBy: userId
    }

    const res = await db.collection(COL_CUSTOM_PROMPTS).add({ data: payload })
    return _ok({ _id: res._id, ...payload })
  } catch (e) {
    return _err(500, e.message || '创建自定义提示词失败')
  }
}

// ─── updateCustomPrompt ───────────────────────────────────────────────────────
/**
 * 更新自定义 Prompt
 * @param {object} data
 *   id       {string}  Prompt _id
 *   changes  {object}  要更新的字段
 */
async function updateCustomPrompt(data, userId, caller) {
  try {
    if (!data.id) return _err(400, '缺少 Prompt id')

    const role = _getRole(caller)

    // 检查归属权（非 admin 只能编辑自己的）
    if (role !== 'admin') {
      const existing = await db.collection(COL_CUSTOM_PROMPTS).doc(data.id).get()
      if (!existing.data || existing.data.ownerId !== userId) {
        return _err(403, '无权编辑此提示词')
      }
    }

    const changes = data.changes || data
    const allowed = ['name', 'content', 'tags', 'industry', 'tone']
    const update  = {}
    for (const k of allowed) {
      if (changes[k] !== undefined) update[k] = changes[k]
    }
    if (Object.keys(update).length === 0) return _err(400, '无可更新字段')

    // 字段验证
    if (update.name) update.name = String(update.name).trim().slice(0, 100)
    if (update.content) update.content = String(update.content).trim().slice(0, 5000)
    if (update.tags) update.tags = Array.isArray(update.tags) ? update.tags.map(String).slice(0, 10) : []
    if (update.industry && !VALID_INDUSTRIES.includes(update.industry)) update.industry = '通用'
    if (update.tone && !VALID_TONES.includes(update.tone)) update.tone = '通用'

    update.updatedAt = Date.now()
    update.updatedBy = userId

    await db.collection(COL_CUSTOM_PROMPTS).doc(data.id).update({ data: update })
    return _ok({ id: data.id, updated: update })
  } catch (e) {
    return _err(500, e.message || '更新自定义提示词失败')
  }
}

// ─── deleteCustomPrompt ───────────────────────────────────────────────────────
/**
 * 删除自定义 Prompt
 * @param {object} data
 *   id  {string}  Prompt _id
 */
async function deleteCustomPrompt(data, userId, caller) {
  try {
    if (!data.id) return _err(400, '缺少 Prompt id')

    const role = _getRole(caller)

    // 检查归属权（非 admin 只能删除自己的）
    if (role !== 'admin') {
      const existing = await db.collection(COL_CUSTOM_PROMPTS).doc(data.id).get()
      if (!existing.data || existing.data.ownerId !== userId) {
        return _err(403, '无权删除此提示词')
      }
    }

    await db.collection(COL_CUSTOM_PROMPTS).doc(data.id).remove()
    return _ok({ id: data.id, deleted: true })
  } catch (e) {
    return _err(500, e.message || '删除自定义提示词失败')
  }
}


async function syncFavorites(data, userId, caller, shopId) {
  try {
    const { favorites } = data;
    if (!userId || !Array.isArray(favorites)) {
      return { success: false, message: 'Invalid parameters' };
    }
    const shopId = caller && caller.shop_id ? caller.shop_id : null;
    const docId = userId + '_favorites';
    const existing = await db.collection('user_favorites').doc(docId).get().catch(() => null);
    if (existing && existing.data) {
      await db.collection('user_favorites').doc(docId).update({
        data: { favorites, shopId, updatedAt: Date.now() }
      });
    } else {
      await db.collection('user_favorites').add({
        data: { _id: docId, userId, shopId, favorites, createdAt: Date.now(), updatedAt: Date.now() }
      });
    }
    return { success: true, count: favorites.length };
  } catch (e) {
    console.error('[syncFavorites] error:', e);
    return { success: false, message: e.message };
  }
}

async function getCloudFavorites(data, userId, caller, shopId) {
  try {
    if (!userId) return { success: false, message: 'Not authenticated' };
    const docId = userId + '_favorites';
    const doc = await db.collection('user_favorites').doc(docId).get().catch(() => null);
    if (doc && doc.data) {
      return { success: true, favorites: doc.data.favorites || [] };
    }
    return { success: true, favorites: [] };
  } catch (e) {
    console.error('[getCloudFavorites] error:', e);
    return { success: false, message: e.message };
  }
}

async function syncSearchHistory(data, userId, caller, shopId) {
  try {
    const { history } = data;
    if (!userId || !Array.isArray(history)) {
      return { success: false, message: 'Invalid parameters' };
    }
    const shopId = caller && caller.shop_id ? caller.shop_id : null;
    const docId = userId + '_search_history';
    const existing = await db.collection('user_search_history').doc(docId).get().catch(() => null);
    if (existing && existing.data) {
      await db.collection('user_search_history').doc(docId).update({
        data: { history: history.slice(-20), shopId, updatedAt: Date.now() }
      });
    } else {
      await db.collection('user_search_history').add({
        data: { _id: docId, userId, shopId, history: history.slice(-20), createdAt: Date.now(), updatedAt: Date.now() }
      });
    }
    return { success: true, count: history.length };
  } catch (e) {
    console.error('[syncSearchHistory] error:', e);
    return { success: false, message: e.message };
  }
}

async function getCloudSearchHistory(data, userId, caller, shopId) {
  try {
    if (!userId) return { success: false, message: 'Not authenticated' };
    const docId = userId + '_search_history';
    const doc = await db.collection('user_search_history').doc(docId).get().catch(() => null);
    if (doc && doc.data) {
      return { success: true, history: doc.data.history || [] };
    }
    return { success: true, history: [] };
  } catch (e) {
    console.error('[getCloudSearchHistory] error:', e);
    return { success: false, message: e.message };
  }
}


async function createTag(data, userId, caller, shopId) {
  try {
    const { name, category, status } = data;
    if (!name) return { success: false, message: 'Tag name required' };
    
    const shopId = caller && caller.shop_id ? caller.shop_id : null;
    const doc = {
      name, category: category || '', status: status || 'active',
      shopId, createdBy: userId, createdAt: Date.now(), updatedAt: Date.now(),
      materialCount: 0
    };
    const res = await db.collection('tags').add({ data: doc });
    return { success: true, id: res.id };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

async function updateTag(data, userId, caller, shopId) {
  try {
    const { id, name, category, status } = data;
    if (!id) return { success: false, message: 'Tag ID required' };
    await db.collection('tags').doc(id).update({
      data: {
        ...(name ? { name } : {}),
        ...(category !== undefined ? { category } : {}),
        ...(status ? { status } : {}),
        updatedAt: Date.now()
      }
    });
    return { success: true };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

async function deleteTag(data, userId, caller, shopId) {
  try {
    const { id } = data;
    if (!id) return { success: false, message: 'Tag ID required' };
    await db.collection('tags').doc(id).remove();
    return { success: true };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

async function listTags(data, userId, caller, shopId) {
  try {
    const shopId = caller && caller.shop_id ? caller.shop_id : null;
    const query = shopId ? { shopId } : {};
    const tags = await db.collection('tags').where(query).orderBy('createdAt', 'desc').get();
    
    // Count materials per tag
    const materials = await db.collection('materials').where(query).get();
    const tagCounts = {};
    materials.data.forEach(m => {
      (m.tags || []).forEach(t => { tagCounts[t] = (tagCounts[t] || 0) + 1; });
    });
    
    const tagsWithCounts = tags.data.map(t => ({
      ...t, materialCount: tagCounts[t.name] || 0
    }));
    
    const categories = new Set(tags.data.map(t => t.category).filter(Boolean));
    
    return {
      success: true, tags: tagsWithCounts,
      stats: {
        total: tags.data.length,
        active: tags.data.filter(t => t.status === 'active').length,
        categories: categories.size,
        materials: materials.data.length
      }
    };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

async function syncTags(data, userId, caller, shopId) {
  try {
    const shopId = caller && caller.shop_id ? caller.shop_id : null;
    const query = shopId ? { shopId } : {};
    const materials = await db.collection('materials').where(query).get();
    
    const allTags = new Set();
    materials.data.forEach(m => (m.tags || []).forEach(t => allTags.add(t)));
    
    const existingTags = await db.collection('tags').where(query).get();
    const existingNames = new Set(existingTags.data.map(t => t.name));
    
    let added = 0;
    for (const tag of allTags) {
      if (!existingNames.has(tag)) {
        await db.collection('tags').add({
          data: { name: tag, category: '', status: 'active', shopId, createdAt: Date.now(), updatedAt: Date.now(), materialCount: 0 }
        });
        added++;
      }
    }
    
    return { success: true, count: allTags.size, added };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

async function batchUpdateStatus(data, userId, caller, shopId) {
  try {
    const { ids, status } = data;
    if (!ids || !Array.isArray(ids) || !status) {
      return { success: false, message: 'Invalid parameters' };
    }
    
    let updated = 0;
    for (const id of ids) {
      await db.collection('materials').doc(id).update({ data: { status, updatedAt: Date.now() } });
      updated++;
    }
    return { success: true, count: updated };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

async function batchDeleteMaterials(data, userId, caller, shopId) {
  try {
    const { ids } = data;
    if (!ids || !Array.isArray(ids)) {
      return { success: false, message: 'Invalid parameters' };
    }
    
    let deleted = 0;
    for (const id of ids) {
      await db.collection('materials').doc(id).update({ data: { status: 'deleted', updatedAt: Date.now() } });
      deleted++;
    }
    return { success: true, count: deleted };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

async function batchUpdateTags(data, userId, caller, shopId) {
  try {
    const { ids, tags } = data;
    if (!ids || !Array.isArray(ids) || !Array.isArray(tags)) {
      return { success: false, message: 'Invalid parameters' };
    }
    
    let updated = 0;
    for (const id of ids) {
      await db.collection('materials').doc(id).update({ data: { tags, updatedAt: Date.now() } });
      updated++;
    }
    return { success: true, count: updated };
  } catch (e) {
    return { success: false, message: e.message };
  }
}


async function getCustomPrompts(data, userId, caller) {
  try {
    const shopId = caller && caller.shop_id ? caller.shop_id : null;
    const query = shopId ? { shopId, type: 'custom' } : { type: 'custom' };
    const prompts = await db.collection('industry_prompts')
      .where(query)
      .orderBy('createdAt', 'desc')
      .get();
    return { success: true, prompts: prompts.data || [] };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

async function getPendingAudit(data, userId, caller) {
  try {
    const shopId = caller && caller.shop_id ? caller.shop_id : null;
    const query = { status: 'pending' };
    if (shopId) query.shop_id = shopId;

    const result = await db.collection(COL)
      .where(query)
      .orderBy('created_at', 'desc')
      .get();

    return { success: true, materials: result.data || [] };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

async function approveMaterial(data, userId, caller) {
  try {
    const { materialId, reason } = data;
    if (!materialId) {
      return { success: false, message: 'materialId is required' };
    }

    const shopId = caller && caller.shop_id ? caller.shop_id : null;

    await db.collection(COL).doc(materialId).update({
      data: {
        status: 'approved',
        updated_at: new Date()
      }
    });

    await db.collection('audit_records').add({
      data: {
        material_id: materialId,
        action: 'approve',
        operator: userId,
        shop_id: shopId,
        reason: reason || '',
        created_at: new Date()
      }
    });

    return { success: true, message: 'Material approved successfully' };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

async function rejectMaterial(data, userId, caller) {
  try {
    const { materialId, reason } = data;
    if (!materialId) {
      return { success: false, message: 'materialId is required' };
    }

    const shopId = caller && caller.shop_id ? caller.shop_id : null;

    await db.collection(COL).doc(materialId).update({
      data: {
        status: 'rejected',
        updated_at: new Date()
      }
    });

    await db.collection('audit_records').add({
      data: {
        material_id: materialId,
        action: 'reject',
        operator: userId,
        shop_id: shopId,
        reason: reason || '',
        created_at: new Date()
      }
    });

    return { success: true, message: 'Material rejected successfully' };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

async function getAuditRecords(data, userId, caller) {
  try {
    const shopId = caller && caller.shop_id ? caller.shop_id : null;
    const query = shopId ? { shop_id: shopId } : {};

    const result = await db.collection('audit_records')
      .where(query)
      .orderBy('created_at', 'desc')
      .limit(data.limit || 100)
      .get();

    return { success: true, records: result.data || [] };
  } catch (e) {
    return { success: false, message: e.message };
  }
}
