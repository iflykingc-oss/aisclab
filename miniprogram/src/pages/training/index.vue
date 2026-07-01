<template>
  <view class="page">
    <u-navbar title="AI 员工培训" :border="false" :background="{background:'#fff'}" />
    <view class="content">
      <view class="form-card">
        <view class="form-row">
          <text class="form-label">岗位角色</text>
          <picker :range="roleLabels" @change="onRoleChange">
            <view class="picker-val">{{ currentRoleLabel }} ›</view>
          </picker>
        </view>
        <view class="form-row">
          <text class="form-label">培训场景</text>
          <picker :range="scenarioLabels" @change="onScenarioChange">
            <view class="picker-val">{{ currentScenarioLabel }} ›</view>
          </picker>
        </view>
        <u-button type="primary" @click="generate" :loading="loading" :disabled="loading" style="margin-top:24rpx">
          生成培训指南
        </u-button>
      </view>

      <view v-if="loading" class="loading-wrap">
        <u-loading-icon size="36" color="#1677ff" />
        <text class="loading-text">正在生成培训指南...</text>
      </view>

      <view v-else-if="guide" class="guide-section">
        <view class="guide-card">
          <text class="guide-title">培训指南</text>
          <view v-for="(s,i) in guide.sections" :key="i" class="section-item">
            <text class="section-title">{{s.title}}</text>
            <text class="section-content">{{s.content}}</text>
            <text v-for="t in s.tips" :key="t" class="tip">• {{t}}</text>
          </view>
        </view>
      </view>

      <view v-else-if="!loading && generated" class="empty-wrap">
        <u-empty mode="data" text="生成失败，请重试" :icon-size="80" />
        <u-button type="primary" size="small" @click="generate" style="margin-top:24rpx">重新生成</u-button>
      </view>
    </view>
  </view>
</template>
<script setup lang="ts">
import { ref, computed } from 'vue'

const roles = [{label:'店员',value:'employee'},{label:'店长',value:'manager'},{label:'设计师',value:'designer'}]
const scenarios = [{label:'海报设计',value:'poster_design'},{label:'文案撰写',value:'copywriting'},{label:'合规审核',value:'compliance'}]

const roleLabels = roles.map(r => r.label)
const scenarioLabels = scenarios.map(s => s.label)

const roleIdx = ref(0)
const scenarioIdx = ref(0)
const loading = ref(false)
const guide = ref<any>(null)
const generated = ref(false)

const currentRoleLabel = computed(() => roles[roleIdx.value].label)
const currentScenarioLabel = computed(() => scenarios[scenarioIdx.value].label)

function onRoleChange(e: any) { roleIdx.value = Number(e.detail.value) }
function onScenarioChange(e: any) { scenarioIdx.value = Number(e.detail.value) }

async function generate() {
  loading.value = true
  guide.value = null
  generated.value = false
  try {
    guide.value = {sections:[{title:'基础知识',content:'了解物料管理基本流程',tips:['熟悉系统界面','掌握基本操作','了解审核流程']}]}
    generated.value = true
  } catch (e) {
    uni.showToast({title:'生成失败，请重试',icon:'none'})
    generated.value = true
  } finally {
    loading.value = false
  }
}
</script>
<style scoped lang="scss">
.page { min-height: 100vh; background: #f5f7fa; }
.content { padding: 24rpx; }
.form-card {
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.06);
}
.form-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20rpx 0;
  border-bottom: 1rpx solid #f0f0f0;
  &:last-of-type { border-bottom: none; }
}
.form-label {
  font-size: 28rpx;
  color: #333;
  font-weight: 500;
}
.picker-val {
  font-size: 28rpx;
  color: #1677ff;
}
.loading-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80rpx 0;
}
.loading-text { font-size: 26rpx; color: #999; margin-top: 16rpx; }
.empty-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80rpx 0;
}
.guide-section { margin-top: 24rpx; }
.guide-card {
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.06);
}
.guide-title {
  font-weight: 700;
  font-size: 32rpx;
  color: #1a1a1a;
  display: block;
  margin-bottom: 20rpx;
}
.section-item { margin-bottom: 24rpx; }
.section-title {
  font-weight: 700;
  font-size: 28rpx;
  color: #303133;
  display: block;
  margin-bottom: 8rpx;
}
.section-content {
  color: #606266;
  font-size: 26rpx;
  display: block;
  margin-bottom: 12rpx;
  line-height: 1.6;
}
.tip {
  color: #1677ff;
  font-size: 24rpx;
  display: block;
  margin: 6rpx 0;
}
</style>
