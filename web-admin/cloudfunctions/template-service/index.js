const tcb = require('@cloudbase/node-sdk')
const app = tcb.init({ env: tcb.SYMBOL_CURRENT_ENV })
const db = app.database()
const _ = db.command

exports.main = async (event, context) => {
  const { action, data } = event
  try {
    switch (action) {
      case 'getTemplates': return await getTemplates(data)
      case 'getTemplate': return await getTemplate(data)
      case 'createTemplate': return await createTemplate(data)
      case 'updateTemplate': return await updateTemplate(data)
      case 'deleteTemplate': return await deleteTemplate(data)
      case 'getIndustries': return await getIndustries(data)
      default: return { code: 400, message: 'Unknown action: ' + action }
    }
  } catch (error) {
    return { code: 500, message: error.message }
  }
}

async function getTemplates({ page = 1, pageSize = 20, industry, keyword }) {
  let query = db.collection('templates').where({ status: _.neq('deleted') })
  if (industry) query = query.where({ industry })
  if (keyword) {
    query = query.where(_.or([
      { name: db.RegExp({ regexp: keyword, options: 'i' }) },
      { description: db.RegExp({ regexp: keyword, options: 'i' }) }
    ]))
  }
  const countRes = await query.count()
  const listRes = await query.orderBy('createdAt', 'desc').skip((page - 1) * pageSize).limit(pageSize).get()
  return { code: 0, data: { items: listRes.data, total: countRes.total, page, pageSize } }
}

async function getTemplate({ id }) {
  const res = await db.collection('templates').doc(id).get()
  if (res.data.length === 0) return { code: 404, message: 'Template not found' }
  return { code: 0, data: res.data[0] }
}

async function createTemplate({ name, industry, size, description, thumbnail, category }) {
  const template = {
    name, industry, size, description: description || '',
    thumbnail: thumbnail || '', category: category || '',
    status: 'active',
    createdAt: Date.now(), updatedAt: Date.now()
  }
  const res = await db.collection('templates').add(template)
  return { code: 0, data: { id: res.id, ...template } }
}

async function updateTemplate({ id, changes }) {
  changes.updatedAt = Date.now()
  await db.collection('templates').doc(id).update(changes)
  return { code: 0, message: 'Template updated' }
}

async function deleteTemplate({ id }) {
  await db.collection('templates').doc(id).update({ status: 'deleted', updatedAt: Date.now() })
  return { code: 0, message: 'Template deleted' }
}

async function getIndustries() {
  const industries = ['餐饮', '零售', '美业', '教育', '健身', '医疗', '房产', '汽车', '旅游', '通用']
  return { code: 0, data: industries.map(v => ({ label: v, value: v })) }
}
