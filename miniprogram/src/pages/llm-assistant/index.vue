<template>
  <view class="llm-assistant">
    <!-- 头部 -->
    <view class="assistant-header">
      <text class="header-icon">🤖</text>
      <text class="header-title">AI 经营助手</text>
      <view class="header-status" :class="{ 'status--streaming': isStreaming }">
        <text class="status-dot" />
        <text class="status-text">{{ streamingText }}</text>
      </view>
    </view>

    <!-- 对话区域 -->
    <scroll-view scroll-y class="chat-area" :scroll-top="scrollTop">
      <!-- 欢迎消息 -->
      <view class="message message--ai" v-if="messages.length === 0">
        <view class="avatar">
          <text class="avatar-text">🤖</text>
        </view>
        <view class="bubble bubble--ai">
          <text class="bubble-text">你好！我是你的 AI 经营顾问。我可以帮你分析商品数据、发现经营问题、给出优化建议。

当前数据概览：
{{ statsSummary }}

有什么想了解的，直接问我吧！</text>
        </view>
      </view>

      <!-- 消息列表 -->
      <view v-for="(msg, idx) in messages" :key="idx" class="message" :class="'message--' + msg.role">
        <view class="avatar" v-if="msg.role === 'ai'">
          <text class="avatar-text">{{ msg.role === 'ai' ? '🤖' : '👤' }}</text>
        </view>
        <view class="bubble" :class="'bubble--' + msg.role">
          <text class="bubble-text">{{ msg.content }}</text>
          <view class="bubble-meta" v-if="msg.time">
            <text class="meta-time">{{ msg.time }}</text>
          </view>
        </view>
      </view>

      <!-- 流式输出中 -->
      <view v-if="isStreaming" class="message message--ai">
        <view class="avatar">
          <text class="avatar-text">🤖</text>
        </view>
        <view class="bubble bubble--ai">
          <text class="bubble-text">{{ streamingContent }}</text>
          <text class="cursor">|</text>
        </view>
      </view>

      <view class="scroll-bottom" />
    </scroll-view>

    <!-- 快捷问题 -->
    <view class="quick-questions" v-if="messages.length === 0">
      <view class="quick-label">
        <text class="quick-label-text">💡 快捷提问</text>
      </view>
      <scroll-view scroll-x class="quick-list">
        <view class="quick-btn" v-for="(q, idx) in quickQuestions" :key="idx" @click="sendQuickQuestion(q)">
          <text class="quick-btn-text">{{ q }}</text>
        </view>
      </scroll-view>
    </view>

    <!-- 图片预览（输入区域上方） -->
    <view v-if="selectedImage" class="selected-image-preview">
      <image :src="selectedImage" mode="aspectFill" class="preview-img" />
      <view class="remove-image" @click="selectedImage = ''">
        <text>✕</text>
      </view>
    </view>

    <!-- 输入区域 -->
    <view class="input-area">
      <view class="input-wrap">
        <view class="image-input-btn" @click="onChooseImageForChat">
          <text class="camera-icon">📷</text>
        </view>
        <input
          class="chat-input"
          v-model="userInput"
          placeholder="输入你的问题..."
          :disabled="isStreaming"
          @confirm="sendMessage"
        />
        <view class="send-btn" :class="{ 'send-btn--disabled': !userInput.trim() || isStreaming }" @click="sendMessage">
          <text class="send-icon">➤</text>
        </view>
      </view>
    </view>

    <!-- 加载遮罩 -->
    <view v-if="loading" class="loading-overlay">
      <text class="loading-text">加载中...</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick } from 'vue'
import { handleQuotaError } from '@/utils/cloud.js'

const props = defineProps({
  // 统计数据摘要
  stats: { type: Object, default: () => ({}) },
  // 初始洞察列表
  insights: { type: Array, default: () => [] },
})

const messages = ref([])
const userInput = ref('')
const isStreaming = ref(false)
const streamingContent = ref('')
const loading = ref(false)
const scrollTop = ref(0)
const selectedImage = ref('')

// 数据概览摘要
const statsSummary = computed(() => {
  const s = props.stats
  if (!s.totalRows) return '暂无商品数据'
  const parts = [`共 ${s.totalRows} 件商品`]
  if (s.nullValues > 0) parts.push(`数据完整度 ${((1 - s.nullValues / (s.totalRows * (s.totalColumns || 1))) * 100).toFixed(0)}%`)
  if (s.duplicateRows > 0) parts.push(`${s.duplicateRows} 条重复`)
  return parts.join('，')
})

const streamingText = computed(() => isStreaming.value ? '思考中' : '在线')

const quickQuestions = ref([
  '我的定价合理吗？',
  '哪些商品需要补货？',
  '库存结构健康吗？',
  '有哪些数据异常？',
  '给我经营优化建议',
])

// 快捷提问
function sendQuickQuestion(q) {
  userInput.value = q
  sendMessage()
}

// 发送消息
async function sendMessage() {
  const text = userInput.value.trim()
  if (!text || isStreaming.value) return

  // 添加用户消息
  const now = new Date()
  messages.value.push({
    role: 'user',
    content: text,
    time: `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`,
  })
  userInput.value = ''
  // 发送后清除已选图片
  selectedImage.value = ''
  scrollToBottom()

  // 调用 AI
  await callAI(text)
}

// 选择图片并 OCR 识别
async function onChooseImageForChat() {
  uni.chooseImage({
    count: 1,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success: async (res) => {
      const tempFilePath = res.tempFilePaths[0]
      // 显示图片预览在输入框上方
      selectedImage.value = tempFilePath

      // 调用 OCR 识别图片内容
      uni.showLoading({ title: '识别中...' })
      try {
        const { callAIService } = await import('@/utils/cloud.js')
        const ocrResult = await callAIService('ocrImage', { image: tempFilePath })
        uni.hideLoading()

        if (ocrResult && ocrResult.text) {
          // 将 OCR 结果自动填入输入框
          userInput.value = `这张图片的内容是：${ocrResult.text}\n请帮我分析一下。`
          uni.showToast({ title: '识别成功', icon: 'success' })
        }
      } catch (e) {
        uni.hideLoading()
        // OCR 失败，仍然允许用户手动提问
        selectedImage.value = tempFilePath
        uni.showToast({ title: '已选择图片，请输入问题', icon: 'none' })
      }
    }
  })
}

// 调用 AI 云函数（支持流式模拟）
async function callAI(question) {
  isStreaming.value = true
  streamingContent.value = ''

  try {
    // 构建统计上下文
    const context = buildContext(question)

    // 调用云函数
    const res = await uni.cloud.callFunction({
      name: 'ai-advice',
      data: {
        action: 'generateAdvice',
        data: {
          question: question,
          context: context,
        },
      },
    })

    if (res.result && res.result.code === 0) {
      const result = res.result.data

      // 模拟流式输出（增强用户体验）
      const fullText = formatAIResponse(result)
      await simulateStreaming(fullText)
    } else {
      streamingContent.value = '抱歉，AI 服务暂时不可用，请稍后再试。'
      await finishStreaming()
    }
  } catch (e) {
    console.error('[llm-assistant] AI call failed:', e)
    streamingContent.value = '网络请求失败，请检查网络连接后重试。'
    await finishStreaming()
  }
}

// 构建对话上下文
function buildContext(question) {
  const parts = []
  if (props.stats.totalRows) {
    parts.push(`商品总数 ${props.stats.totalRows}`)
  }
  if (props.insights.length > 0) {
    parts.push(`数据洞察：${props.insights.slice(0, 3).join('；')}`)
  }
  return parts.join('。')
}

// 格式化 AI 响应
function formatAIResponse(result) {
  let text = ''
  if (result.summary) {
    text += result.summary + '\n\n'
  }
  if (result.suggestions && result.suggestions.length > 0) {
    result.suggestions.forEach((s, i) => {
      const icon = s.priority === 'high' ? '🔴' : s.priority === 'medium' ? '🟡' : '🟢'
      text += `${icon} ${s.title}\n${s.description}\n\n`
    })
  }
  if (result.insights && result.insights.length > 0) {
    text += '📊 数据详情：\n'
    result.insights.forEach(ins => {
      text += `• ${ins}\n`
    })
  }
  return text.trim()
}

// 模拟流式打字效果
async function simulateStreaming(fullText) {
  const chunkSize = 3 // 每次输出字符数
  const interval = 30 // 毫秒间隔

  for (let i = 0; i < fullText.length; i += chunkSize) {
    if (!isStreaming.value) return // 用户中断
    streamingContent.value = fullText.slice(0, i + chunkSize)
    scrollToBottom()
    await sleep(interval)
  }

  await finishStreaming()
}

// 完成流式输出
async function finishStreaming() {
  isStreaming.value = false

  // 将完整内容添加到消息列表
  if (streamingContent.value) {
    const now = new Date()
    messages.value.push({
      role: 'ai',
      content: streamingContent.value,
      time: `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`,
    })
    streamingContent.value = ''
  }

  await nextTick()
  scrollToBottom()
}

// 滚动到底部
function scrollToBottom() {
  nextTick(() => {
    scrollTop.value = 999999
  })
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

onMounted(() => {
  // 初始加载
  loadInitialData()
})

async function loadInitialData() {
  loading.value = true
  try {
    const res = await uni.cloud.callFunction({
      name: 'ai-advice',
      data: { action: 'scanAdvice', data: {} },
    })
    if (res.result && res.result.code === 0) {
      // 数据已通过 props 传入
    }
  } catch (e) {
    console.error('[llm-assistant] Initial load failed:', e)
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.llm-assistant {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #f5f7fa;
  position: relative;
}

/* 头部 */
.assistant-header {
  flex-shrink: 0;
  display: flex;
  flex-direction: row;
  align-items: center;
  padding: 24rpx 32rpx 16rpx;
  background: #ffffff;
  border-bottom: 1rpx solid #f0f0f0;
}
.header-icon {
  font-size: 40rpx;
  margin-right: 16rpx;
}
.header-title {
  font-size: 34rpx;
  font-weight: 700;
  color: #1a1a1a;
  flex: 1;
}
.header-status {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 8rpx;
}
.status-dot {
  width: 16rpx;
  height: 16rpx;
  border-radius: 50%;
  background: #52c41a;
}
.status--streaming .status-dot {
  background: #1677ff;
  animation: pulse 1s infinite;
}
.status-text {
  font-size: 22rpx;
  color: #8c8c8c;
}
@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}

/* 对话区域 */
.chat-area {
  flex: 1;
  padding: 24rpx;
}
.message {
  display: flex;
  flex-direction: row;
  margin-bottom: 24rpx;
  gap: 16rpx;
}
.message--user {
  flex-direction: row-reverse;
}
.avatar {
  width: 64rpx;
  height: 64rpx;
  border-radius: 50%;
  background: #e6f4ff;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.avatar-text {
  font-size: 32rpx;
}
.bubble {
  max-width: 520rpx;
  border-radius: 20rpx;
  padding: 24rpx;
}
.bubble--ai {
  background: #ffffff;
  border: 1rpx solid #e8edf5;
}
.bubble--user {
  background: #1677ff;
}
.bubble-text {
  font-size: 28rpx;
  line-height: 1.7;
  white-space: pre-wrap;
}
.bubble--ai .bubble-text {
  color: #1a1a1a;
}
.bubble--user .bubble-text {
  color: #ffffff;
}
.cursor {
  color: #1677ff;
  animation: blink 0.6s infinite;
}
@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0; }
}
.bubble-meta {
  margin-top: 8rpx;
}
.meta-time {
  font-size: 20rpx;
  color: #bbb;
}
.scroll-bottom {
  height: 120rpx;
}

/* 快捷问题 */
.quick-questions {
  flex-shrink: 0;
  padding: 0 24rpx 16rpx;
}
.quick-label {
  margin-bottom: 12rpx;
}
.quick-label-text {
  font-size: 24rpx;
  color: #8c8c8c;
}
.quick-list {
  white-space: nowrap;
}
.quick-btn {
  display: inline-flex;
  padding: 12rpx 24rpx;
  margin-right: 12rpx;
  background: #ffffff;
  border: 1rpx solid #e8edf5;
  border-radius: 999rpx;
}
.quick-btn:active {
  background: #e6f4ff;
}
.quick-btn-text {
  font-size: 24rpx;
  color: #1677ff;
}

/* 图片预览 */
.selected-image-preview {
  position: relative;
  margin: 16rpx 24rpx;
  border-radius: 12rpx;
  overflow: hidden;
}
.preview-img {
  width: 100%;
  height: 300rpx;
}
.remove-image {
  position: absolute;
  top: 8rpx;
  right: 8rpx;
  width: 48rpx;
  height: 48rpx;
  background: rgba(0,0,0,0.5);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 28rpx;
}

/* 输入区域 */
.input-area {
  flex-shrink: 0;
  padding: 16rpx 24rpx;
  padding-bottom: calc(16rpx + env(safe-area-inset-bottom));
  background: #ffffff;
  border-top: 1rpx solid #f0f0f0;
}
.input-wrap {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 16rpx;
}
.image-input-btn {
  width: 72rpx;
  height: 72rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 0;
  flex-shrink: 0;
}
.camera-icon {
  font-size: 48rpx;
}
.chat-input {
  flex: 1;
  height: 72rpx;
  padding: 0 24rpx;
  background: #f5f7fa;
  border-radius: 999rpx;
  font-size: 28rpx;
  color: #1a1a1a;
}
.send-btn {
  width: 72rpx;
  height: 72rpx;
  border-radius: 50%;
  background: #1677ff;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.send-btn:active {
  opacity: 0.8;
}
.send-btn--disabled {
  background: #d9d9d9;
}
.send-icon {
  font-size: 28rpx;
  color: #ffffff;
  transform: rotate(-45deg);
}

/* 加载遮罩 */
.loading-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
}
.loading-text {
  font-size: 28rpx;
  color: #8c8c8c;
}
</style>
