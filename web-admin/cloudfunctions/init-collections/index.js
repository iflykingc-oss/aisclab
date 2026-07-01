const tcb = require('@cloudbase/node-sdk')
const app = tcb.init({ env: tcb.SYMBOL_CURRENT_ENV })
const db = app.database()

exports.main = async (event, context) => {
  // 检查所有关键集合
  const collections = [
    // 新创建的
    'quotations', 'favorites', 'user_favorites', 
    'user_search_history', 'industry_prompts', 
    'tenant_industry_access', 'roles',
    // 之前创建的
    'materials', 'categories', 'config', 'plans', 
    'model_configs', 'announcements', 'sys_tenant_config',
    'ai_config', 'ai_usage', 'reviews', 'notifications',
    'tags', 'posters', 'usage_stats', 'audit_logs',
    'sys_permissions', 'users'
  ]
  
  const results = {
    total: 0,
    with_data: [],
    empty: [],
    failed: []
  }
  
  for (const name of collections) {
    try {
      const countRes = await db.collection(name).count()
      results.total++
      if (countRes.total > 0) {
        results.with_data.push({ name, count: countRes.total })
      } else {
        results.empty.push(name)
      }
    } catch (e) {
      results.failed.push({ name, error: e.message })
    }
  }
  
  return { code: 0, data: results }
}
