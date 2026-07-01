<template>
  <view class="ai-advice-card">
    <view class="ai-header">
      <text class="ai-icon">🤖</text>
      <text class="ai-title">AI 经营建议</text>
      <view class="ai-badge" v-if="highCount > 0">
        <text class="ai-badge-text">{{ highCount }} 条紧急</text>
      </view>
      <view class="ai-refresh" @click="loadAdvice">
        <text class="ai-refresh-text">🔄</text>
      </view>
    </view>

    <!-- 规则扫描结果 -->
    <view v-if="ruleAdvice.length > 0" class="rule-list">
      <view
        v-for="(item, idx) in ruleAdvice.slice(0, showAll ? ruleAdvice.length : 3)"
        :key="idx"
        class="rule-item"
        :class="'rule-item--' + item.priority"
      >
        <view class="rule-dot" :class="'rule-dot--' + item.priority" />
        <view class="rule-content">
          <text class="rule-title">{{ item.title }}</text>
          <text class="rule-desc">{{ item.description }}</text>
          <text class="rule-suggestion">💡 {{ item.suggestion }}</text>
        </view>
      </view>
      <view
        v-if="ruleAdvice.length > 3 && !showAll"
        class="show-more"
        @click="showAll = true"
      >
        <text class="show-more-text">展开全部 {{ ruleAdvice.length }} 条建议</text>
      </view>
    </view>

    <!-- AI 智能洞察 -->
    <view v-if="aiSummary" class="ai-insight">
      <view class="ai-insight-header">
        <text class="ai-insight-icon">✅</text>
        <text class="ai-insight-title">智能经营洞察</text>
      </view>
      <text class="ai-insight-text">{{ aiSummary }}</text>
      <view v-if="aiSuggestions.length > 0" class="ai-suggestions">
        <view
          v-for="(s, idx) in aiSuggestions"
          :key="idx"
          class="ai-suggestion-item"
          :class="'ai-suggestion--' + (s.priority || 'medium')"
        >
          <text class="ai-suggestion-title">{{ s.title }}</text>
          <text class="ai-suggestion-desc">{{ s.description }}</text>
        </view>
      </view>
    </view>

    <!-- 一键优化按钮 -->
    <view class="ai-actions">
      <view class="ai-btn ai-btn--primary" @click="generateAIAdvice">
        <text class="ai-btn-text">✅ 一键优化经营</text>
      </view>
    </view>

    <!-- 空状态 -->
    <view v-if="ruleAdvice.length === 0 && !aiSummary && !loading" class="ai-empty">
      <text class="ai-empty-icon">😊</text>
      <text class="ai-empty-text">当前经营状况良好，暂无优化建议</text>
    </view>

    <!-- 加载中 -->
    <view v-if="loading" class="ai-loading">
      <text class="ai-loading-text">加载中...</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'

const ruleAdvice = ref([])
const aiSummary = ref('')
const aiSuggestions = ref([])
const loading = ref(false)
const showAll = ref(false)
const generating = ref(false)

const highCount = computed(() =>
  ruleAdvice.value.filter(a => a.priority === 'high').length
)

onMounted(() => {
  loadAdvice()
})

async function loadAdvice() {
  loading.value = true
  try {
    const res = await uni.cloud.callFunction({
      name: 'ai-advice',
      data: { action: 'scanAdvice' }
    })

    if (res.result.code === 0) {
      ruleAdvice.value = res.result.data.advice || []
    }
  } catch (e) {
    console.error('[AI Advice] loadAdvice error:', e)
  } finally {
    loading.value = false
  }
}

async function generateAIAdvice() {
  if (generating.value) return
  generating.value = true
  uni.showLoading({ title: 'AI 分析中...' })

  try {
    const res = await uni.cloud.callFunction({
      name: 'ai-advice',
      data: { action: 'generateAdvice' }
    })

    uni.hideLoading()

    if (res.result.code === 0) {
      aiSummary.value = res.result.data.summary || ''
      aiSuggestions.value = res.result.data.suggestions || []
      uni.showToast({ title: 'AI 分析完成', icon: 'success' })
    } else {
      uni.showToast({ title: res.result.message || 'AI 分析失败', icon: 'none' })
    }
  } catch (e) {
    uni.hideLoading()
    console.error('[AI Advice] generateAIAdvice error:', e)
    uni.showToast({ title: 'AI 服务调用失败', icon: 'none' })
  } finally {
    generating.value = false
  }
}
</script>

<style scoped>
.ai-advice-card {
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx;
  margin: 20rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.06);
}

.ai-header {
  display: flex;
  align-items: center;
  margin-bottom: 20rpx;
}

.ai-icon {
  font-size: 36rpx;
  margin-right: 12rpx;
}

.ai-title {
  font-size: 30rpx;
  font-weight: bold;
  color: #1a1a1a;
  flex: 1;
}

.ai-badge {
  background: #ff4d4f;
  border-radius: 20rpx;
  padding: 4rpx 16rpx;
  margin-right: 12rpx;
}

.ai-badge-text {
  color: #fff;
  font-size: 20rpx;
}

.ai-refresh {
  padding: 8rpx;
}

.ai-refresh-text {
  font-size: 28rpx;
}

/* 规则建议列表 */
.rule-list {
  margin-bottom: 20rpx;
}

.rule-item {
  display: flex;
  padding: 16rpx 0;
  border-bottom: 1rpx solid #f5f5f5;
}

.rule-item--high {
  border-left: 4rpx solid #ff4d4f;
  padding-left: 12rpx;
}

.rule-item--medium {
  border-left: 4rpx solid #faad14;
  padding-left: 12rpx;
}

.rule-item--low {
  border-left: 4rpx solid #52c41a;
  padding-left: 12rpx;
}

.rule-dot {
  width: 12rpx;
  height: 12rpx;
  border-radius: 50%;
  margin-right: 12rpx;
  margin-top: 8rpx;
  flex-shrink: 0;
}

.rule-dot--high { background: #ff4d4f; }
.rule-dot--medium { background: #faad14; }
.rule-dot--low { background: #52c41a; }

.rule-content {
  flex: 1;
}

.rule-title {
  font-size: 26rpx;
  font-weight: 500;
  color: #1a1a1a;
  display: block;
}

.rule-desc {
  font-size: 22rpx;
  color: #666;
  margin-top: 4rpx;
  display: block;
}

.rule-suggestion {
  font-size: 22rpx;
  color: #1677ff;
  margin-top: 6rpx;
  display: block;
}

.show-more {
  text-align: center;
  padding: 16rpx 0;
}

.show-more-text {
  color: #1677ff;
  font-size: 24rpx;
}

/* AI 智能洞察 */
.ai-insight {
  background: linear-gradient(135deg, #f0f5ff 0%, #fff 100%);
  border-radius: 12rpx;
  padding: 20rpx;
  margin-bottom: 20rpx;
}

.ai-insight-header {
  display: flex;
  align-items: center;
  margin-bottom: 12rpx;
}

.ai-insight-icon {
  font-size: 28rpx;
  margin-right: 8rpx;
}

.ai-insight-title {
  font-size: 26rpx;
  font-weight: bold;
  color: #1a1a1a;
}

.ai-insight-text {
  font-size: 24rpx;
  color: #333;
  line-height: 1.6;
  display: block;
  margin-bottom: 16rpx;
}

.ai-suggestion-item {
  padding: 12rpx 0;
  border-bottom: 1rpx solid #e8e8e8;
}

.ai-suggestion--high {
  border-left: 3rpx solid #ff4d4f;
  padding-left: 10rpx;
}

.ai-suggestion--medium {
  border-left: 3rpx solid #faad14;
  padding-left: 10rpx;
}

.ai-suggestion--low {
  border-left: 3rpx solid #52c41a;
  padding-left: 10rpx;
}

.ai-suggestion-title {
  font-size: 24rpx;
  font-weight: 500;
  color: #1a1a1a;
  display: block;
}

.ai-suggestion-desc {
  font-size: 22rpx;
  color: #666;
  margin-top: 4rpx;
  display: block;
}

/* 操作按钮 */
.ai-actions {
  margin-top: 20rpx;
}

.ai-btn {
  background: linear-gradient(135deg, #1677ff 0%, #4096ff 100%);
  border-radius: 40rpx;
  padding: 20rpx 0;
  text-align: center;
}

.ai-btn-text {
  color: #fff;
  font-size: 28rpx;
  font-weight: 500;
}

/* 空状态 */
.ai-empty {
  text-align: center;
  padding: 40rpx 0;
}

.ai-empty-icon {
  font-size: 64rpx;
  display: block;
  margin-bottom: 16rpx;
}

.ai-empty-text {
  color: #999;
  font-size: 24rpx;
}

.ai-loading {
  text-align: center;
  padding: 20rpx 0;
}

.ai-loading-text {
  color: #999;
  font-size: 24rpx;
}
</style>
