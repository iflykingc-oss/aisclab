<template>
  <view class="practice-page">
    <view class="header">
      <text class="title">AI 陪练</text>
      <text class="desc">沉浸式角色扮演对练</text>
    </view>

    <!-- 一句话创建教练 -->
    <view v-if="!isPracticing && !practiceResult && !selectedCoach" class="create-section">
      <view class="section-title">一句话创建教练</view>
      <view class="create-card">
        <u-textarea
          v-model="coachDescription"
          :maxlength="200"
          placeholder="描述你想要的练习场景，例如：&#10;• 一个挑剔的客户，投诉产品质量问题&#10;• 面试官，问劳动合同相关问题&#10;• 安全检查员，考核安全知识"
          :autoHeight="true"
        />
        <u-button
          type="primary"
          block
          :loading="creatingCoach"
          :disabled="!coachDescription.trim()"
          @click="handleCreateCoach"
        >
          {{ creatingCoach ? 'AI 配置教练中...' : '创建教练' }}
        </u-button>
      </view>

      <view class="divider">
        <text class="divider-text">或选择预设场景</text>
      </view>

      <view v-if="loadingPresets" class="loading-wrap">
        <u-loading-icon mode="semicircle" size="30"></u-loading-icon>
      </view>

      <view v-else class="task-list">
        <view
          v-for="task in presetTasks"
          :key="task._id"
          class="task-card"
          :class="{ active: selectedCoach?._id === task._id }"
          @click="selectPreset(task)"
        >
          <view class="task-icon" :style="{ background: coachColor(task) }">
            <text>{{ task.roleName?.charAt(0) || task.name?.charAt(0) }}</text>
          </view>
          <view class="task-info">
            <text class="task-name">{{ task.name }}</text>
            <text class="task-role">角色：{{ task.roleName }}</text>
            <view class="task-tags">
              <u-tag :type="difficultyTag(task.difficulty)" size="mini">{{ task.difficulty || '中等' }}</u-tag>
            </view>
          </view>
        </view>

        <u-empty v-if="presetTasks.length === 0 && !loadingPresets" description="暂无预设场景"></u-empty>
      </view>

      <u-button
        v-if="selectedCoach"
        type="primary"
        block
        @click="startPractice"
        style="margin-top: 24rpx;"
      >
        开始陪练
      </u-button>
    </view>

    <!-- 创建中加载动画 -->
    <view v-if="creatingCoach" class="creating-overlay">
      <view class="creating-card">
        <u-loading-icon mode="semicircle" size="48"></u-loading-icon>
        <text class="creating-text">AI 正在配置教练...</text>
        <text class="creating-hint">根据您的描述生成专属角色</text>
      </view>
    </view>

    <!-- 聊天界面 -->
    <view v-if="isPracticing" class="chat-section">
      <view class="chat-header">
        <view class="chat-header-info">
          <text class="chat-title">{{ activeCoach?.name }}</text>
          <text class="chat-subtitle">角色：{{ activeCoach?.roleName }}</text>
        </view>
        <u-button type="error" size="mini" @click="endPractice">结束</u-button>
      </view>

      <scroll-view scroll-y class="chat-messages" :scroll-into-view="scrollId">
        <view
          v-for="(msg, i) in messages"
          :key="i"
          :id="'msg-' + i"
          :class="['message', msg.role]"
        >
          <view class="msg-avatar" :style="{ background: msg.role === 'ai' ? '#f56c6c' : '#409eff' }">
            <text>{{ msg.role === 'ai' ? (activeCoach?.roleName?.charAt(0) || 'AI') : '我' }}</text>
          </view>
          <view class="msg-bubble">{{ msg.content }}</view>
        </view>
        <view v-if="aiTyping" class="message ai">
          <view class="msg-avatar" style="background: #f56c6c">
            <text>{{ activeCoach?.roleName?.charAt(0) || 'AI' }}</text>
          </view>
          <view class="msg-bubble typing">
            <text>思考中</text><text class="dot">·</text><text class="dot">·</text><text class="dot">·</text>
          </view>
        </view>
      </scroll-view>

      <view class="chat-input">
        <u-textarea
          v-model="userInput"
          :maxlength="500"
          placeholder="输入你的回复..."
          :autoHeight="true"
        />
        <u-button type="primary" @click="sendMessage" :disabled="!userInput.trim() || aiTyping">
          发送
        </u-button>
      </view>
    </view>

    <!-- 陪练结果 -->
    <view v-if="practiceResult" class="result-section">
      <view class="result-header">
        <text class="result-title">陪练结果</text>
      </view>

      <view class="score-circle" :style="{ borderColor: resultColor(practiceResult.score) }">
        <text class="score-value" :style="{ color: resultColor(practiceResult.score) }">{{ practiceResult.score }}</text>
        <text class="score-unit">分</text>
      </view>

      <view class="result-details">
        <view class="detail-item">
          <text class="detail-label">沟通技巧</text>
          <text class="detail-value">{{ practiceResult.communication }}</text>
        </view>
        <view class="detail-item">
          <text class="detail-label">专业能力</text>
          <text class="detail-value">{{ practiceResult.professional }}</text>
        </view>
        <view class="detail-item">
          <text class="detail-label">应变能力</text>
          <text class="detail-value">{{ practiceResult.adaptability }}</text>
        </view>
        <view class="detail-item full">
          <text class="detail-label">综合评语</text>
          <text class="detail-value">{{ practiceResult.feedback }}</text>
        </view>
      </view>

      <view class="result-actions">
        <u-button type="primary" @click="restartPractice">再来一次</u-button>
        <u-button @click="backToList">返回列表</u-button>
      </view>
    </view>

    <!-- 练习统计 -->
    <view v-if="!isPracticing && !practiceResult" class="stats-section">
      <view class="section-title">练习统计</view>
      <view class="stats-grid">
        <view class="stat-item">
          <text class="stat-val">{{ stats.total }}</text>
          <text class="stat-lbl">总次数</text>
        </view>
        <view class="stat-item">
          <text class="stat-val">{{ stats.avgScore }}</text>
          <text class="stat-lbl">平均分</text>
        </view>
        <view class="stat-item">
          <text class="stat-val">{{ stats.best }}</text>
          <text class="stat-lbl">最高分</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, reactive, nextTick, onMounted } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import {
  createCoachScenario,
  startPracticeSession,
  sendPracticeMessage,
  endPracticeSession,
} from '@/api/knowledge.js'

interface Coach {
  _id: string
  name: string
  roleName: string
  difficulty?: string
  greeting?: string
}

interface Message {
  role: 'ai' | 'user'
  content: string
}

interface Result {
  score: number
  communication: string
  professional: string
  adaptability: string
  feedback: string
}

const coachDescription = ref('')
const creatingCoach = ref(false)
const loadingPresets = ref(false)
const selectedCoach = ref<Coach | null>(null)
const activeCoach = ref<Coach | null>(null)
const isPracticing = ref(false)
const aiTyping = ref(false)
const messages = ref<Message[]>([])
const userInput = ref('')
const scrollId = ref('')
const practiceResult = ref<Result | null>(null)
const sessionId = ref('')

const presetTasks = ref<Coach[]>([
  { _id: 'p1', name: '劳动合同咨询', roleName: 'HR经理', difficulty: '简单' },
  { _id: 'p2', name: '客户投诉处理', roleName: '投诉客户', difficulty: '中等' },
  { _id: 'p3', name: '销售谈判', roleName: '大客户', difficulty: '困难' },
  { _id: 'p4', name: '安全培训考核', roleName: '安全员', difficulty: '中等' },
])

const stats = reactive({ total: 0, avgScore: 0, best: 0 })

const coachColors = ['#409eff', '#e6a23c', '#f56c6c', '#67c23a', '#909399', '#b37feb']
const coachColor = (c: Coach) => {
  const idx = presetTasks.value.indexOf(c)
  return coachColors[idx % coachColors.length]
}

const handleCreateCoach = async () => {
  if (!coachDescription.value.trim()) return
  creatingCoach.value = true
  try {
    const res = await createCoachScenario(coachDescription.value.trim())
    if (res) {
      const coach: Coach = {
        _id: res.coachId || res._id || ('custom_' + Date.now()),
        name: res.name || coachDescription.value.trim().slice(0, 20),
        roleName: res.roleName || 'AI教练',
        difficulty: res.difficulty || '中等',
        greeting: res.greeting,
      }
      selectedCoach.value = coach
      uni.showToast({ title: '教练创建成功', icon: 'success' })
    }
  } catch (e: any) {
    console.error('创建教练失败:', e)
    uni.showToast({ title: '创建失败，请重试', icon: 'none' })
  } finally {
    creatingCoach.value = false
  }
}

const selectPreset = (task: Coach) => {
  selectedCoach.value = task
}

const startPractice = async () => {
  if (!selectedCoach.value) return

  isPracticing.value = true
  practiceResult.value = null
  activeCoach.value = selectedCoach.value
  messages.value = []
  aiTyping.value = true

  try {
    const res = await startPracticeSession(selectedCoach.value._id)
    if (res) {
      sessionId.value = res.sessionId || res.session_id || ''
      const greeting = res.greeting || `你好！我是${selectedCoach.value.roleName}，让我们开始练习吧！`
      messages.value = [{ role: 'ai', content: greeting }]
    } else {
      messages.value = [{
        role: 'ai',
        content: `你好！我是${selectedCoach.value.roleName}，今天我们来练习"${selectedCoach.value.name}"场景。让我们开始吧！`,
      }]
    }
  } catch (e: any) {
    console.error('开始陪练失败:', e)
    messages.value = [{
      role: 'ai',
      content: `你好！我是${selectedCoach.value.roleName}，让我们开始练习吧！`,
    }]
  } finally {
    aiTyping.value = false
    scrollToBottom()
  }
}

const sendMessage = async () => {
  if (!userInput.value.trim() || aiTyping.value) return
  const msg = userInput.value.trim()
  messages.value.push({ role: 'user', content: msg })
  userInput.value = ''
  aiTyping.value = true
  scrollToBottom()

  try {
    const res = await sendPracticeMessage(sessionId.value, msg)
    if (res && res.reply) {
      messages.value.push({ role: 'ai', content: res.reply })
    } else {
      messages.value.push({ role: 'ai', content: '好的，我理解了你的意思。请继续。' })
    }
  } catch (e: any) {
    console.error('发送消息失败:', e)
    messages.value.push({ role: 'ai', content: '消息发送失败，请重试。' })
  } finally {
    aiTyping.value = false
    scrollToBottom()
  }
}

const endPractice = async () => {
  aiTyping.value = true
  try {
    const res = await endPracticeSession(sessionId.value)
    if (res) {
      practiceResult.value = {
        score: res.score || 0,
        communication: res.communication || '暂无评价',
        professional: res.professional || '暂无评价',
        adaptability: res.adaptability || '暂无评价',
        feedback: res.feedback || '暂无评语',
      }
      stats.total++
      if (practiceResult.value.score > stats.best) stats.best = practiceResult.value.score
      if (stats.total > 0) {
        stats.avgScore = Math.round(((stats.avgScore * (stats.total - 1)) + practiceResult.value.score) / stats.total)
      }
    }
  } catch (e: any) {
    console.error('获取评分失败:', e)
    practiceResult.value = {
      score: 0,
      communication: '暂无评价',
      professional: '暂无评价',
      adaptability: '暂无评价',
      feedback: '评分获取失败，请稍后查看记录。',
    }
  } finally {
    aiTyping.value = false
    isPracticing.value = false
  }
}

const restartPractice = () => {
  practiceResult.value = null
  startPractice()
}

const backToList = () => {
  practiceResult.value = null
  selectedCoach.value = null
  activeCoach.value = null
  sessionId.value = ''
}

const scrollToBottom = async () => {
  await nextTick()
  scrollId.value = 'msg-' + (messages.value.length - 1)
}

const difficultyTag = (d?: string) => {
  const map: Record<string, string> = { 简单: 'success', 中等: 'warning', 困难: 'error' }
  return map[d || '中等'] || 'info'
}

const resultColor = (s: number) => {
  if (s >= 90) return '#67c23a'
  if (s >= 75) return '#409eff'
  if (s >= 60) return '#e6a23c'
  return '#f56c6c'
}

onLoad((options: any) => {
  if (options?.docId) {
    coachDescription.value = `学习文档 ${options.docId} 相关知识`
    handleCreateCoach()
  }
})
</script>

<style scoped>
.practice-page { padding: 24rpx; background: #f5f7fa; min-height: 100vh; padding-bottom: 120rpx; }
.header { background: #fff; padding: 32rpx; border-radius: 16rpx; margin-bottom: 24rpx; }
.title { font-size: 36rpx; font-weight: bold; display: block; margin-bottom: 8rpx; }
.desc { font-size: 24rpx; color: #909399; }
.section-title { font-size: 28rpx; font-weight: 600; margin-bottom: 16rpx; }
.loading-wrap { display: flex; justify-content: center; padding: 40rpx 0; }

/* 创建教练 */
.create-card { background: #fff; padding: 24rpx; border-radius: 16rpx; margin-bottom: 24rpx; display: flex; flex-direction: column; gap: 16rpx; }
.divider { display: flex; align-items: center; margin: 24rpx 0; }
.divider::before, .divider::after { content: ''; flex: 1; height: 1rpx; background: #dcdfe6; }
.divider-text { padding: 0 24rpx; font-size: 24rpx; color: #909399; }

/* 预设任务 */
.task-list { display: flex; flex-direction: column; gap: 16rpx; }
.task-card { display: flex; align-items: center; gap: 16rpx; background: #fff; padding: 24rpx; border-radius: 16rpx; border: 2rpx solid transparent; }
.task-card.active { border-color: #409eff; background: #ecf5ff; }
.task-icon { width: 72rpx; height: 72rpx; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #fff; font-size: 28rpx; font-weight: bold; }
.task-info { flex: 1; }
.task-name { font-size: 28rpx; font-weight: 600; display: block; margin-bottom: 4rpx; }
.task-role { font-size: 22rpx; color: #909399; display: block; }
.task-tags { margin-top: 8rpx; }

/* 创建中 */
.creating-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 999; }
.creating-card { background: #fff; padding: 48rpx; border-radius: 24rpx; display: flex; flex-direction: column; align-items: center; gap: 16rpx; }
.creating-text { font-size: 28rpx; font-weight: 600; color: #303133; }
.creating-hint { font-size: 22rpx; color: #909399; }

/* 聊天 */
.chat-section { display: flex; flex-direction: column; height: calc(100vh - 200rpx); }
.chat-header { display: flex; justify-content: space-between; align-items: center; background: #fff; padding: 24rpx; border-radius: 16rpx 16rpx 0 0; }
.chat-header-info { flex: 1; }
.chat-title { font-size: 28rpx; font-weight: 600; display: block; }
.chat-subtitle { font-size: 22rpx; color: #909399; display: block; margin-top: 4rpx; }
.chat-messages { flex: 1; padding: 24rpx; background: #fff; }
.message { display: flex; gap: 16rpx; margin-bottom: 24rpx; }
.message.user { flex-direction: row-reverse; }
.msg-avatar { width: 56rpx; height: 56rpx; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #fff; font-size: 22rpx; flex-shrink: 0; }
.msg-bubble { max-width: 70%; padding: 16rpx 24rpx; border-radius: 16rpx; font-size: 26rpx; line-height: 1.6; }
.message.ai .msg-bubble { background: #f5f7fa; color: #303133; border-top-left-radius: 4rpx; }
.message.user .msg-bubble { background: #409eff; color: #fff; border-top-right-radius: 4rpx; }
.typing { display: flex; gap: 4rpx; padding: 24rpx; align-items: center; }
.typing text:first-child { font-size: 24rpx; color: #909399; }
.dot { font-size: 32rpx; color: #909399; animation: bounce 1.4s infinite; }
.dot:nth-child(3) { animation-delay: 0.2s; }
.dot:nth-child(4) { animation-delay: 0.4s; }
@keyframes bounce { 0%, 60%, 100% { transform: translateY(0); } 30% { transform: translateY(-10rpx); } }
.chat-input { display: flex; gap: 16rpx; padding: 16rpx; padding-bottom: calc(16rpx + env(safe-area-inset-bottom)); background: #fff; border-top: 1rpx solid #ebeef5; }

/* 结果 */
.result-section { background: #fff; padding: 32rpx; border-radius: 16rpx; text-align: center; }
.result-header { margin-bottom: 24rpx; }
.result-title { font-size: 32rpx; font-weight: bold; }
.score-circle { display: inline-flex; align-items: baseline; justify-content: center; width: 160rpx; height: 160rpx; border: 6rpx solid; border-radius: 50%; margin-bottom: 32rpx; }
.score-value { font-size: 56rpx; font-weight: bold; }
.score-unit { font-size: 20rpx; color: #909399; }
.result-details { text-align: left; }
.detail-item { display: flex; padding: 16rpx 0; border-bottom: 1rpx solid #f0f0f0; }
.detail-item.full { flex-direction: column; }
.detail-label { font-size: 24rpx; color: #909399; width: 140rpx; flex-shrink: 0; }
.detail-value { font-size: 26rpx; flex: 1; }
.result-actions { display: flex; gap: 16rpx; margin-top: 32rpx; }
.result-actions u-button { flex: 1; }

/* 统计 */
.stats-section { margin-top: 24rpx; }
.stats-grid { display: flex; gap: 16rpx; }
.stat-item { flex: 1; background: #fff; padding: 24rpx; border-radius: 16rpx; text-align: center; }
.stat-val { font-size: 36rpx; font-weight: bold; color: #409eff; display: block; }
.stat-lbl { font-size: 22rpx; color: #909399; }
</style>
