/**
 * cloudfunctions/order-service/index.js
 *
 * CloudBase 云函数 - 订单中心服务
 * 支持 action：
 *   getOrderList        查询订单列表
 *   syncOrders          从第三方平台同步订单
 *   getPlatformConfig   获取平台 API 配置
 *   savePlatformConfig  保存平台 API 配置
 *   getOrderAnalytics   订单分析统计
 *
 * 数据库集合：
 *   order_platform_config: { shopId, platform, appKey, appSecret, accessToken, refreshToken, enabled, createdAt }
 *   orders: { orderId, shopId, platform, buyerInfo, items[], totalAmount, status, payTime, shipTime, syncTime }
 *
 * 返回格式：{ code: number, message: string, data?: any }
 */

'use strict'

const cloudbase = require('@cloudbase/node-sdk')

const app = cloudbase.init()
const db  = app.database()
const _   = db.command

const CONFIG_COL = 'order_platform_config'
const ORDERS_COL = 'orders'

exports.main = async (event, context) => {
  const { action, data = {} } = event

  try {
    switch (action) {
      case 'getOrderList':       return await actionGetOrderList(data, event)
      case 'syncOrders':         return await actionSyncOrders(data, event)
      case 'getPlatformConfig':  return await actionGetPlatformConfig(data, event)
      case 'savePlatformConfig': return await actionSavePlatformConfig(data, event)
      case 'getOrderAnalytics':  return await actionGetOrderAnalytics(data, event)
      default:
        return _err(400, `未知 action：${action}`)
    }
  } catch (e) {
    console.error(`[order-service] action=${action} error:`, e)
    return _err(500, e.message || '服务器内部错误')
  }
}

// ========== getOrderList ==========
async function actionGetOrderList(data, event) {
  const { status, platform, keyword, startDate, endDate, page = 1, pageSize = 20 } = data

  const shopId = await _resolveShopId(event)
  let query = { shopId }

  if (status)   query.status   = status
  if (platform) query.platform = platform
  if (keyword) {
    query = {
      ...query,
      $or: [
        { orderId: db.RegExp({ regexp: keyword, options: 'i' }) },
        { 'buyerInfo.nickname': db.RegExp({ regexp: keyword, options: 'i' }) }
      ]
    }
  }
  if (startDate || endDate) {
    query.payTime = {}
    if (startDate) query.payTime = _.gte(new Date(startDate).getTime())
    if (endDate)   query.payTime = _.lte(new Date(endDate).getTime() + 86400000)
  }

  const p = Math.max(1, parseInt(page) || 1)
  const s = Math.min(100, Math.max(1, parseInt(pageSize) || 20))

  const col = db.collection(ORDERS_COL)
  const [countRes, listRes] = await Promise.all([
    col.where(query).count(),
    col.where(query).orderBy('payTime', 'desc').skip((p - 1) * s).limit(s).get()
  ])

  return _ok({
    list: listRes.data,
    total: countRes.total,
    page: p,
    pageSize: s
  })
}

// ========== syncOrders ==========
async function actionSyncOrders(data, event) {
  const { platforms = [], range = '7d' } = data

  if (!Array.isArray(platforms) || platforms.length === 0) {
    return _err(400, '请选择至少一个平台')
  }

  const shopId = await _resolveShopId(event)
  const results = []

  for (const platform of platforms) {
    try {
      const config = await _getPlatformConfigDoc(shopId, platform)
      if (!config || !config.enabled) {
        results.push({ platform, status: 'error', errorMsg: '平台未配置或未启用', newCount: 0, updateCount: 0 })
        continue
      }

      // Platform adapter placeholder
      const adapter = _getAdapter(platform)
      const orders = await adapter.fetchOrders(config, range)

      let newCount = 0
      let updateCount = 0

      for (const order of orders) {
        const existing = await db.collection(ORDERS_COL)
          .where({ orderId: order.orderId, shopId })
          .limit(1)
          .get()

        if (existing.data && existing.data.length > 0) {
          await db.collection(ORDERS_COL).doc(existing.data[0]._id).update({
            data: { ...order, syncTime: Date.now() }
          })
          updateCount++
        } else {
          await db.collection(ORDERS_COL).add({
            data: { ...order, shopId, syncTime: Date.now(), createdAt: Date.now() }
          })
          newCount++
        }
      }

      results.push({ platform, status: 'done', newCount, updateCount })
    } catch (e) {
      console.error(`[order-service] sync ${platform} error:`, e)
      results.push({ platform, status: 'error', errorMsg: e.message, newCount: 0, updateCount: 0 })
    }
  }

  return _ok(results)
}

// ========== getPlatformConfig ==========
async function actionGetPlatformConfig(data, event) {
  const shopId = await _resolveShopId(event)

  const res = await db.collection(CONFIG_COL)
    .where({ shopId })
    .get()

  // Mask sensitive fields
  const configs = (res.data || []).map(doc => ({
    ...doc,
    appSecret: doc.appSecret ? '******' : '',
    accessToken: doc.accessToken ? '******' : '',
    refreshToken: doc.refreshToken ? '******' : ''
  }))

  return _ok(configs)
}

// ========== savePlatformConfig ==========
async function actionSavePlatformConfig(data, event) {
  const { platform, appKey, appSecret, accessToken, sessionKey, shopName, enabled } = data

  if (!platform) return _err(400, '缺少 platform')
  if (!appKey)   return _err(400, '缺少 appKey')
  if (!appSecret) return _err(400, '缺少 appSecret')

  const shopId = await _resolveShopId(event)
  const existing = await _getPlatformConfigDoc(shopId, platform)

  const doc = {
    shopId,
    platform,
    appKey,
    appSecret,    // In production, encrypt before storing
    accessToken:  accessToken || '',
    sessionKey:   sessionKey || '',
    shopName:     shopName || '',
    enabled:      enabled !== false,
    updatedAt:    Date.now()
  }

  if (existing) {
    await db.collection(CONFIG_COL).doc(existing._id).update({ data: doc })
  } else {
    doc.createdAt = Date.now()
    await db.collection(CONFIG_COL).add({ data: doc })
  }

  return _ok({ saved: true })
}

// ========== getOrderAnalytics ==========
async function actionGetOrderAnalytics(data, event) {
  const { dateRange = '7d', platform } = data
  const shopId = await _resolveShopId(event)

  const days = dateRange === '30d' ? 30 : dateRange === '90d' ? 90 : 7
  const startTime = Date.now() - days * 86400000

  let query = { shopId, payTime: _.gte(startTime) }
  if (platform) query.platform = platform

  const res = await db.collection(ORDERS_COL).where(query).get()
  const orders = res.data || []

  // Aggregate stats
  const totalOrders = orders.length
  const totalAmount = orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0)
  const avgAmount   = totalOrders > 0 ? totalAmount / totalOrders : 0

  // Platform distribution
  const platformDist = {}
  orders.forEach(o => {
    platformDist[o.platform] = (platformDist[o.platform] || 0) + 1
  })

  // Status distribution
  const statusDist = {}
  orders.forEach(o => {
    statusDist[o.status] = (statusDist[o.status] || 0) + 1
  })

  return _ok({
    totalOrders,
    totalAmount,
    avgAmount,
    platformDist,
    statusDist,
    trend: _aggregateByDay(orders, days)
  })
}

// ========== Platform Adapters (Placeholder) ==========
const ADAPTERS = {
  doudian:    { fetchOrders: async () => [] },
  taobao:     { fetchOrders: async () => [] },
  jd:         { fetchOrders: async () => [] },
  pinduoduo:  { fetchOrders: async () => [] },
  kuaishou:   { fetchOrders: async () => [] }
}

function _getAdapter(platform) {
  const adapter = ADAPTERS[platform]
  if (!adapter) throw new Error(`不支持的平台: ${platform}`)
  return adapter
}

// ========== Helpers ==========
async function _resolveShopId(event) {
  const token = event.token
  if (!token) return 'default'

  try {
    const res = await db.collection('users')
      .where({ [`sessions.${token}`]: _.gt(0) })
      .limit(1)
      .get()
    if (res.data && res.data.length > 0) {
      return res.data[0].shop_id || res.data[0]._id || 'default'
    }
  } catch (e) {
    console.warn('[order-service] resolve shopId failed:', e)
  }
  return 'default'
}

async function _getPlatformConfigDoc(shopId, platform) {
  const res = await db.collection(CONFIG_COL)
    .where({ shopId, platform })
    .limit(1)
    .get()
  return res.data && res.data.length > 0 ? res.data[0] : null
}

function _aggregateByDay(orders, days) {
  const result = []
  for (let i = days - 1; i >= 0; i--) {
    const dayStart = Date.now() - i * 86400000
    const dayEnd   = dayStart + 86400000
    const dayOrders = orders.filter(o => o.payTime >= dayStart && o.payTime < dayEnd)
    const d = new Date(dayStart)
    result.push({
      date: `${d.getMonth() + 1}/${d.getDate()}`,
      count: dayOrders.length,
      amount: dayOrders.reduce((s, o) => s + (o.totalAmount || 0), 0)
    })
  }
  return result
}

function _ok(data)           { return { code: 0, data } }
function _err(code, message) { return { code, message } }
