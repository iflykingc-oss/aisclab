const tcb = require('@cloudbase/node-sdk')
const app = tcb.init({ env: tcb.SYMBOL_CURRENT_ENV })
const db = app.database()
const _ = db.command

exports.main = async (event, context) => {
  const { action, data } = event
  try {
    switch (action) {
      case 'submitReview': return await submitReview(data)
      case 'getReviewQueue': return await getReviewQueue(data)
      case 'processReview': return await processReview(data)
      case 'batchProcess': return await batchProcess(data)
      case 'getReviewStats': return await getReviewStats(data)
      case 'getReviewHistory': return await getReviewHistory(data)
      case 'exportReviewLog': return await exportReviewLog(data)
      default: return { code: 400, message: 'Unknown action: ' + action }
    }
  } catch (error) {
    return { code: 500, message: error.message }
  }
}

async function submitReview({ materialId, reviewerId, reviewerName, reviewType, comment }) {
  const review = { materialId, reviewerId, reviewerName, reviewType: reviewType || 'general', comment, status: 'pending', createdAt: Date.now(), updatedAt: Date.now() }
  const res = await db.collection('reviews').add(review)
  return { code: 0, data: { id: res.id, ...review } }
}

async function getReviewQueue({ page = 1, pageSize = 20, status, reviewerId }) {
  let query = db.collection('reviews')
  if (status) query = query.where({ status })
  if (reviewerId) query = query.where({ reviewerId })
  const count = await query.count()
  const list = await query.orderBy('createdAt', 'desc').skip((page - 1) * pageSize).limit(pageSize).get()
  return { code: 0, data: { items: list.data, total: count.total, page, pageSize } }
}

async function processReview({ reviewId, action, comment, score, riskLevel }) {
  const status = action === 'approve' ? 'approved' : 'rejected'
  await db.collection('reviews').doc(reviewId).update({ status, comment: comment || '', score: score || 0, riskLevel: riskLevel || 'low', processedAt: Date.now(), updatedAt: Date.now() })
  return { code: 0, message: 'Review ' + status }
}

async function batchProcess({ reviewIds, action, comment, score, riskLevel }) {
  const status = action === 'approve' ? 'approved' : 'rejected'
  for (const id of reviewIds) { await db.collection('reviews').doc(id).update({ status, comment: comment || '', score: score || 0, riskLevel: riskLevel || 'low', processedAt: Date.now(), updatedAt: Date.now() }) }
  return { code: 0, message: 'Batch processed ' + reviewIds.length + ' reviews' }
}

async function getReviewStats({ days = 30 }) {
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000
  const total = await db.collection('reviews').where({ createdAt: _.gte(cutoff) }).count()
  const approved = await db.collection('reviews').where({ status: 'approved', createdAt: _.gte(cutoff) }).count()
  const rejected = await db.collection('reviews').where({ status: 'rejected', createdAt: _.gte(cutoff) }).count()
  const pending = await db.collection('reviews').where({ status: 'pending', createdAt: _.gte(cutoff) }).count()
  return { code: 0, data: { total: total.total, approved: approved.total, rejected: rejected.total, pending: pending.total, passRate: total.total > 0 ? (approved.total / total.total * 100).toFixed(1) : 0 } }
}

async function getReviewHistory({ materialId, page = 1, pageSize = 20 }) {
  let query = db.collection('reviews').where({ materialId })
  const count = await query.count()
  const list = await query.orderBy('createdAt', 'desc').skip((page - 1) * pageSize).limit(pageSize).get()
  return { code: 0, data: { items: list.data, total: count.total } }
}

async function exportReviewLog({ startDate, endDate }) {
  let query = db.collection('reviews')
  if (startDate) query = query.where({ createdAt: _.gte(new Date(startDate).getTime()) })
  if (endDate) query = query.where({ createdAt: _.lte(new Date(endDate).getTime()) })
  const list = await query.orderBy('createdAt', 'desc').get()
  return { code: 0, data: list.data, count: list.data.length }
}