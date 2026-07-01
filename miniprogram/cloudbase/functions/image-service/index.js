/**
 * cloudbase/functions/image-service/index.js
 * ─────────────────────────────────────────────────────────────────────────────
 * 图片处理云函数 — 使用 Jimp 生成三层图片资产
 *
 * 触发方式: wx.cloud.callFunction({ name: 'image-service', data: { action, data } })
 *
 * Actions:
 *   processImages — 读取云存储图片，生成三层变体并上传：
 *                   thumbnail 300×300 q60
 *                   hd        1200px longest-side q80
 *                   original  原始尺寸 q95
 *
 * data 参数:
 *   fileID  {string}  云存储 fileID（cloud://...）或网络 URL
 *   prefix  {string}  云存储路径前缀，默认 'materials'
 *
 * 返回:
 *   { code: 0, data: { thumbnail, hd, original } }  — 三个云存储 fileID
 */

const cloud = require('wx-server-sdk')
const Jimp  = require('jimp')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

// ─── Constants ────────────────────────────────────────────────────────────────
const THUMB_SIZE  = 300   // thumbnail: cover-crop to 300×300
const HD_MAX      = 1200  // hd: longest side ≤ 1200px
const ORIG_Q      = 95    // original quality
const HD_Q        = 80    // hd quality
const THUMB_Q     = 60    // thumbnail quality

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Download cloud storage file → raw Buffer
 * @param {string} fileID  cloud:// fileID
 * @returns {Promise<Buffer>}
 */
async function downloadCloudFile(fileID) {
  const res = await cloud.downloadFile({ fileID })
  // res.fileContent is a Buffer in Node.js cloud function env
  return res.fileContent
}

/**
 * Upload a Buffer to cloud storage
 * @param {Buffer} buffer
 * @param {string} cloudPath
 * @returns {Promise<string>}  uploaded fileID
 */
async function uploadBuffer(buffer, cloudPath) {
  const res = await cloud.uploadFile({
    cloudPath,
    fileContent: buffer,
  })
  return res.fileID
}

/**
 * Generate a unique path string  e.g. materials/1713312000000_a1b2c3_thumb.jpg
 */
function makeCloudPath(prefix, ts, rand, suffix) {
  return `${prefix}/${ts}_${rand}_${suffix}.jpg`
}

// ─── processImages ────────────────────────────────────────────────────────────

/**
 * Read one image (fileID or URL) and produce three quality tiers.
 * Returns { thumbnail, hd, original } fileIDs.
 */
async function processImages({ fileID, prefix = 'materials' }) {
  if (!fileID) {
    return { code: 400, message: 'fileID is required' }
  }

  const ts   = Date.now()
  const rand = Math.random().toString(36).slice(2, 8)

  // ── Step 1: get the raw image buffer ─────────────────────────
  let srcBuffer
  try {
    if (String(fileID).startsWith('cloud://')) {
      srcBuffer = await downloadCloudFile(fileID)
    } else {
      // Treat as network URL — Jimp can read URLs directly
      const image = await Jimp.read(fileID)
      srcBuffer = await image.getBufferAsync(Jimp.MIME_JPEG)
    }
  } catch (e) {
    console.error('[image-service] download failed:', e)
    return { code: 500, message: 'Failed to download source image: ' + e.message }
  }

  // ── Step 2: load with Jimp ───────────────────────────────────
  let src
  try {
    src = await Jimp.read(srcBuffer)
  } catch (e) {
    console.error('[image-service] Jimp.read failed:', e)
    return { code: 500, message: 'Failed to decode image: ' + e.message }
  }

  // ── Step 3: thumbnail 300×300 cover-crop, q60 ────────────────
  let thumbBuf
  try {
    thumbBuf = await src
      .clone()
      .cover(THUMB_SIZE, THUMB_SIZE)     // centre-crop to square
      .quality(THUMB_Q)
      .getBufferAsync(Jimp.MIME_JPEG)
  } catch (e) {
    console.error('[image-service] thumbnail generation failed:', e)
    return { code: 500, message: 'Thumbnail generation failed: ' + e.message }
  }

  // ── Step 4: hd — longest side ≤ 1200px, q80 ─────────────────
  let hdBuf
  try {
    const { width, height } = src.bitmap
    let hdImg = src.clone()
    if (width > HD_MAX || height > HD_MAX) {
      if (width >= height) {
        hdImg = hdImg.resize(HD_MAX, Jimp.AUTO)
      } else {
        hdImg = hdImg.resize(Jimp.AUTO, HD_MAX)
      }
    }
    hdBuf = await hdImg.quality(HD_Q).getBufferAsync(Jimp.MIME_JPEG)
  } catch (e) {
    console.error('[image-service] hd generation failed:', e)
    return { code: 500, message: 'HD generation failed: ' + e.message }
  }

  // ── Step 5: original — keep dimensions, q95 ──────────────────
  let origBuf
  try {
    origBuf = await src.clone().quality(ORIG_Q).getBufferAsync(Jimp.MIME_JPEG)
  } catch (e) {
    console.error('[image-service] original generation failed:', e)
    return { code: 500, message: 'Original re-encode failed: ' + e.message }
  }

  // ── Step 6: upload all three in parallel ─────────────────────
  let thumbID, hdID, origID
  try {
    ;[thumbID, hdID, origID] = await Promise.all([
      uploadBuffer(thumbBuf, makeCloudPath(prefix, ts, rand, 'thumb')),
      uploadBuffer(hdBuf,    makeCloudPath(prefix, ts, rand, 'hd')),
      uploadBuffer(origBuf,  makeCloudPath(prefix, ts, rand, 'orig')),
    ])
  } catch (e) {
    console.error('[image-service] upload failed:', e)
    return { code: 500, message: 'Upload failed: ' + e.message }
  }

  return {
    code: 0,
    data: {
      thumbnail: thumbID,
      hd:        hdID,
      original:  origID,
    },
  }
}

// ─── Main handler ─────────────────────────────────────────────────────────────
exports.main = async (event, context) => {
  const { action, data = {} } = event

  try {
    switch (action) {
      case 'processImages':
        return await processImages(data)

      case 'ping':
        return { code: 0, data: { pong: true, ts: Date.now() } }

      default:
        return { code: 400, message: `Unknown action: ${action}` }
    }
  } catch (err) {
    console.error('[image-service] unhandled error:', err)
    return { code: 500, message: err.message || 'Internal error' }
  }
}
