/**
 * api/ai.js — AI 服务 API 层
 *
 * 封装 callAIService 调用 ai-service 云函数，
 * 涵盖 OCR、文案生成、语音转文字、智能洞察、海报生成、模型测试、用量统计等。
 */

import { callAIService } from '@/utils/cloud.js'

/**
 * OCR 图片识别
 * @param {object} data - { imageUrl: string, type?: string }
 * @returns {Promise<object>} 识别结果
 */
export async function ocrImage(data) {
  return callAIService('ocrImage', data)
}

/**
 * AI 生成文案
 * @param {object} data - { product: object, tone?: string, industry?: string }
 * @returns {Promise<object>} 生成的文案
 */
export async function generateCopy(data) {
  return callAIService('generateCopy', data)
}

/**
 * 语音转文字
 * @param {object} data - { audioUrl: string, format?: string }
 * @returns {Promise<object>} 转换结果
 */
export async function voiceToText(data) {
  return callAIService('voiceToText', data)
}

/**
 * 生成智能洞察
 * @param {object} data - { materials?: object[], period?: string }
 * @returns {Promise<object>} 洞察结果
 */
export async function generateInsight(data) {
  return callAIService('generateInsight', data)
}

/**
 * AI 生成海报
 * @param {object} data - { product: object, template?: string, style?: string }
 * @returns {Promise<object>} 海报数据
 */
export async function generatePoster(data) {
  return callAIService('generatePoster', data)
}

/**
 * 测试模型连接
 * @param {object} [data] - { model?: string }
 * @returns {Promise<object>} 连接测试结果
 */
export async function testModelConnection(data = {}) {
  return callAIService('testModelConnection', data)
}

/**
 * 获取 AI 用量统计
 * @param {object} [params] - { period?: string, startDate?: string, endDate?: string }
 * @returns {Promise<object>} 用量统计数据
 */
export async function getUsageStats(params = {}) {
  return callAIService('getUsageStats', params)
}

/**
 * 获取 AI 消费排行
 * @param {object} [params] - { limit?: number, period?: string }
 * @returns {Promise<object[]>} 消费排行列表
 */
export async function getTopConsumers(params = {}) {
  return callAIService('getTopConsumers', params)
}

export default {
  ocrImage,
  generateCopy,
  voiceToText,
  generateInsight,
  generatePoster,
  testModelConnection,
  getUsageStats,
  getTopConsumers,
}
