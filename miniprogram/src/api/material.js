/**
 * api/material.js — 素材管理 API 层
 *
 * 封装 utils/cloud.js 中的素材 CRUD 函数，
 * 统一通过 callProductService 调用 product-service 云函数。
 */

import {
  callProductService,
  addMaterial as cloudAddMaterial,
  addMaterialBatch as cloudAddMaterialBatch,
  getMaterials as cloudGetMaterials,
  deleteMaterial as cloudDeleteMaterial,
  updateMaterial as cloudUpdateMaterial,
  updateMaterialStatus as cloudUpdateMaterialStatus,
  batchUpdate as cloudBatchUpdate,
  getMaterialQRCode as cloudGetMaterialQRCode,
} from '@/utils/cloud.js'

/**
 * 添加素材
 * @param {object} data - 素材数据 { name, price, tags, custom_fields, image_url, status, relations }
 * @returns {Promise<{ id: string }>}
 */
export async function addMaterial(data) {
  return cloudAddMaterial(data)
}

/**
 * 批量添加素材
 * @param {object[]} dataArray - 素材数据数组
 * @param {Function} [onProgress] - 进度回调 (current, total)
 * @returns {Promise<{ success: number, fail: number }>}
 */
export async function addMaterialBatch(dataArray, onProgress) {
  return cloudAddMaterialBatch(dataArray, onProgress)
}

/**
 * 获取素材列表
 * @param {object} [filter] - 过滤条件 { status, keyword }
 * @returns {Promise<object[]>}
 */
export async function getMaterials(filter = {}) {
  return cloudGetMaterials(filter)
}

/**
 * 删除素材
 * @param {string} id - 素材 ID
 * @returns {Promise<void>}
 */
export async function deleteMaterial(id) {
  return cloudDeleteMaterial(id)
}

/**
 * 更新素材
 * @param {string} id - 素材 ID
 * @param {object|string} changes - 更新内容或状态字符串
 * @returns {Promise<void>}
 */
export async function updateMaterial(id, changes) {
  return cloudUpdateMaterial(id, changes)
}

/**
 * 更新素材状态
 * @param {string} id - 素材 ID
 * @param {string} newStatus - 新状态 ('pending' | 'active' | 'archived')
 * @returns {Promise<void>}
 */
export async function updateMaterialStatus(id, newStatus) {
  return cloudUpdateMaterialStatus(id, newStatus)
}

/**
 * 批量更新素材
 * @param {string[]} ids - 素材 ID 数组
 * @param {object} changes - 更新内容
 * @returns {Promise<number>} 成功更新的数量
 */
export async function batchUpdate(ids, changes) {
  return cloudBatchUpdate(ids, changes)
}

/**
 * 获取素材小程序码
 * @param {string} materialId - 素材 ID
 * @returns {Promise<string|null>} 云存储 fileID 或 null
 */
export async function getMaterialQRCode(materialId) {
  return cloudGetMaterialQRCode(materialId)
}

export default {
  addMaterial,
  addMaterialBatch,
  getMaterials,
  deleteMaterial,
  updateMaterial,
  updateMaterialStatus,
  batchUpdate,
  getMaterialQRCode,
}
