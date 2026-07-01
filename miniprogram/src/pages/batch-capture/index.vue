<template>
  <view class="page">
    <!-- 拍照/选图区 -->
    <view class="capture-bar">
      <view class="capture-btns">
        <view class="native-btn native-btn--primary" @click="capturePhoto">
          <text class="native-btn-text">📷 连续拍照</text>
        </view>
        <view class="native-btn native-btn--outline" @click="chooseFromAlbum">
          <text class="native-btn-text native-btn-text--outline">🖼️ 相册批量选</text>
        </view>
        <view class="native-btn native-btn--scan" @click="onScanCode">
          <text class="native-btn-text native-btn-text--scan">🔍 扫码录入</text>
        </view>
      </view>
      <text class="capture-hint">已拍 {{ photoList.length }} 张，识别 {{ recognizedCount }}/{{ photoList.length }}</text>
    </view>

    <!-- 语音录入区 -->
    <view class="voice-section">
      <view class="voice-header">
        <text class="voice-title">🎙️ 语音录入</text>
        <text class="voice-hint">{{ voiceHint }}</text>
      </view>
      <view class="voice-row">
        <view
          class="voice-btn"
          :class="{
            'voice-btn--recording': isRecording,
            'voice-btn--processing': voiceProcessing,
          }"
          @touchstart.prevent="startRecording"
          @touchend.prevent="stopRecording"
          @touchcancel.prevent="cancelRecording"
        >
          <text class="voice-btn-icon">{{ voiceProcessing ? '⏳' : (isRecording ? '🔴' : '🎤') }}</text>
          <text class="voice-btn-label">{{ voiceProcessing ? '识别中...' : (isRecording ? '松开停止' : '按住录音') }}</text>
        </view>

        <!-- 实时波形可视化 -->
        <view class="waveform-wrap" v-if="isRecording">
          <canvas
            canvas-id="waveform-canvas"
            id="waveform-canvas"
            class="waveform-canvas"
          />
          <text class="recording-time-inline">{{ recordingSeconds }}s</text>
        </view>

        <!-- 最近识别结果 -->
        <view v-if="lastVoiceText && !isRecording" class="voice-result">
          <text class="voice-result-label">识别结果：</text>
          <text class="voice-result-text">{{ lastVoiceText }}</text>
          <text class="voice-apply-btn" @click="applyVoiceToForm">应用到表单</text>
        </view>
      </view>

      <!-- 录音时长指示（非波形模式下） -->
      <view v-if="isRecording && !showWaveform" class="recording-indicator">
        <view class="recording-dot" />
        <text class="recording-time">{{ recordingSeconds }}s / 60s</text>
      </view>
    </view>

    <!-- 识别中进度 -->
    <view v-if="batchRecognizing" class="batch-progress">
      <text class="batch-progress-text">⏳ 批量识别中，请稍候...</text>
      <view class="progress-bar-wrap">
        <view class="progress-bar-fill" :style="{ width: progressPct + '%' }" />
      </view>
      <text class="progress-text">{{ progressDone }}/{{ progressTotal }}</text>
    </view>

    <!-- 识别结果列表 -->
    <scroll-view
      v-if="resultList.length > 0"
      scroll-y
      class="result-scroll"
    >
      <view
        v-for="(item, idx) in resultList"
        :key="idx"
        class="result-card"
        :class="{ 'result-card--selected': item.selected, 'result-card--error': item.error }"
      >
        <!-- 图片缩略图 -->
        <image
          v-if="item.imagePath"
          :src="item.imagePath"
          class="result-thumb"
          mode="aspectFill"
        />
        <view v-else class="result-thumb result-thumb--empty">
          <text v-if="item._source === 'voice'" style="font-size:40rpx">🎙️</text>
          <text v-else style="font-size:40rpx">📦</text>
        </view>

        <!-- 可编辑字段 -->
        <view class="result-fields">
          <view class="result-field-row">
            <text class="field-label">商品名</text>
            <input
              class="field-input"
              v-model="item.name"
              placeholder="商品名称"
              :disabled="item.saving"
            />
          </view>
          <view class="result-field-row">
            <text class="field-label">价格</text>
            <input
              class="field-input"
              v-model="item.price"
              type="digit"
              placeholder="0.00"
              :disabled="item.saving"
            />
          </view>
          <view class="result-field-row">
            <text class="field-label">标签</text>
            <input
              class="field-input"
              v-model="item.tagsStr"
              placeholder="多个标签逗号分隔"
              :disabled="item.saving"
            />
          </view>
          <view v-if="item.error" class="result-error-hint">
            <text class="error-text">⚠️ {{ item.error }}</text>
            <text class="retry-link" @click="retryOne(idx)">重试</text>
          </view>
        </view>

        <!-- 选中 checkbox -->
        <view class="result-check" @click="toggleSelect(idx)">
          <view class="check-box" :class="{ 'check-box--on': item.selected }">
            <text v-if="item.selected" class="check-mark">✓</text>
          </view>
        </view>

        <!-- 保存状态 -->
        <view v-if="item.saved" class="saved-badge">✓</view>
      </view>
    </scroll-view>

    <!-- 空状态 -->
    <view v-else-if="!batchRecognizing" class="empty-state">
      <text class="empty-icon">📷</text>
      <text class="empty-text">点击上方按钮开始拍照或选图</text>
      <text class="empty-sub">或使用语音录入商品信息</text>
    </view>

    <!-- 底部操作栏 -->
    <view v-if="resultList.length > 0" class="footer-bar">
      <view class="footer-left">
        <text class="select-all" @click="toggleSelectAll">
          {{ allSelected ? '取消全选' : '全选' }}
        </text>
        <text class="select-count">已选 {{ selectedCount }} 项</text>
      </view>
      <view
        class="native-btn native-btn--primary native-btn--footer"
        :class="{ 'native-btn--disabled': selectedCount === 0 || batchSaving }"
        @click="batchSave"
      >
        <text class="native-btn-text">{{ batchSaving ? '入库中...' : '一键入库 (' + selectedCount + ')' }}</text>
      </view>
    </view>

  </view>
</template>

<script setup lang="ts">
import { ref, computed, onUnmounted } from 'vue'
import { addMaterialBatch, uploadImageTiers, callAIService } from '@/utils/cloud.js'
import { recognizeProductFromCloud } from '@/utils/ocr-cloud.js'

const toastRef = ref(null)
const photoList = ref([])
const resultList = ref([])
const batchRecognizing = ref(false)
const batchSaving = ref(false)
const progressDone = ref(0)
const progressTotal = ref(0)

// ── Voice recording state ──────────────────────────────────────────────────────
const isRecording = ref(false)
const voiceProcessing = ref(false)
const lastVoiceText = ref('')
const voiceParsed = ref(null)          // { name, price, tags }
const voiceHint = ref('按住录音按钮，说出商品名称和价格')
const recordingSeconds = ref(0)
const showWaveform = ref(false)
let _recorderManager = null
let _recordingTimer = null
let _waveformTimer = null
let _tempAudioPath = ''

// ── Waveform visualization ─────────────────────────────────────────────────────
const WAVEFORM_BARS = 20
const waveformData = ref(Array(WAVEFORM_BARS).fill(0.1))

function _startWaveform() {
  showWaveform.value = true
  let phase = 0
  _waveformTimer = setInterval(() => {
    // Simulate amplitude with pseudo-random breathing effect
    phase += 0.3
    waveformData.value = Array.from({ length: WAVEFORM_BARS }, (_, i) => {
      const base   = 0.2 + 0.5 * Math.abs(Math.sin(phase + i * 0.5))
      const jitter = (Math.random() - 0.5) * 0.3
      return Math.min(1, Math.max(0.05, base + jitter))
    })
    _drawWaveform()
  }, 100)
}

function _stopWaveform() {
  clearInterval(_waveformTimer)
  _waveformTimer = null
  showWaveform.value = false
}

function _drawWaveform() {
  const ctx = uni.createCanvasContext('waveform-canvas')
  if (!ctx) return
  const W = 180  // canvas width in px (matches CSS)
  const H = 48
  const barW = (W / WAVEFORM_BARS) * 0.6
  const gap  = (W / WAVEFORM_BARS) * 0.4

  ctx.clearRect(0, 0, W, H)

  waveformData.value.forEach((amp, i) => {
    const barH = Math.max(4, amp * H)
    const x    = i * (W / WAVEFORM_BARS) + gap / 2
    const y    = (H - barH) / 2

    // Gradient colour: low => blue, high => red
    const r = Math.round(amp * 200)
    const b = Math.round((1 - amp) * 220)
    ctx.fillStyle = `rgb(${r}, 100, ${b})`
    ctx.fillRect(x, y, barW, barH)
  })

  ctx.draw()
}

// ── Computed ───────────────────────────────────────────────────────────────────
const progressPct = computed(() =>
  progressTotal.value > 0 ? Math.round((progressDone.value / progressTotal.value) * 100) : 0
)
const recognizedCount = computed(() => resultList.value.filter(r => r.name).length)
const selectedCount = computed(() => resultList.value.filter(r => r.selected && !r.saved).length)
const allSelected = computed(() =>
  resultList.value.length > 0 && resultList.value.filter(r => !r.saved).every(r => r.selected)
)

// ── Photos ─────────────────────────────────────────────────────────────────────
function capturePhoto() {
  uni.chooseImage({
    count: 9,
    sourceType: ['camera'],
    success(res) { addPhotos(res.tempFilePaths) },
    fail() {}
  })
}

function chooseFromAlbum() {
  uni.chooseImage({
    count: 9,
    sourceType: ['album'],
    success(res) { addPhotos(res.tempFilePaths) },
    fail() {}
  })
}

async function addPhotos(paths) {
  if (!paths || !paths.length) return
  photoList.value = [...photoList.value, ...paths]
  const newItems = paths.map(p => ({
    imagePath: p, name: '', price: '', tagsStr: '',
    selected: true, saving: false, saved: false, error: '',
  }))
  resultList.value = [...resultList.value, ...newItems]
  await runBatchOCR(newItems, resultList.value.length - newItems.length)
}

async function runBatchOCR(items, offset) {
  batchRecognizing.value = true
  progressDone.value = 0
  progressTotal.value = items.length

  for (let i = 0; i < items.length; i++) {
    const item = resultList.value[offset + i]
    try {
      const result = await recognizeProductFromCloud(item.imagePath)
      item.name    = result.name  || ''
      item.price   = result.price != null ? String(result.price) : ''
      item.tagsStr = Array.isArray(result.tags) ? result.tags.join(',') : ''
      item.error   = ''
    } catch (e) {
      item.error = '识别失败'
      console.error('[BatchCapture] OCR error:', e)
    }
    progressDone.value = i + 1
  }
  batchRecognizing.value = false
}

async function retryOne(idx) {
  const item = resultList.value[idx]
  item.error = ''
  try {
    uni.showLoading({ title: '重新识别...', mask: true })
    const result = await recognizeProductFromCloud(item.imagePath)
    item.name    = result.name  || ''
    item.price   = result.price != null ? String(result.price) : ''
    item.tagsStr = Array.isArray(result.tags) ? result.tags.join(',') : ''
  } catch (e) {
    item.error = '再次识别失败'
  } finally {
    uni.hideLoading()
  }
}

// ── Voice recording ────────────────────────────────────────────────────────────
function _getRecorderManager() {
  if (!_recorderManager) {
    _recorderManager = wx.getRecorderManager()

    _recorderManager.onStart(() => {
      isRecording.value = true
      recordingSeconds.value = 0
      voiceHint.value = '录音中，松开停止...'
      _startWaveform()
      _recordingTimer = setInterval(() => {
        recordingSeconds.value++
        if (recordingSeconds.value >= 60) stopRecording()
      }, 1000)
    })

    _recorderManager.onStop(async (res) => {
      clearInterval(_recordingTimer)
      _stopWaveform()
      isRecording.value = false
      if (res.tempFilePath) {
        _tempAudioPath = res.tempFilePath
        await _sendVoiceToText(res.tempFilePath)
      }
    })

    _recorderManager.onError((err) => {
      clearInterval(_recordingTimer)
      _stopWaveform()
      isRecording.value = false
      voiceProcessing.value = false
      console.error('[Voice] recorder error:', err)
      uni.showToast({ title: '录音失败，请重试', icon: 'none' })
      voiceHint.value = '按住录音按钮，说出商品名称和价格'
    })
  }
  return _recorderManager
}

function startRecording() {
  if (isRecording.value || voiceProcessing.value) return
  try {
    const rm = _getRecorderManager()
    rm.start({
      duration: 60000,
      sampleRate: 16000,
      numberOfChannels: 1,
      encodeBitRate: 48000,
      format: 'mp3',
    })
  } catch (e) {
    console.error('[Voice] start error:', e)
    uni.showToast({ title: '无法启动录音', icon: 'none' })
  }
}

function stopRecording() {
  if (!isRecording.value) return
  try {
    clearInterval(_recordingTimer)
    _getRecorderManager().stop()
  } catch (e) {
    console.error('[Voice] stop error:', e)
  }
}

function cancelRecording() {
  if (!isRecording.value) return
  clearInterval(_recordingTimer)
  _stopWaveform()
  isRecording.value = false
  voiceHint.value = '已取消录音'
  try { _getRecorderManager().stop() } catch (_) {}
  setTimeout(() => { voiceHint.value = '按住录音按钮，说出商品名称和价格' }, 1200)
}

/**
 * 语音转文字 -- 优先调用 ai-service 云函数，降级到直接 DashScope 调用
 */
async function _sendVoiceToText(filePath) {
  voiceProcessing.value = true
  voiceHint.value = '正在识别语音...'

  try {
    // Try cloud function first (ai-service/voiceToText)
    // #ifdef MP-WEIXIN
    try {
      const base64Audio = await _readFileAsBase64(filePath)
      if (base64Audio) {
        const res = await uni.cloud.callFunction({
          name: 'ai-service',
          data: { action: 'voiceToText', data: { audioBase64: base64Audio, format: 'mp3' } }
        })
        const result = res.result || {}
        if (result.code === 0 && result.data) {
          const d = result.data
          const parsed = {
            name:  d.name  || d.text || '',
            price: d.price != null ? String(d.price) : '',
            tags:  Array.isArray(d.tags) ? d.tags : [],
          }
          voiceParsed.value = parsed
          lastVoiceText.value = _describeVoiceResult(parsed)
          voiceHint.value = '识别成功，点击应用到表单填入'
          voiceProcessing.value = false
          return
        }
      }
    } catch (cfErr) {
      console.warn('[Voice] CF voiceToText failed, falling back to direct API:', cfErr)
    }
    // #endif

    // Fallback: direct DashScope call
    await _sendToQwenASR(filePath)
  } catch (e) {
    console.error('[Voice] voiceToText error:', e)
    voiceProcessing.value = false
    voiceHint.value = '识别失败，按住录音按钮重试'
  }
}

async function _sendToQwenASR(filePath) {
  try {
    const base64Audio = await _readFileAsBase64(filePath)
    if (!base64Audio) {
      uni.showToast({ title: '音频读取失败', icon: 'none' })
      voiceProcessing.value = false
      voiceHint.value = '按住录音按钮重试'
      return
    }

    // Route through ai-service cloud function (API key stays server-side)
    const d = await callAIService('voiceToText', { audioBase64: base64Audio, format: 'mp3' })
    const parsed = d ? {
      name:  d.name  || d.text || '',
      price: d.price != null ? String(d.price) : '',
      tags:  Array.isArray(d.tags) ? d.tags : [],
    } : null

    if (parsed && parsed.name) {
      voiceParsed.value = parsed
      lastVoiceText.value = _describeVoiceResult(parsed)
      voiceHint.value = '识别成功，点击应用到表单填入'
    } else {
      lastVoiceText.value = '未识别到商品信息'
      voiceHint.value = '识别结果不完整，请重试'
    }
  } catch (e) {
    console.error('[Voice] ASR error:', e)
    const isRateLimit = e.message && (e.message.includes('429') || e.message.includes('频率'))
    uni.showToast({
      title: isRateLimit ? '请求过于频繁，请稍后重试' : '语音识别失败，请重试',
      icon: 'none',
      duration: 2500,
    })
    voiceHint.value = '识别失败，按住录音按钮重试'
    lastVoiceText.value = ''
  } finally {
    voiceProcessing.value = false
  }
}

function _readFileAsBase64(filePath) {
  return new Promise((resolve) => {
    const fs = wx.getFileSystemManager()
    fs.readFile({
      filePath,
      encoding: 'base64',
      success(res) { resolve(res.data) },
      fail(err) {
        console.error('[Voice] readFile base64 error:', err)
        resolve(null)
      },
    })
  })
}

function _parseVoiceJSON(text) {
  try {
    const match = text.match(/\{[\s\S]*?\}/)
    if (!match) return null
    const obj = JSON.parse(match[0])
    return {
      name:  obj.name  || '',
      price: obj.price != null ? String(obj.price) : '',
      tags:  Array.isArray(obj.tags) ? obj.tags : [],
    }
  } catch (_) {
    return null
  }
}

function _describeVoiceResult(parsed) {
  const parts = []
  if (parsed.name)  parts.push("名称：" + parsed.name + "")
  if (parsed.price) parts.push("价格：¥" + parsed.price + "")
  if (parsed.tags?.length) parts.push("标签：" + parsed.tags.join('、') + "")
  return parts.join('  ') || '识别完成'
}

function applyVoiceToForm() {
  const parsed = voiceParsed.value
  if (!parsed) return

  const newItem = {
    imagePath: '',
    name:      parsed.name  || '',
    price:     parsed.price || '',
    tagsStr:   parsed.tags?.join(',') || '',
    selected:  true,
    saving:    false,
    saved:     false,
    error:     '',
    _source:   'voice',
  }
  resultList.value = [...resultList.value, newItem]

  uni.showToast({ title: '已添加到列表', icon: 'success' })
  lastVoiceText.value = ''
  voiceParsed.value = null
  voiceHint.value = '已添加，可继续录音'
  setTimeout(() => { voiceHint.value = '按住录音按钮，说出商品名称和价格' }, 2000)
}

// ── Select / save ──────────────────────────────────────────────────────────────
function toggleSelect(idx) {
  const item = resultList.value[idx]
  if (!item.saved) item.selected = !item.selected
}

function toggleSelectAll() {
  const target = !allSelected.value
  resultList.value.forEach(item => { if (!item.saved) item.selected = target })
}

async function batchSave() {
  const toSave = resultList.value.filter(r => r.selected && !r.saved)
  if (toSave.length === 0) return
  batchSaving.value = true

  // Upload each item's local image to cloud storage before persisting to DB.
  // Temp paths (wx://tmp/...) expire after the session; we must resolve to
  // permanent cloud:// fileIDs first.  Failures are non-blocking.
  uni.showLoading({ title: "图片上传中 0/" + toSave.length + "", mask: true })
  const uploadedItems = await Promise.all(
    toSave.map(async (item, idx) => {
      let imageUrl = ''
      const localPath = item.imagePath || ''
      if (localPath && !localPath.startsWith('cloud://')) {
        try {
          uni.showLoading({ title: `图片上传中 ${idx + 1}/${toSave.length}`, mask: true })
          const tiers = await uploadImageTiers({ originalPath: localPath, compressedPath: localPath })
          imageUrl = tiers.preview  // persistent cloud:// fileID
        } catch (uploadErr) {
          console.warn('[BatchCapture] image upload failed for item, proceeding without image:', uploadErr)
        }
      } else {
        imageUrl = localPath  // already cloud:// or empty (voice items)
      }
      return {
        name:          item.name || '未命名商品',
        price:         item.price || '0',
        tags:          item.tagsStr ? item.tagsStr.split(/[,，、]/).map(t => t.trim()).filter(Boolean) : [],
        custom_fields: [],
        status:        'pending',
        image_url:     imageUrl,
        relations:     { pairing: [], substitutes: [], recipes: [] },
        _source:       item._source || 'batch_capture',
      }
    })
  )
  uni.hideLoading()

  try {
    await addMaterialBatch(uploadedItems)
    toSave.forEach(item => { item.saved = true; item.selected = false })
    uni.$emit('material_updated')
    uni.showToast({ title: '成功入库 ' + toSave.length + ' 条', icon: 'success' })
  } catch (e) {
    console.error('[BatchCapture] batchSave error:', e)
    uni.showToast({ title: '入库失败，请重试', icon: 'none' })
  } finally {
    batchSaving.value = false
  }
}

// ── Scan code ──────────────────────────────────────────────────────────────────
async function onScanCode() {
  try {
    const res = await uni.scanCode({
      scanType: ['barCode', 'qrCode'],
      autoDecodeCharset: true
    })

    const code = res.result

    // Add scanned item to resultList directly
    const newItem = {
      imagePath: '',
      name: '',
      price: '',
      tagsStr: '',
      selected: true,
      saving: false,
      saved: false,
      error: '',
      _source: 'scan',
      barcode: code,
    }

    // Try to look up product by barcode via cloud
    uni.showLoading({ title: '查询商品...' })
    try {
      const { callProductService } = await import('@/utils/cloud.js')
      const products = await callProductService('listProducts', { barcode: code })
      uni.hideLoading()

      if (products && products.length > 0) {
        const product = products[0]
        newItem.name = product.name || ''
        newItem.price = product.price != null ? String(product.price) : ''
        newItem.tagsStr = Array.isArray(product.tags) ? product.tags.join(',') : ''
        uni.showToast({ title: '已找到商品信息', icon: 'success', duration: 1500 })
      } else {
        uni.showToast({ title: '条码: ' + code, icon: 'none', duration: 2000 })
      }
    } catch (e) {
      uni.hideLoading()
      uni.showToast({ title: '条码: ' + code, icon: 'none', duration: 2000 })
    }

    resultList.value = [...resultList.value, newItem]
  } catch (e) {
    if (e.errMsg && !e.errMsg.includes('cancel')) {
      uni.showToast({ title: '扫码失败', icon: 'none' })
    }
  }
}

// ── Cleanup ────────────────────────────────────────────────────────────────────
onUnmounted(() => {
  clearInterval(_recordingTimer)
  clearInterval(_waveformTimer)
})
</script>

<style scoped>
.page {
  min-height: 100vh;
  background: #f5f7fa;
  padding-bottom: 200rpx;
}

/* Capture bar */
.capture-bar {
  background: #fff;
  padding: 20rpx 24rpx 16rpx;
  border-bottom: 1rpx solid #edf1f7;
}
.capture-btns {
  display: flex;
  flex-direction: row;
  gap: 16rpx;
  margin-bottom: 12rpx;
  flex-wrap: wrap;
}
.capture-hint {
  font-size: 24rpx;
  color: #888;
}

/* Voice section */
.voice-section {
  background: #fff;
  margin: 16rpx 24rpx;
  border-radius: 16rpx;
  padding: 20rpx 24rpx;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.06);
}
.voice-header {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16rpx;
}
.voice-title {
  font-size: 28rpx;
  font-weight: 700;
  color: #1a1a1a;
}
.voice-hint {
  font-size: 22rpx;
  color: #888;
  flex: 1;
  margin-left: 16rpx;
  text-align: right;
}
.voice-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 20rpx;
}
.voice-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 140rpx;
  height: 140rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #e8f0ff, #d0e0ff);
  border: 3rpx solid #b0c4f0;
  gap: 8rpx;
  flex-shrink: 0;
  transition: all 0.15s;
}
.voice-btn--recording {
  background: linear-gradient(135deg, #ffe0e0, #ffb0b0);
  border-color: #ff6666;
  transform: scale(1.08);
}
.voice-btn--processing {
  background: linear-gradient(135deg, #fff5e0, #ffe0a0);
  border-color: #ffb300;
}
.voice-btn-icon {
  font-size: 48rpx;
}
.voice-btn-label {
  font-size: 20rpx;
  color: #444;
  font-weight: 600;
  text-align: center;
}

/* Waveform canvas */
.waveform-wrap {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: #f0f7ff;
  border-radius: 12rpx;
  padding: 12rpx 16rpx;
  gap: 6rpx;
}
.waveform-canvas {
  width: 180px;
  height: 48px;
}
.recording-time-inline {
  font-size: 22rpx;
  color: #1677ff;
  font-weight: 700;
}

.voice-result {
  flex: 1;
  background: #f0f7ff;
  border-radius: 12rpx;
  padding: 16rpx 20rpx;
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}
.voice-result-label {
  font-size: 22rpx;
  color: #888;
}
.voice-result-text {
  font-size: 26rpx;
  color: #1a1a1a;
  font-weight: 600;
  line-height: 1.5;
}
.voice-apply-btn {
  font-size: 24rpx;
  color: #1677ff;
  font-weight: 700;
  margin-top: 4rpx;
  text-decoration: underline;
}
.recording-indicator {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 10rpx;
  margin-top: 12rpx;
  justify-content: center;
}
.recording-dot {
  width: 16rpx;
  height: 16rpx;
  border-radius: 50%;
  background: #ff4d4f;
  animation: blink 0.8s infinite;
}
@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.2; }
}
.recording-time {
  font-size: 22rpx;
  color: #ff4d4f;
  font-weight: 600;
}

/* Progress */
.batch-progress {
  padding: 24rpx 32rpx;
  background: #fff;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12rpx;
}
.progress-bar-wrap {
  width: 100%;
  height: 8rpx;
  background: #e8edf5;
  border-radius: 999rpx;
  overflow: hidden;
}
.progress-bar-fill {
  height: 100%;
  background: #1677ff;
  border-radius: 999rpx;
  transition: width 0.3s;
}
.progress-text { font-size: 24rpx; color: #888; }

/* Result list */
.result-scroll { height: calc(100vh - 400rpx); }
.result-card {
  display: flex;
  flex-direction: row;
  background: #fff;
  margin: 12rpx 24rpx;
  border-radius: 16rpx;
  overflow: hidden;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.06);
  border: 2rpx solid transparent;
  position: relative;
  align-items: stretch;
}
.result-card--selected { border-color: #1677ff; }
.result-card--error    { border-color: #ff4d4f; }
.result-thumb {
  width: 160rpx; height: 160rpx; flex-shrink: 0;
  background: #f0f4ff;
  display: flex; align-items: center; justify-content: center;
  font-size: 60rpx;
}
.result-thumb--empty { background: linear-gradient(135deg, #e0e7ff, #f0f4ff); }
.result-fields {
  flex: 1; padding: 16rpx 16rpx 16rpx 20rpx;
  display: flex; flex-direction: column; gap: 8rpx; justify-content: center;
}
.result-field-row {
  display: flex; flex-direction: row; align-items: center; gap: 8rpx;
}
.field-label { width: 80rpx; font-size: 22rpx; color: #888; flex-shrink: 0; }
.field-input {
  flex: 1; font-size: 26rpx; color: #1a1a1a;
  border: none; border-bottom: 1rpx solid #eee; padding: 4rpx 0;
}
.result-error-hint {
  display: flex; flex-direction: row; align-items: center; gap: 12rpx; margin-top: 4rpx;
}
.error-text  { font-size: 22rpx; color: #ff4d4f; }
.retry-link  { font-size: 22rpx; color: #1677ff; text-decoration: underline; }
.result-check {
  width: 80rpx; display: flex; align-items: center; justify-content: center; flex-shrink: 0;
}
.check-box {
  width: 44rpx; height: 44rpx; border-radius: 50%;
  border: 3rpx solid #d0d8e8;
  display: flex; align-items: center; justify-content: center;
  background: #f5f7fa;
}
.check-box--on { background: #1677ff; border-color: #1677ff; }
.check-mark    { color: #fff; font-size: 26rpx; font-weight: 700; }
.saved-badge   { position: absolute; top: 12rpx; left: 12rpx; font-size: 32rpx; }

/* Empty state */
.empty-state {
  display: flex; flex-direction: column; align-items: center;
  padding: 80rpx 40rpx; gap: 16rpx;
}
.empty-icon { font-size: 80rpx; }
.empty-text { font-size: 30rpx; font-weight: 600; color: #333; }
.empty-sub  { font-size: 24rpx; color: #aaa; text-align: center; }

/* Footer bar */
.footer-bar {
  position: fixed; bottom: 0; left: 0; right: 0;
  display: flex; flex-direction: row; align-items: center;
  justify-content: space-between;
  padding: 16rpx 24rpx;
  padding-bottom: calc(16rpx + env(safe-area-inset-bottom));
  background: #fff;
  box-shadow: 0 -2rpx 12rpx rgba(0,0,0,0.08);
}
.footer-left { display: flex; flex-direction: row; align-items: center; gap: 16rpx; }
.select-all  { font-size: 26rpx; color: #1677ff; }
.select-count { font-size: 24rpx; color: #888; }

/* Scan button */
.native-btn--scan {
  background: #f0f7ff;
  border: 2rpx solid #1677ff;
  border-radius: 12rpx;
  padding: 16rpx 20rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.native-btn-text--scan {
  color: #1677ff;
  font-size: 28rpx;
  font-weight: 600;
}
</style>
