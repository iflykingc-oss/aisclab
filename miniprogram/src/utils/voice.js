/**
 * voice.js — 语音录入工具
 * ─────────────────────────────────────────────────────────────────────────────
 * 封装微信小程序录音 + 云存储上传 + AI 转写流程。
 *
 * 使用方式（verify/index.vue）：
 *   import { startRecord, stopRecord, uploadAndTranscribe } from '@/utils/voice.js'
 *
 *   await startRecord()          // 开始录音（请求权限）
 *   const path = await stopRecord()   // 停止录音，返回临时文件路径
 *   const text = await uploadAndTranscribe(path)  // 上传 + 转写，返回文本
 *
 * 设计原则：
 *   - RecorderManager 单例，避免重复创建
 *   - 上传用随机文件名 + 临时前缀，方便云端清理
 *   - 权限拒绝/网络错误/识别失败均抛出带 code 的 Error
 *   - 不依赖全局 window / Node.js，纯小程序 API
 */

// #ifdef MP-WEIXIN

// ─── RecorderManager 单例 ─────────────────────────────────────────────────────
let _rm = null

function getRM() {
  if (!_rm) _rm = wx.getRecorderManager()
  return _rm
}

// 录音配置：16 kHz mono mp3，单次最长 60s
const RECORD_OPTIONS = {
  duration:   60000,   // 最长 60s（单位毫秒）
  sampleRate: 16000,   // 16 kHz，Paraformer 推荐
  numberOfChannels: 1, // 单声道
  encodeBitRate: 48000,
  format: 'mp3',
}

// ─── 内部状态 ─────────────────────────────────────────────────────────────────
let _resolveStop = null
let _rejectStop  = null
let _isRecording = false

// ─── 绑定事件（只绑一次） ─────────────────────────────────────────────────────
function _bindRMEvents() {
  const rm = getRM()

  rm.onStop((res) => {
    _isRecording = false
    if (_resolveStop) {
      _resolveStop(res.tempFilePath)
      _resolveStop = null
      _rejectStop  = null
    }
  })

  rm.onError((err) => {
    _isRecording = false
    if (_rejectStop) {
      const e = new Error(err.errMsg || '录音发生错误')
      e.code = 'RECORD_ERROR'
      _rejectStop(e)
      _resolveStop = null
      _rejectStop  = null
    }
  })

  // 超时自动停止时触发 onStop，无需额外处理
}

// 执行一次绑定
_bindRMEvents()

// ─── 权限请求 ─────────────────────────────────────────────────────────────────
/**
 * 请求录音权限。
 * 如用户拒绝，抛出 code=PERMISSION_DENIED 的 Error。
 */
function _requestRecordPermission() {
  return new Promise((resolve, reject) => {
    // 先检查当前权限状态
    wx.getSetting({
      success(settingRes) {
        const authRecord = settingRes.authSetting['scope.record']

        if (authRecord === true) {
          // 已授权
          return resolve()
        }

        if (authRecord === false) {
          // 用户已明确拒绝过，引导去设置
          wx.showModal({
            title: '需要麦克风权限',
            content: '语音录入需要麦克风权限，请在设置中开启。',
            confirmText: '去设置',
            cancelText: '取消',
            success(modalRes) {
              if (modalRes.confirm) {
                wx.openSetting({
                  success() { resolve() },
                  fail()    {
                    const e = new Error('用户取消授权设置')
                    e.code = 'PERMISSION_DENIED'
                    reject(e)
                  }
                })
              } else {
                const e = new Error('用户拒绝麦克风权限')
                e.code = 'PERMISSION_DENIED'
                reject(e)
              }
            }
          })
          return
        }

        // authRecord === undefined → 未曾申请，需发起授权
        wx.authorize({
          scope: 'scope.record',
          success() { resolve() },
          fail()    {
            const e = new Error('用户拒绝麦克风权限')
            e.code = 'PERMISSION_DENIED'
            reject(e)
          }
        })
      },
      fail() {
        // getSetting 失败时乐观通过，由录音 API 本身再次请求
        resolve()
      }
    })
  })
}

// ─── 公开 API ─────────────────────────────────────────────────────────────────

/**
 * 开始录音。
 * - 申请麦克风权限
 * - 启动 RecorderManager
 * @returns {Promise<void>}
 */
export async function startRecord() {
  if (_isRecording) {
    console.warn('[voice] already recording, ignoring startRecord()')
    return
  }

  await _requestRecordPermission()

  return new Promise((resolve, reject) => {
    const rm = getRM()

    // 短暂延迟确保事件已绑定
    rm.onStart(() => {
      _isRecording = true
      resolve()
    })

    rm.onError((err) => {
      const e = new Error(err.errMsg || '录音启动失败')
      e.code = 'RECORD_ERROR'
      reject(e)
    })

    rm.start(RECORD_OPTIONS)
  })
}

/**
 * 停止录音。
 * @returns {Promise<string>}  临时文件路径（tempFilePath）
 */
export function stopRecord() {
  return new Promise((resolve, reject) => {
    if (!_isRecording) {
      // 未处于录音状态，直接 reject
      const e = new Error('当前未在录音状态')
      e.code = 'NOT_RECORDING'
      return reject(e)
    }

    _resolveStop = resolve
    _rejectStop  = reject
    getRM().stop()
  })
}

/**
 * 上传录音文件到云存储，再调用 ai-service 转写。
 * @param {string} tempFilePath  uni/wx 录音临时路径
 * @returns {Promise<string>}  识别出的文字
 */
export async function uploadAndTranscribe(tempFilePath) {
  if (!tempFilePath) {
    const e = new Error('无效的录音文件路径')
    e.code = 'INVALID_PATH'
    throw e
  }

  // 1. 上传到微信云存储
  //    使用固定前缀 voice_tmp/ + 时间戳随机名，便于定期清理
  const cloudPath = `voice_tmp/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.mp3`

  let fileID
  try {
    const uploadRes = await new Promise((resolve, reject) => {
      uni.cloud.uploadFile({
        cloudPath,
        filePath: tempFilePath,
        success: resolve,
        fail:    reject,
      })
    })
    fileID = uploadRes.fileID
  } catch (uploadErr) {
    console.error('[voice] 上传失败:', uploadErr)
    const e = new Error('录音上传失败，请检查网络连接')
    e.code = 'UPLOAD_FAILED'
    throw e
  }

  // 2. 调用 ai-service voiceToText（注入 token 由 callAIService 处理）
  let text
  try {
    // 动态导入 cloud.js 避免循环依赖
    const { callAIService } = await import('@/utils/cloud.js')
    const result = await callAIService('voiceToText', {
      fileUrl:    fileID,   // cloud:// fileID，ai-service 侧调用 getTempFileURL
      format:     'mp3',
      sampleRate: 16000,
    })
    text = result?.text || ''
  } catch (aiErr) {
    console.error('[voice] 转写失败:', aiErr)
    const e = new Error(aiErr.message || '语音识别失败，请重试')
    e.code = 'TRANSCRIBE_FAILED'
    throw e
  }

  // 3. 异步删除云存储临时文件（不阻塞主流程，失败仅打日志）
  uni.cloud.deleteFile({ fileList: [fileID] }).catch(
    (delErr) => console.warn('[voice] 临时文件删除失败（不影响功能）:', delErr)
  )

  if (!text) {
    const e = new Error('识别结果为空，请重新录音并说清楚')
    e.code = 'EMPTY_RESULT'
    throw e
  }

  return text
}

// #endif

// ─── 非微信平台占位（避免 import 报错） ──────────────────────────────────────
// #ifndef MP-WEIXIN
export async function startRecord() {
  throw new Error('语音录入仅支持微信小程序')
}
export async function stopRecord() {
  throw new Error('语音录入仅支持微信小程序')
}
export async function uploadAndTranscribe() {
  throw new Error('语音录入仅支持微信小程序')
}
// #endif
