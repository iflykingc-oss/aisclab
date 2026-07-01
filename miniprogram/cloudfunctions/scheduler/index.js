'use strict'

const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

/**
 * 定时任务云函数
 * 支持以下定时任务调用：
 *   - quota_warning: 配额预警
 *   - expiry_alert: 商品过期预警
 *   - stale_inventory: 滞销预警
 */
exports.main = async (event, context) => {
  const { type } = event

  try {
    switch (type) {
      case 'quota_warning':
        return await checkQuotaWarnings()
      case 'expiry_alert':
        return await checkExpiryAlerts()
      case 'stale_inventory':
        return await checkStaleInventory()
      case 'generate_report':
        return await generateReport(event.data)
      default:
        return { code: 400, message: `Unknown task type: ${type}` }
    }
  } catch (e) {
    console.error('[scheduler] error:', e)
    return { code: 500, message: e.message }
  }
}

// 配额预警：提醒用户配额不足 < 20%
async function checkQuotaWarnings() {
  // 获取所有有 shop_id 的用户，按店铺分组处理
  const users = await db.collection('users').where({
    shop_id: _.neq(null)
  }).get()
  
  let alerted = 0

  for (const user of users.data) {
    const quotaTotal = user.quota_total || 1000
    const quotaUsed = user.quota_used || 0
    const remaining = quotaTotal - quotaUsed
    const pct = (remaining / quotaTotal) * 100

    if (pct < 20 && pct > 0) {
      await db.collection('notifications').add({
        data: {
          userId: user._id,
          shopId: user.shop_id,
          type: 'quota_warn',
          title: '配额不足预警',
          content: `您的配额仅剩 ${remaining}/${quotaTotal}（${pct.toFixed(1)}%）`,
          createdAt: Date.now(),
          isRead: false,
        }
      })
      alerted++
    }
  }

  return { code: 0, data: { alerted, message: `预警 ${alerted} 个用户` } }
}

// 过期预警：提醒商品过期 < 7 天
async function checkExpiryAlerts() {
  const sevenDaysLater = Date.now() + 7 * 24 * 3600 * 1000
  // 只查询有 shop_id 的商品
  const materials = await db.collection('materials')
    .where({
      expiry_date: _.lt(sevenDaysLater).and(_.gt(Date.now())),
      shop_id: _.neq(null)
    })
    .get()

  let alerted = 0
  for (const item of materials.data) {
    if (item.owner_id) {
      await db.collection('notifications').add({
        data: {
          userId: item.owner_id,
          shopId: item.shop_id,
          type: 'audit_result',
          title: '商品过期提醒',
          content: `${item.name} 将于 ${new Date(item.expiry_date).toLocaleDateString()} 过期`,
          createdAt: Date.now(),
          isRead: false,
        }
      })
      alerted++
    }
  }

  return { code: 0, data: { alerted, message: `预警 ${alerted} 个商品` } }
}

// 滞销预警：30 天无销售记录的商品
async function checkStaleInventory() {
  const thirtyDaysAgo = Date.now() - 30 * 24 * 3600 * 1000
  // 只查询有 shop_id 的商品
  const materials = await db.collection('materials')
    .where({
      status: 'active',
      shop_id: _.neq(null),
      last_sale_date: _.lt(thirtyDaysAgo)
    })
    .get()

  let alerted = 0
  for (const item of materials.data) {
    if (item.owner_id) {
      await db.collection('notifications').add({
        data: {
          userId: item.owner_id,
          shopId: item.shop_id,
          type: 'stale_inventory',
          title: '滞销商品预警',
          content: `${item.name} 已 30 天无销售记录，建议降价促销`,
          createdAt: Date.now(),
          isRead: false,
        }
      })
      alerted++
    }
  }

  return { code: 0, data: { alerted, message: `预警 ${alerted} 个商品` } }
}

// 生成经营报告
async function generateReport(data) {
  const { shopId } = data || {}
  if (!shopId) {
    return { code: 400, message: 'shopId is required' }
  }

  // 查询该店铺的统计数据
  const materials = await db.collection('materials')
    .where({ shop_id: shopId })
    .count()
  
  const users = await db.collection('users')
    .where({ shop_id: shopId })
    .count()

  return {
    code: 0,
    data: {
      shopId,
      totalMaterials: materials.total,
      totalUsers: users.total,
      generatedAt: Date.now()
    }
  }
}
