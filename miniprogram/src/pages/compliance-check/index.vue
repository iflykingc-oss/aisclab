<template>
  <view class="page">
    <u-navbar title="AI 合规检测" :border="false" :background="{ background: '#fff' }" />
    <view class="content">
      <u-tabs :list="tabs" :current="current" @change="current = $event.current" />
      <!-- Text check -->
      <view v-if="current === 0" class="tab-content">
        <u-textarea v-model="textContent" placeholder="粘贴需要检测的文案内容..." :maxlength="2000" height="200" />
        <u-button type="primary" :loading="checking" :disabled="checking" @click="checkText" style="margin-top:24rpx">开始检测</u-button>
      </view>
      <!-- Image check -->
      <view v-else class="tab-content">
        <view class="upload-area" @click="chooseImage" v-if="!imageSrc">
          <u-icon name="photo" size="60" color="#c0c4cc"></u-icon>
          <text class="hint">点击选择图片</text>
        </view>
        <image v-else :src="imageSrc" mode="widthFix" class="preview-img" />
        <u-button type="primary" :loading="checking" :disabled="!imageSrc || checking" @click="checkImage" style="margin-top:24rpx">开始检测</u-button>
      </view>
      <!-- Loading -->
      <view v-if="checking" class="loading-wrap">
        <u-loading-icon size="36" color="#1677ff" />
        <text class="loading-text">检测中...</text>
      </view>
      <!-- Result -->
      <view v-if="result" class="result-section">
        <u-alert :type="result.passed ? 'success' : 'error'" :title="result.passed ? '检测通过' : '发现合规问题'" :description="result.summary" />
        <view v-if="result.issues?.length" class="issues">
          <view v-for="(issue, i) in result.issues" :key="i" class="issue-item" :class="'severity-' + issue.severity">
            <text class="issue-type">[{{ issue.type }}]</text>
            <text class="issue-desc">{{ issue.description }}</text>
            <text v-if="issue.suggestion" class="issue-suggest">💡 {{ issue.suggestion }}</text>
          </view>
        </view>
        <view class="score">
          <text class="score-label">合规评分</text>
          <u-line-progress :percentage="result.score" :height="12" :active-color="result.score >= 80 ? '#67C23A' : result.score >= 50 ? '#E6A23C' : '#F56C6C'" />
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
const tabs = [{ name: '文案检测' }, { name: '图片检测' }], current = ref(0)
const textContent = ref(''), imageSrc = ref(''), checking = ref(false), result = ref<any>(null)

function chooseImage() { uni.chooseImage({ count: 1, success: (res) => { imageSrc.value = res.tempFilePaths[0] } }) }

async function checkText() {
  if (!textContent.value.trim()) { uni.showToast({ title: '请输入内容', icon: 'none' }); return }
  checking.value = true
  result.value = null
  try {
    // TODO: Call cloud function
    result.value = { passed: true, score: 95, summary: '文案合规，未发现违禁词', issues: [] }
  } catch (e) { uni.showToast({ title: '检测失败，请重试', icon: 'none' }) }
  finally { checking.value = false }
}

async function checkImage() {
  if (!imageSrc.value) return
  checking.value = true
  result.value = null
  try {
    // TODO: Call cloud function
    result.value = { passed: true, score: 90, summary: '图片合规', issues: [] }
  } catch (e) { uni.showToast({ title: '检测失败，请重试', icon: 'none' }) }
  finally { checking.value = false }
}
</script>

<style scoped lang="scss">
.page { min-height: 100vh; background: #f5f7fa; }
.content { padding: 24rpx; }
.tab-content { margin-top: 24rpx; }
.upload-area {
  background: #fff;
  border-radius: 16rpx;
  padding: 80rpx 32rpx;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.06);
  &:active { opacity: 0.85; }
}
.hint { color: #909399; font-size: 28rpx; margin-top: 16rpx; }
.preview-img { width: 100%; border-radius: 12rpx; margin-bottom: 16rpx; }
.loading-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 48rpx 0;
}
.loading-text { font-size: 26rpx; color: #999; margin-top: 16rpx; }
.result-section { margin-top: 28rpx; }
.issues { margin-top: 24rpx; }
.issue-item {
  background: #fff;
  padding: 20rpx;
  border-radius: 12rpx;
  margin-bottom: 12rpx;
  box-shadow: 0 2rpx 8rpx rgba(0,0,0,0.04);
}
.severity-high { border-left: 6rpx solid #f56c6c; }
.severity-medium { border-left: 6rpx solid #e6a23c; }
.severity-low { border-left: 6rpx solid #909399; }
.issue-type { font-weight: 600; font-size: 26rpx; }
.issue-desc { font-size: 26rpx; margin-left: 12rpx; }
.issue-suggest { color: #606266; font-size: 24rpx; margin-top: 8rpx; display: block; }
.score { margin-top: 24rpx; display: flex; align-items: center; gap: 16rpx; }
.score-label { font-size: 26rpx; color: #333; font-weight: 500; flex-shrink: 0; }
</style>
