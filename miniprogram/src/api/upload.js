/**
 * api/upload.js — 图片上传 API 层
 *
 * 封装 utils/cloud.js 中的三层图片上传函数，
 * 提供统一的图片上传接口。
 */

import {
  uploadImageTiers as cloudUploadImageTiers,
  chooseAndUploadImage as cloudChooseAndUploadImage,
} from '@/utils/cloud.js'

/**
 * 三层云端图片上传（thumbnail / preview / original）
 * @param {object} opts - 上传选项
 * @param {string} opts.originalPath - 原始文件路径
 * @param {string} opts.compressedPath - 压缩文件路径
 * @param {string} [opts.prefix='materials'] - 云存储前缀
 * @returns {Promise<{ thumbnail: string, preview: string, original: string }>}
 */
export async function uploadImageTiers(opts) {
  return cloudUploadImageTiers(opts)
}

/**
 * 选图并上传三层（封装 wx.chooseMedia）
 * @param {'camera'|'album'|string[]} [sourceType=['camera','album']] - 来源类型
 * @returns {Promise<{ imagePaths: { thumbnail: string, preview: string, original: string }, tempPath: string }>}
 */
export function chooseAndUploadImage(sourceType) {
  return cloudChooseAndUploadImage(sourceType)
}

export default {
  uploadImageTiers,
  chooseAndUploadImage,
}
