const tcb = require('@cloudbase/node-sdk')
const app = tcb.init({ env: tcb.SYMBOL_CURRENT_ENV })
const db = app.database()
const _ = db.command

exports.main = async (event, context) => {
  const { action, data } = event
  try {
    switch (action) {
      case 'listMaterials': return await listMaterials(data)
      case 'getMaterial': return await getMaterial(data)
      case 'createMaterial': return await createMaterial(data)
      case 'updateMaterial': return await updateMaterial(data)
      case 'deleteMaterial': return await deleteMaterial(data)
      case 'reviewMaterial': return await reviewMaterial(data)
      case 'batchReview': return await batchReview(data)
      case 'createQuotation': return await createQuotation(data)
      case 'getQuotations': return await getQuotations(data)
      case 'getCategories': return await getCategories(data)
      case 'createCategory': return await createCategory(data)
      case 'getStats': return await getStats(data)
      default: return { code: 400, message: 'Unknown action: ' + action }
    }
  } catch (error) {
    return { code: 500, message: error.message }
  }
}

async function listMaterials({ page = 1, pageSize = 20, keyword, category, status, type }) {
  let query = db.collection('materials')
  if (keyword) query = query.where(_.or([{ name: db.RegExp({ regexp: keyword, options: 'i' }) }, { tags: keyword }]))
  if (category) query = query.where({ category })
  if (status) query = query.where({ status })
  if (type) query = query.where({ type })
  
  const count = await query.count()
  const list = await query.orderBy('createdAt', 'desc').skip((page - 1) * pageSize).limit(pageSize).get()
  return { code: 0, data: { items: list.data, total: count.total, page, pageSize } }
}

async function getMaterial({ id }) {
  const res = await db.collection('materials').doc(id).get()
  return res.data ? { code: 0, data: res.data } : { code: 404, message: 'Not found' }
}

async function createMaterial({ name, description, type, category, tags, fileUrl, aiGenerated, watermarkText, createdBy }) {
  const material = { name, description, type, category, tags: tags || [], fileUrl, aiGenerated: aiGenerated || false, watermarkText, status: 'pending', createdBy, createdAt: Date.now(), updatedAt: Date.now() }
  const res = await db.collection('materials').add(material)
  return { code: 0, data: { id: res.id, ...material } }
}

async function updateMaterial({ id, changes }) {
  changes.updatedAt = Date.now()
  await db.collection('materials').doc(id).update(changes)
  return { code: 0, message: 'Updated' }
}

async function deleteMaterial({ id }) {
  await db.collection('materials').doc(id).remove()
  return { code: 0, message: 'Deleted' }
}

async function reviewMaterial({ id, action, comment, reviewerId, reviewerName }) {
  const status = action === 'approve' ? 'approved' : 'rejected'
  await db.collection('materials').doc(id).update({ status, reviewComment: comment, reviewedAt: Date.now(), reviewedBy: reviewerId, reviewerName, updatedAt: Date.now() })
  return { code: 0, message: status === 'approved' ? 'Approved' : 'Rejected' }
}

async function batchReview({ ids, action, comment, reviewerId, reviewerName }) {
  const status = action === 'approve' ? 'approved' : 'rejected'
  for (const id of ids) {
    await db.collection('materials').doc(id).update({ status, reviewComment: comment, reviewedAt: Date.now(), reviewedBy: reviewerId, reviewerName })
  }
  return { code: 0, message: 'Batch ' + status + ', ' + ids.length + ' items' }
}

async function createQuotation({ customer, date, products, total, note, createdBy }) {
  const q = { customer, date, products, total, note, createdBy, createdAt: Date.now() }
  const res = await db.collection('quotations').add(q)
  return { code: 0, data: { id: res.id, ...q } }
}

async function getQuotations({ page = 1, pageSize = 20 }) {
  const count = await db.collection('quotations').count()
  const list = await db.collection('quotations').orderBy('createdAt', 'desc').skip((page - 1) * pageSize).limit(pageSize).get()
  return { code: 0, data: { items: list.data, total: count.total, page, pageSize } }
}

async function getCategories() {
  const list = await db.collection('categories').orderBy('sort', 'asc').get()
  return { code: 0, data: list.data || [] }
}

async function createCategory({ name, description, parentId, sort }) {
  const res = await db.collection('categories').add({ name, description, parentId, sort: sort || 0, createdAt: Date.now() })
  return { code: 0, data: { id: res.id } }
}

async function getStats() {
  const materials = await db.collection('materials').count()
  const pending = await db.collection('materials').where({ status: 'pending' }).count()
  const approved = await db.collection('materials').where({ status: 'approved' }).count()
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const todayGenerated = await db.collection('materials').where({ createdAt: _.gte(today.getTime()) }).count()
  const quotations = await db.collection('quotations').count()
  
  return { code: 0, data: {
    total: materials.total, pending: pending.total, approved: approved.total,
    todayGenerated: todayGenerated.total, quotations: quotations.total
  }}
}
