/**
 * api/product.js — 产品管理 / 后台管理 API 层
 *
 * 封装 callProductService 调用 product-service 云函数，
 * 涵盖配额、看板、订单、模型配置、角色权限、审计日志、分类、导出、海报等管理功能。
 */

import { callProductService } from '@/utils/cloud.js'

// ─── 配额管理 ──────────────────────────────────────────────────────────────────

/**
 * 获取配额列表
 * @returns {Promise<object[]>}
 */
export async function getQuotaList() {
  return callProductService('getQuotaList')
}

/**
 * 调整配额
 * @param {object} data - { quotaId, amount, reason }
 * @returns {Promise<object>}
 */
export async function adjustQuota(data) {
  return callProductService('adjustQuota', data)
}

// ─── 看板 / Dashboard ──────────────────────────────────────────────────────────

/**
 * 获取看板统计数据
 * @returns {Promise<object>}
 */
export async function getDashboardStats() {
  return callProductService('getDashboardStats')
}

/**
 * 获取看板趋势数据
 * @param {object} [params] - { period, startDate, endDate }
 * @returns {Promise<object>}
 */
export async function getDashboardTrends(params = {}) {
  return callProductService('getDashboardTrends', params)
}

/**
 * 获取看板分类统计
 * @returns {Promise<object[]>}
 */
export async function getDashboardCategories() {
  return callProductService('getDashboardCategories')
}

// ─── 订单管理 ──────────────────────────────────────────────────────────────────

/**
 * 获取最近订单
 * @param {object} [params] - { page, pageSize }
 * @returns {Promise<object>}
 */
export async function getRecentOrders(params = {}) {
  return callProductService('getRecentOrders', params)
}

/**
 * 获取待处理订单
 * @param {object} [params] - { page, pageSize }
 * @returns {Promise<object>}
 */
export async function getPendingOrders(params = {}) {
  return callProductService('getPendingOrders', params)
}

/**
 * 处理订单
 * @param {object} data - { orderId, action, remark }
 * @returns {Promise<object>}
 */
export async function processOrder(data) {
  return callProductService('processOrder', data)
}

/**
 * 批量导入订单
 * @param {object[]} orders - 订单数据数组
 * @returns {Promise<{ success: number, fail: number }>}
 */
export async function batchImportOrders(orders) {
  return callProductService('batchImportOrders', { orders })
}

// ─── 模型配置 ──────────────────────────────────────────────────────────────────

/**
 * 获取模型配置
 * @returns {Promise<object>}
 */
export async function getModelConfig() {
  return callProductService('getModelConfig')
}

/**
 * 更新模型配置
 * @param {object} config - 模型配置数据
 * @returns {Promise<object>}
 */
export async function updateModelConfig(config) {
  return callProductService('updateModelConfig', config)
}

// ─── 角色权限管理 ──────────────────────────────────────────────────────────────

/**
 * 获取角色列表
 * @returns {Promise<object[]>}
 */
export async function getRoleList() {
  return callProductService('getRoleList')
}

/**
 * 创建角色
 * @param {object} data - { name, description, permissions }
 * @returns {Promise<object>}
 */
export async function createRole(data) {
  return callProductService('createRole', data)
}

/**
 * 更新角色
 * @param {object} data - { roleId, name, description, permissions }
 * @returns {Promise<object>}
 */
export async function updateRole(data) {
  return callProductService('updateRole', data)
}

/**
 * 删除角色
 * @param {string} roleId - 角色 ID
 * @returns {Promise<void>}
 */
export async function deleteRole(roleId) {
  return callProductService('deleteRole', { roleId })
}

/**
 * 获取角色权限
 * @param {string} roleId - 角色 ID
 * @returns {Promise<object>}
 */
export async function getRolePermissions(roleId) {
  return callProductService('getRolePermissions', { roleId })
}

// ─── 审计日志 ──────────────────────────────────────────────────────────────────

/**
 * 创建审计日志
 * @param {object} data - { action, target, detail }
 * @returns {Promise<object>}
 */
export async function createAuditLog(data) {
  return callProductService('createAuditLog', data)
}

/**
 * 获取审计日志列表
 * @param {object} [params] - { page, pageSize, action, startDate, endDate }
 * @returns {Promise<object>}
 */
export async function getAuditLogs(params = {}) {
  return callProductService('getAuditLogs', params)
}

// ─── 分类管理 ──────────────────────────────────────────────────────────────────

/**
 * 获取分类列表
 * @returns {Promise<object[]>}
 */
export async function listCategories() {
  return callProductService('listCategories')
}

/**
 * 创建分类
 * @param {object} data - { name, parentId, sort }
 * @returns {Promise<object>}
 */
export async function createCategory(data) {
  return callProductService('createCategory', data)
}

/**
 * 更新分类
 * @param {object} data - { categoryId, name, parentId, sort }
 * @returns {Promise<object>}
 */
export async function updateCategory(data) {
  return callProductService('updateCategory', data)
}

/**
 * 删除分类
 * @param {string} categoryId - 分类 ID
 * @returns {Promise<void>}
 */
export async function deleteCategory(categoryId) {
  return callProductService('deleteCategory', { categoryId })
}

// ─── 导出 ─────────────────────────────────────────────────────────────────────

/**
 * 导出数据
 * @param {object} [params] - { format, filter, fields }
 * @returns {Promise<object>} 导出结果（含下载链接或 fileID）
 */
export async function exportData(params = {}) {
  return callProductService('exportData', params)
}

// ─── 海报 ─────────────────────────────────────────────────────────────────────

/**
 * 获取海报列表
 * @param {object} [params] - { page, pageSize }
 * @returns {Promise<object>}
 */
export async function getPosterList(params = {}) {
  return callProductService('getPosterList', params)
}

/**
 * 导出海报
 * @param {object} data - { posterIds, format }
 * @returns {Promise<object>}
 */
export async function exportPosters(data) {
  return callProductService('exportPosters', data)
}

export default {
  getQuotaList,
  adjustQuota,
  getDashboardStats,
  getDashboardTrends,
  getDashboardCategories,
  getRecentOrders,
  getPendingOrders,
  processOrder,
  batchImportOrders,
  getModelConfig,
  updateModelConfig,
  getRoleList,
  createRole,
  updateRole,
  deleteRole,
  getRolePermissions,
  createAuditLog,
  getAuditLogs,
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  exportData,
  getPosterList,
  exportPosters,
}
