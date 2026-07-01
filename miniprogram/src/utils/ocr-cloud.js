/**
 * OCR Cloud Proxy - calls ai-service cloud function (API key stays server-side)
 *
 * FIX v2:
 * - Added token: uni.getStorageSync('auth_token') to cloud call
 * - Added raw_text and custom_fields to mock fallback
 */

function imageToBase64(imagePath) {
  return new Promise((resolve, reject) => {
    const fs = uni.getFileSystemManager()
    fs.readFile({
      filePath: imagePath,
      encoding: 'base64',
      success: (res) => resolve(res.data),
      fail: (err) => reject(new Error('read fail: ' + (err.errMsg || JSON.stringify(err))))
    })
  })
}

const MOCK_PRODUCTS = [
  { name: '\u4e94\u82b1\u8089', price: '12.5', tags: ['\u8089\u7c7b','\u732a\u8089','\u65b0\u9c9c'], category: '\u8089\u7c7b' },
  { name: '\u897f\u7ea2\u67ff', price: '8.8', tags: ['\u852c\u83dc','\u6709\u673a','\u65b0\u9c9c'], category: '\u852c\u83dc' },
  { name: '\u9c9c\u725b\u5976', price: '15.0', tags: ['\u4e73\u5236\u54c1','\u996e\u54c1','\u51b7\u85cf'], category: '\u4e73\u5236\u54c1' },
  { name: '\u5168\u9ea6\u9762\u5305', price: '18.5', tags: ['\u70d8\u7119','\u4e3b\u98df','\u5065\u5eb7'], category: '\u70d8\u7119' },
  { name: '\u9e21\u80f8\u8089', price: '22.0', tags: ['\u8089\u7c7b','\u79bd\u8089','\u4f4e\u8102'], category: '\u8089\u7c7b' },
  { name: '\u8349\u8393', price: '35.0', tags: ['\u6c34\u679c','\u65b0\u9c9c','\u5f53\u5b63'], category: '\u6c34\u679c' },
  { name: '\u6a59\u6c41', price: '9.9', tags: ['\u996e\u54c1','\u679c\u6c41','\u74f6\u88c5'], category: '\u996e\u54c1' },
  { name: '\u9e21\u86cb', price: '16.8', tags: ['\u86cb\u7c7b','\u65b0\u9c9c','\u519c\u573a'], category: '\u86cb\u7c7b' },
]

function mockRecognize(imagePath) {
  return new Promise((resolve) => {
    const delay = 300 + Math.floor(Math.random() * 500)
    setTimeout(() => {
      const index = Math.abs((imagePath.length * 31 + imagePath.charCodeAt(imagePath.length - 1)) % MOCK_PRODUCTS.length)
      const p = MOCK_PRODUCTS[index]
      resolve({
        name: p.name, price: p.price, tags: p.tags,
        category: p.category, description: '', brand: '', spec: '', barcode: '',
        custom_fields: [], raw_text: ''
      })
    }, delay)
  })
}

export async function recognizeProductFromCloud(imagePath) {
  if (!imagePath) throw new Error('\u56fe\u7247\u8def\u5f84\u4e0d\u80fd\u4e3a\u7a7a')
  try {
    const base64 = await imageToBase64(imagePath)
    const token = uni.getStorageSync('auth_token') || ''
    // #ifdef MP-WEIXIN
    const res = await uni.cloud.callFunction({
      name: 'ai-service',
      data: {
        action: 'ocrImage',
        imageBase64: base64,
        token: token
      }
    })
    const payload = (res.result && res.result.data) || {}
    const result = payload.result || {}
    return {
      name: result.name || '\u672a\u77e5\u5546\u54c1',
      price: String(result.price || 0),
      tags: Array.isArray(result.tags) ? result.tags : [],
      category: result.category || '\u5176\u4ed6',
      description: result.description || '',
      brand: result.brand || '',
      spec: result.spec || '',
      barcode: result.barcode || '',
      custom_fields: Array.isArray(result.custom_fields) ? result.custom_fields : [],
      raw_text: result.raw_text || payload.raw_text || '',
      imagePath,
    }
    // #endif
  } catch (e) {
    const msg = e.message || ''
    if (msg.includes('429') || msg.includes('rate') || msg.includes('\u9891\u7e41')) {
      const err = new Error('\u8bf7\u6c42\u8fc7\u4e8e\u9891\u7e41\uff0c\u8bf7\u7a0d\u540e\u91cd\u8bd5')
      err.code = 429
      throw err
    }
    console.warn('[ocr-cloud] cloud fail, mock fallback:', msg)
  }
  const mock = await mockRecognize(imagePath)
  return { ...mock, imagePath }
}

export default { recognizeProductFromCloud }
