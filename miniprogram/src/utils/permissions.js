/*
 * permissions.js
 * ─────────────────────────────────────────────────────────────────────────────
 * 轻采级权限引擎— MVP 阶段采用 JSON 规则引擎，硬编码在本地。
 * 后续商业化可替换为服务端动态规则。
 */

// ─── 角色定义 ────────────────────────────────────────────────────────
export const ROLES = {
  ADMIN:     'admin',      // 管理员：全权限
  WAREHOUSE: 'warehouse',  // 库管：录入、编辑、导出
  SALES:     'sales'       // 业务员：查看、海报、分享
}

// ─── 权限矩阵 ─────────────────────────────────────────────────────
const PERMISSIONS = {
  admin: {
    delete_material: true,
    edit_price:      true,
    export_excel:    true,
    ai_copywriting:  true,  // 付费功能预留
    batch_edit:      true,
    view_analytics:  true,
    manage_settings: true   // 云函数模式、API Key 等敏感配置
  },
  warehouse: {
    delete_material: false,
    edit_price:      true,
    export_excel:    true,
    ai_copywriting:  false,
    batch_edit:      true,
    view_analytics:  false,
    manage_settings: false
  },
  sales: {
    delete_material: false,
    edit_price:      false,
    export_excel:    false,
    ai_copywriting:  false,
    batch_edit:      false,
    view_analytics:  false,
    manage_settings: false
  }
}

/**
 * 惀埖指定角色是否拥有某操作坃限
 * @param {string} role   - 角色名（使用 ROLES 常量）
 * @param {string} action - 操作名（如 7delete_material'）
 * @returns {boolean}
 */
export function checkPermission(role, action) {
  return PERMISSIONS[role]?.[action] === true
}

/**
 * 获取当前用户角色
 * 优先级：user_info.role > localStorage user_role > 默认sales
 * @returns {string}
 */
export function getCurrentRole() {
  try {
    const userInfo = uni.getStorageSync('user_info')
    if (userInfo && userInfo.role) {
      return userInfo.role
    }
  } catch (_) {}
  return uni.getStorageSync("user_role") || "sales"
}
