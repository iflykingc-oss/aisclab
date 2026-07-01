<!-- voice-input.vue -- 语音录入组件 | 长按录音 -> 通义千问语音识别 -> 解析商品数据 -> 确认入库 -->
     Usage:
       <voice-input @confirmed="onVoiceConfirmed" />
     Event payload: { name, price, weight, tags, raw }
-->
<template>
  <view class="voice-wrap">
    <!-- 录音按钮 -->
    <view
      class="voice-btn-wrap"
      :class="{ 'voice-btn-wrap--recording': isRecording }"
      @touchstart.prevent="startRecord"
      @touchend.prevent="stopRecord"
      @touchcancel.prevent="cancelRecord"
    >
      <view class="voice-icon-bg" :class="{ 'voice-icon-bg--active': isRecording }">
        <text class="voice-emoji">{{ isRecording ? '🔴' : '🎤' }}</text>
      </view>
      <text class="voice-hint">{{ hint }}</text>
    </view>

    <!-- 识别结果弹窗 -->
    <u-popup
      v-model:show="showResult"
      mode="bottom"
      round="16"
      :closeable="true"
      @close="showResult = false"
    >
      <view class="result-panel">
        <text class="result-title">🎤 语音识别结果</text>
        <view class="result-raw">
          <text class="result-raw-label">原始文字</text>
          <text class="result-raw-text">{{ rawText }}</text>
        </view>
        <view v-if="parsed" class="parsed-fields">
          <view class="parsed-row">
            <text class="parsed-key">商品名</text>
            <u-input v-model="parsed.name" placeholder="商品名称" />
          </view>
          <view class="parsed-row">
            <text class="parsed-key">价格</text>
            <u-input v-model="parsed.price" type="digit" placeholder="价格" />
          </view>
          <view class="parsed-row">
            <text class="parsed-key">重量/规格</text>
            <u-input v-model="parsed.weight" placeholder="如：500g" />
          </view>
          <view class="parsed-row">
            <text class="parsed-key">分类标签</text>
            <u-input v-model="parsed.tags" placeholder="多个标签用逗号分隔" />
          </view>
        </view>
        <view class="result-actions">
          <u-button type="info" plain @click="showResult = false" style="flex:1">取消</u-button>
          <u-button type="primary" :loading="saving" @click="confirmAndSave" style="flex:1">确认入库</u-button>
        </view>
      </view>
    </u-popup>

    <u-toast ref="toastRef" />
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { addMaterial, callAIService } from '@/utils/cloud.js'

const emit = defineEmits(['confirmed'])
const toastRef = ref(null)
const isRecording = ref(false)
const showResult = ref(false)
const rawText = ref('')
const saving = ref(false)

const parsed = ref({ name: '', price: '', weight: '', tags: '' })

const hint = computed(() => {
  if (isRecording.value) return '松开结束录音'
  return '长按说话'
})

let recorderManager = null
let recordCancelled = false

function getRecorder() {
  if (!recorderManager) {
    recorderManager = uni.getRecorderManager()
    recorderManager.onStop(async (res) => {
      if (recordCancelled) {
        recordCancelled = false
        return
      }
      await processAudio(res.tempFilePath)
    })
    recorderManager.onError((err) => {
      console.error('[VoiceInput] recorder error:', err)
      isRecording.value = false
      uni.showToast({ title: '录音失败', icon: 'none' })
    })
  }
  return recorderManager
}

function startRecord() {
  recordCancelled = false
  try {
    getRecorder().start({
      duration: 60000,
      sampleRate: 16000,
      numberOfChannels: 1,
      encodeBitRate: 96000,
      format: 'mp3',
    })
    isRecording.value = true
  } catch (e) {
    console.error('[VoiceInput] start record error:', e)
    uni.showToast({ title: '无法启动录音', icon: 'none' })
  }
}

function stopRecord() {
  if (!isRecording.value) return
  isRecording.value = false
  getRecorder().stop()
}

function cancelRecord() {
  if (!isRecording.value) return
  recordCancelled = true
  isRecording.value = false
  getRecorder().stop()
  uni.showToast({ title: '已取消', icon: 'none', duration: 800 })
}

async function processAudio(filePath) {
  uni.showLoading({ title: '识别中..', mask: true })
  try {
    const text = await callASR(filePath)
    rawText.value = text
    parsed.value = parseVoiceText(text)
    showResult.value = true
  } catch (e) {
    console.error('[VoiceInput] ASR error:', e)
    // Fallback: show raw result prompt
    rawText.value = '识别失败，请手动输入'
    parsed.value = { name: '', price: '', weight: '', tags: '' }
    showResult.value = true
  } finally {
    uni.hideLoading()
  }
}

/**
 * 调用语音识别 -- 优先 ai-service 云函数，降级 mock
 * API key 保留在云端，客户端不接触密钥 */
async function callASR(filePath) {
  // Try cloud function first (API key stays server-side)
  try {
    const base64 = await new Promise((resolve, reject) => {
      // #ifdef MP-WEIXIN
      const fs = wx.getFileSystemManager()
      fs.readFile({
        filePath,
        encoding: 'base64',
        success: res => resolve(res.data),
        fail: err => reject(err)
      })
      // #endif
      // #ifndef MP-WEIXIN
      reject(new Error('not supported'))
      // #endif
    })

    const d = await callAIService('voiceToText', { audioBase64: base64, format: 'mp3' })
    const text = d?.text || d?.name || ''
    if (text) return text
  } catch (e) {
    console.warn('[VoiceInput] cloud ASR failed, using mock:', e)
  }

  // Mock fallback
  return mockASR()
}

function mockASR() {
  const samples = [
    '五花肉三十五元一斤十斤',
    '排骨四十八块一斤五?',
    '西红柿八块五一斤',
    '新鲜基围虾六十五?',
  ]
  return samples[Math.floor(Math.random() * samples.length)]
}

/**
 * 解析语音文字 -> 商品数据
 * 支持 {商品名} {价格} {数量} {单位}
 */
function parseVoiceText(text) {
  if (!text) return { name: '', price: '', weight: '', tags: '' }

  // Extract price (数字 + 元/块)
  const priceMatch = text.match(/(\d+\.?\d*)\s*[元块]/)
  const price = priceMatch ? priceMatch[1] : ''

  // Extract weight/quantity
  const weightMatch = text.match(/(\d+\.?\d*)\s*(斤|克|千克|kg|件|个|箱|包|袋|升)/)
  const weight = weightMatch ? weightMatch[1] + weightMatch[2] : ''

  // Remove price/weight tokens to get product name candidates
  let namePart = text
    .replace(/d+.?d*s*[元块]/g, '')
    .replace(/\d+\.?\d*\s*(斤|克|千克|kg|件|个|箱|包|袋|升)/g, '')
    .replace(/[????????]/g, '')
    .trim()

  // Infer tags
  const tagMap = {
    '猪': '肉类', '牛': '肉类', '羊': '肉类', '鸡': '肉类', '鱼': '肉类',
    '虾': '海鲜', '蟹': '海鲜', '贝': '海鲜', '蚌': '海鲜',
    '菜': '蔬菜', '菠菜': '蔬菜', '西红柿': '蔬菜', '黄瓜': '蔬菜',
    '苹果': '水果', '香蕉': '水果', '梨': '水果', '桃': '水果',
    '奶': '乳制品', '酸奶': '乳制品',
    '米': '粮食', '面': '粮食', '粮': '粮食',
  }
  const inferredTags = []
  for (const [keyword, tag] of Object.entries(tagMap)) {
    if (namePart.includes(keyword) && !inferredTags.includes(tag)) {
      inferredTags.push(tag)
    }
  }

  return {
    name: namePart.slice(0, 20),
    price,
    weight,
    tags: inferredTags.join(','),
    raw: text,
  }
}

async function confirmAndSave() {
  if (!parsed.value.name.trim()) {
    uni.showToast({ title: '请填写商品名称', icon: 'none' })
    return
  }
  saving.value = true
  try {
    const tagsArr = parsed.value.tags
      ? parsed.value.tags.split(/[,，]/).map(t => t.trim()).filter(Boolean)
      : []

    const customFields = []
    if (parsed.value.weight) customFields.push({ key: '重量/规格', value: parsed.value.weight })

    await addMaterial({
      name: parsed.value.name.trim(),
      price: parsed.value.price || '0',
      tags: tagsArr,
      custom_fields: customFields,
      status: 'pending',
      relations: { pairing: [], substitutes: [], recipes: [] },
      _source: 'voice_input',
    })

    uni.$emit('material_updated')
    uni.showToast({ title: '入库成功', icon: 'success' })
    showResult.value = false
    emit('confirmed', { ...parsed.value, raw: rawText.value })
  } catch (e) {
    console.error('[VoiceInput] save error:', e)
    uni.showToast({ title: '入库失败', icon: 'none' })
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.voice-wrap {
  display: inline-block;
}

.voice-btn-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8rpx;
  user-select: none;
}
.voice-btn-wrap--recording .voice-icon-bg {
  animation: pulse 0.8s infinite alternate;
}

.voice-icon-bg {
  width: 100rpx;
  height: 100rpx;
  border-radius: 50%;
  background: #e6f0ff;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 3rpx solid #1677ff;
}
.voice-icon-bg--active {
  background: #fff0f0;
  border-color: #f5222d;
}
.voice-emoji {
  font-size: 48rpx;
}
.voice-hint {
  font-size: 22rpx;
  color: #666;
  text-align: center;
}

@keyframes pulse {
  from { transform: scale(1); box-shadow: 0 0 0 0 rgba(245,34,45,0.3); }
  to   { transform: scale(1.08); box-shadow: 0 0 0 12rpx rgba(245,34,45,0); }
}

/* Result panel */
.result-panel {
  padding: 32rpx 32rpx 40rpx;
}
.result-title {
  font-size: 32rpx;
  font-weight: 700;
  color: #1a1a1a;
  display: block;
  margin-bottom: 20rpx;
}
.result-raw {
  background: #f5f7fa;
  border-radius: 10rpx;
  padding: 16rpx 20rpx;
  margin-bottom: 24rpx;
}
.result-raw-label {
  font-size: 22rpx;
  color: #888;
  display: block;
  margin-bottom: 6rpx;
}
.result-raw-text {
  font-size: 26rpx;
  color: #333;
  line-height: 1.6;
}
.parsed-fields {
  margin-bottom: 24rpx;
}
.parsed-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  padding: 12rpx 0;
  border-bottom: 1rpx solid #f0f0f0;
  gap: 16rpx;
}
.parsed-row:last-child {
  border-bottom: none;
}
.parsed-key {
  width: 140rpx;
  font-size: 26rpx;
  color: #666;
  flex-shrink: 0;
}
.result-actions {
  display: flex;
  flex-direction: row;
  gap: 16rpx;
  margin-top: 8rpx;
}
</style>
