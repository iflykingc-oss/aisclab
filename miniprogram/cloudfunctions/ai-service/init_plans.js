const cloud = require('wx-server-sdk');
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});
const db = cloud.database();

const plans = [
  { _id: 'plan_trial', name: '\u4f53\u9a8c\u7248', description: '\u5546\u5bb6\u6d4b\u8bd5/\u8bd5\u7528\uff0c\u57fa\u7840 AI \u529f\u80fd\u4f53\u9a8c', is_default: true, sort_order: 1, status: 'active', quotas: { max_members: 1, max_materials: 500, daily_ocr: 10, daily_copy: 20, daily_poster: 0, daily_voice: 0, daily_insight: 0 }, permissions: ['ai_copywriting', 'ocr'] },
  { _id: 'plan_basic', name: '\u57fa\u7840\u7248', description: '\u5355\u5e97\u65e5\u5e38\u8fd0\u8425\uff0c\u8986\u76d6\u6838\u5fc3 AI \u573a\u666f', is_default: false, sort_order: 2, status: 'active', quotas: { max_members: 3, max_materials: 2000, daily_ocr: 50, daily_copy: 50, daily_poster: 10, daily_voice: 10, daily_insight: 3 }, permissions: ['ai_copywriting', 'ocr', 'ai_poster', 'voice_input'] },
  { _id: 'plan_pro', name: '\u4e13\u4e1a\u7248', description: '\u6d3b\u8dc3\u5546\u5bb6/\u591a\u5458\u5de5\uff0c\u5b8c\u6574 AI \u8425\u9500\u80fd\u529b', is_default: false, sort_order: 3, status: 'active', quotas: { max_members: 10, max_materials: 10000, daily_ocr: 200, daily_copy: 200, daily_poster: 50, daily_voice: 30, daily_insight: 10 }, permissions: ['ai_copywriting', 'ocr', 'ai_poster', 'voice_input', 'data_export', 'ai_insight', 'audit_flow', 'custom_prompt', 'watermark_branding'] },
  { _id: 'plan_enterprise', name: '\u4f01\u4e1a\u7248', description: '\u8fde\u9501/\u6df1\u5ea6\u4f7f\u7528\uff0c\u65e0\u9650\u5236 + \u9ad8\u7ea7\u529f\u80fd', is_default: false, sort_order: 4, status: 'active', quotas: { max_members: 50, max_materials: 999999, daily_ocr: 999999, daily_copy: 999999, daily_poster: 999999, daily_voice: 999999, daily_insight: 999999 }, permissions: ['ai_copywriting', 'ocr', 'ai_poster', 'voice_input', 'data_export', 'ai_insight', 'audit_flow', 'custom_prompt', 'watermark_branding', 'custom_model'] }
];

async function init() {
  console.log('Initializing plans collection...');
  for (const p of plans) {
    try {
      const exist = await db.collection('plans').where({ _id: p._id }).get();
      if (exist.data.length > 0) {
        console.log('Skip: ' + p.name + ' (exists)');
        // Update existing
        await db.collection('plans').doc(p._id).update({ data: p });
        console.log('Updated: ' + p.name);
        continue;
      }
      await db.collection('plans').add({ data: p });
      console.log('Created: ' + p.name);
    } catch (e) {
      console.error('Error: ' + p.name + ' - ' + e.message);
    }
  }
  console.log('Plans initialization complete');
  // Verify
  const all = await db.collection('plans').get();
  console.log('Total plans in DB: ' + all.data.length);
  all.data.forEach(p => console.log('  - ' + p.name + ' (' + p._id + ')'));
}

init().catch(e => { console.error(e); process.exit(1); });
