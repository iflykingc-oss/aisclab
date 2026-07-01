// cloudfunctions/getWxacode/index.js
// 云函数：生成商品专属小程序码
// 调用 wxacode.getUnlimited 接口

const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

exports.main = async (event, context) => {
  const { scene, page } = event
  // scene = 商品 ID (URL encoded)
  // page = 'pages/verify/index' (landing page)
  try {
    const result = await cloud.openapi.wxacode.getUnlimited({
      scene: scene || '',
      page: page || 'pages/index/index',
      check_path: false,
      env_version: 'release',
      width: 280,
      is_hyaline: true,    // transparent background
    })
    // result.buffer is the QR code image buffer
    // Upload to cloud storage and return URL
    const uploadRes = await cloud.uploadFile({
      cloudPath: `qrcodes/${scene}_${Date.now()}.png`,
      fileContent: result.buffer,
    })
    return {
      code: 0,
      fileID: uploadRes.fileID,
    }
  } catch (err) {
    console.error('[getWxacode] error:', err)
    return { code: -1, error: err.message || String(err) }
  }
}
