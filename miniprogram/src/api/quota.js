/**
 * api/quota.js — 配额与用量管理 API 层
 *
 * 封装 utils/cloud.js 中的会员分级与用量统计函数，
 * 提供统一的配额检查与用量追踪接口。
 */

import {
  checkMaterialLimit as cloudCheckMaterialLimit,
  checkOCRLimit as cloudCheckOCRLimit,
  checkAILimit as cloudCheckAILimit,
  trackOCRUsage as cloudTrackOCRUsage,
  trackAIUsage as cloudTrackAIUsage,
  getDailyOCRCount as cloudGetDailyOCRCount,
  getDailyAICount as cloudGetDailyAICount,
} from '@/utils/cloud.js'

/**
 * 检查素材数量是否达到免费版上限
 * @returns {Promise<boolean>} true = 未达上限可继续，false = 已达上限
 */
export async function checkMaterialLimit() {
  return cloudCheckMaterialLimit()
}

/**
 * 检查今日 OCR 使用次数是否达到上限
 * @returns {boolean} true = 未达上限可继续，false = 已达上限
 */
export function checkOCRLimit() {
  return cloudCheckOCRLimit()
}

/**
 * 检查今日 AI 文案使用次数是否达到上限
 * @returns {boolean} true = 未达上限可继续，false = 已达上限
 */
export function checkAILimit() {
  return cloudCheckAILimit()
}

/**
 * 记录一次 OCR 使用
 * @returns {number} 今日已使用次数
 */
export function trackOCRUsage() {
  return cloudTrackOCRUsage()
}

/**
 * 记录一次 AI 文案使用
 * @returns {number} 今日已使用次数
 */
export function trackAIUsage() {
  return cloudTrackAIUsage()
}

/**
 * 获取今日 OCR 已使用次数
 * @returns {number}
 */
export function getDailyOCRCount() {
  return cloudGetDailyOCRCount()
}

/**
 * 获取今日 AI 文案已使用次数
 * @returns {number}
 */
export function getDailyAICount() {
  return cloudGetDailyAICount()
}

export default {
  checkMaterialLimit,
  checkOCRLimit,
  checkAILimit,
  trackOCRUsage,
  trackAIUsage,
  getDailyOCRCount,
  getDailyAICount,
}
