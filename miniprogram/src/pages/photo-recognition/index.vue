<template>
  <view class="page">
    <u-navbar title="AI 拍照识图" :border="false" :background="{ background: '#fff' }" />
    <view class="content">
      <!-- Upload area -->
      <view class="upload-area" @click="chooseImage" v-if="!imageSrc">
        <u-icon name="photo" size="60" color="#c0c4cc"></u-icon>
        <text class="hint">点击拍照或选择图片</text>
      </view>
      <view v-else class="image-preview">
        <image :src="imageSrc" mode="aspectFit" class="preview-img" />
        <view class="actions">
          <u-button type="primary" :loading="recognizing" @click="recognize" :disabled="recognizing">AI 识别</u-button>
          <u-button type="info" @click="reset" :disabled="recognizing">重新选择</u-button>
        </view>
      </view>
      <!-- Loading -->
      <view v-if="recognizing" class="loading-wrap">
        <u-loading-icon size="36" color="#1677ff" />
        <text class="loading-text">正在识别中...</text>
      </view>
      <!-- Result -->
      <view v-if="result" class="result-card">
        <u-card :border="false">
          <template #title><text class="card-title">识别结果</text></template>
          <view class="result-item"><text class="label">品类：</text><text>{{ result.category }}</text></view>
          <view class="result-item"><text class="label">置信度：</text><text>{{ Math.round(result.confidence * 100) }}%</text></view>
          <view class="result-item"><text class="label">描述：</text><text>{{ result.description }}</text></view>
          <view class="tags" v-if="result.suggestedTags?.length">
            <text class="tag" v-for="t in result.suggestedTags" :key="t">#{{ t }}</text>
          </view>
          <u-button type="success" @click="saveAsMaterial" :loading="saving" :disabled="saving" style="margin-top:24rpx">保存为物料</u-button>
        </u-card>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
const imageSrc = ref(''), recognizing = ref(false), saving = ref(false)
const result = ref<any>(null)

function chooseImage() {
  uni.chooseImage({ count: 1, sourceType: ['camera', 'album'], success: (res) => { imageSrc.value = res.tempFilePaths[0] } })
}

async function recognize() {
  if (!imageSrc.value) return
  recognizing.value = true
  try {
    // TODO: Call cloud function
    result.value = { category: '服装', confidence: 0.92, description: '男士休闲衬衫', suggestedTags: ['衬衫', '休闲', '男士'] }
    uni.showToast({ title: '识别成功', icon: 'success' })
  } catch (e) { uni.showToast({ title: '识别失败，请重试', icon: 'none' }) }
  finally { recognizing.value = false }
}

async function saveAsMaterial() {
  saving.value = true
  try {
    // TODO: Call cloud function
    uni.showToast({ title: '已保存', icon: 'success' })
  } catch (e) { uni.showToast({ title: '保存失败，请重试', icon: 'none' }) }
  finally { saving.value = false }
}

function reset() { imageSrc.value = ''; result.value = null }
</script>

<style scoped lang="scss">
.page { min-height: 100vh; background: #f5f7fa; }
.content { padding: 24rpx; }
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
.image-preview {
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.06);
}
.preview-img { width: 100%; height: 400rpx; border-radius: 12rpx; }
.actions { margin-top: 24rpx; display: flex; gap: 16rpx; }
.loading-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 48rpx 0;
}
.loading-text { font-size: 26rpx; color: #999; margin-top: 16rpx; }
.result-card { margin-top: 24rpx; }
.card-title { font-weight: 600; font-size: 32rpx; }
.result-item { margin-bottom: 16rpx; }
.label { color: #909399; font-size: 26rpx; }
.tags { display: flex; flex-wrap: wrap; gap: 12rpx; margin-top: 12rpx; }
.tag {
  background: #ecf5ff;
  color: #409eff;
  padding: 8rpx 20rpx;
  border-radius: 24rpx;
  font-size: 24rpx;
}
</style>
