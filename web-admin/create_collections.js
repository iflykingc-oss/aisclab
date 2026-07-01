const tcb = require('@cloudbase/node-sdk')
const app = tcb.init({ env: 'cloudbase-8gq37b77786d5313' })
const db = app.database()

const collections = [
  'materials',
  'users',
  'reviews',
  'notifications',
  'categories',
  'quotations',
  'usage_stats',
  'notification_templates',
  'audit_logs',
  'config'
]

async function createCollections() {
  for (const name of collections) {
    try {
      // Try to add a dummy document and then delete it to create the collection
      const res = await db.collection(name).add({ _init: true, createdAt: Date.now() })
      if (res.id) {
        await db.collection(name).doc(res.id).remove()
        console.log(`Created: ${name}`)
      }
    } catch (err) {
      console.log(`Skipped: ${name} (${err.message})`)
    }
  }
  console.log('Done!')
}

createCollections()
