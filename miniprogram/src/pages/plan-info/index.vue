<template>
  <view class="plan-page">
    <!-- 顶部套餐卡片 -->
    <view class="plan-header-card">
      <view class="plan-header-bg">
        <view class="plan-header-content">
          <view class="plan-name-row">
            <u-tag
              :text="planInfo.plan_name || '基础版'"
              type="warning"
              size="mini"
              plain
              class="plan-tag"
            />
          </view>
          <text class="plan-name">{{ planInfo.plan_name || '基础版套餐' }}</text>
          <text class="plan-expire">
            {{ planInfo.expire_at ? '到期时间：' + formatDate(planInfo.expire_at) : '长期有效' }}
          </text>
          <view class="plan-status-row">
            <view class="plan-status-dot" :class="planInfo.is_active ? 'dot-active' : 'dot-expired'" />
            <text class="plan-status-text">{{ planInfo.is_active ? '套餐生效中' : '套餐已到期' }}</text>
          </view>
        </view>
      </view>
    </view>

    <view v-if="loading" class="plan-loading">
      <u-loading-icon size="36" color="#1677ff" />
      <text class="plan-loading-text">加载中...</text>
    </view>

    <scroll-view v-else scroll-y class="plan-scroll">

      <!-- 额度概览 -->
      <view class="section">
        <text class="section-title">额度使用情况</text>

        <!-- OCR -->
        <view class="quota-item">
          <view class="quota-header">
            <text class="quota-name">📷 OCR 识别</text>
            <text class="quota-count">{{ quotaData.ocr_used }} / {{ quotaData.ocr_total }}</text>
          </view>
          <u-line-progress
            :percentage="calcPct(quotaData.ocr_used, quotaData.ocr_total)"
            :show-percent="false"
            active-color="#1677ff"
            inactive-color="#f0f0f0"
            height="12"
          />
        </view>

        <!-- 文案 -->
        <view class="quota-item">
          <view class="quota-header">
            <text class="quota-name">✍️ 文案生成</text>
            <text class="quota-count">{{ quotaData.copy_used }} / {{ quotaData.copy_total }}</text>
          </view>
          <u-line-progress
            :percentage="calcPct(quotaData.copy_used, quotaData.copy_total)"
            :show-percent="false"
            active-color="#07C160"
            inactive-color="#f0f0f0"
            height="12"
          />
        </view>

        <!-- 海报 -->
        <view class="quota-item">
          <view class="quota-header">
            <text class="quota-name">🖼️ 海报生成</text>
            <text class="quota-count">{{ quotaData.poster_used }} / {{ quotaData.poster_total }}</text>
          </view>
          <u-line-progress
            :percentage="calcPct(quotaData.poster_used, quotaData.poster_total)"
            :show-percent="false"
            active-color="#fa8c16"
            inactive-color="#f0f0f0"
            height="12"
          />
        </view>

        <!-- 语音 -->
        <view class="quota-item">
          <view class="quota-header">
            <text class="quota-name">🔊 语音合成</text>
            <text class="quota-count">{{ quotaData.voice_used }} / {{ quotaData.voice_total }}</text>
          </view>
          <u-line-progress
            :percentage="calcPct(quotaData.voice_used, quotaData.voice_total)"
            :show-percent="false"
            active-color="#722ed1"
            inactive-color="#f0f0f0"
            height="12"
          />
        </view>

        <!-- 经营分析 -->
        <view class="quota-item">
          <view class="quota-header">
            <text class="quota-name">📊 经营分析</text>
            <text class="quota-count">{{ quotaData.analysis_used }} / {{ quotaData.analysis_total }}</text>
          </view>
          <u-line-progress
            :percentage="calcPct(quotaData.analysis_used, quotaData.analysis_total)"
            :show-percent="false"
            active-color="#eb2f96"
            inactive-color="#f0f0f0"
            height="12"
          />
        </view>
      </view>

      <!-- 成员与容量 -->
      <view class="section">
        <text class="section-title">团队与存储</text>

        <u-cell
          title="团队成员"
          :value="memberText"
          icon="account"
          :border="true"
        />
        <u-cell
          title="素材容量"
          :value="storageText"
          icon="photo"
          :border="false"
        />
        <view class="storage-bar-wrap">
          <u-line-progress
            :percentage="calcPct(planInfo.storage_used_mb, planInfo.storage_total_mb)"
            :show-percent="false"
            active-color="#1677ff"
            inactive-color="#f0f0f0"
            height="10"
          />
          <view class="storage-labels">
            <text class="storage-used">已用 {{ formatStorage(planInfo.storage_used_mb) }}</text>
            <text class="storage-total">共 {{ formatStorage(planInfo.storage_total_mb) }}</text>
          </view>
        </view>
      </view>

      <!-- 套餐权益 -->
      <view class="section">
        <text class="section-title">套餐权益</text>
        <view class="benefit-list">
          <view
            v-for="(benefit, idx) in planInfo.benefits || defaultBenefits"
            :key="idx"
            class="benefit-item"
          >
            <text class="benefit-check">✓</text>
            <text class="benefit-text">{{ benefit }}</text>
          </view>
        </view>
      </view>

      <!-- 底部占位 -->
      <view style="height: 160rpx;" />
    </scroll-view>

    <!-- 底部按钮 -->
    <view class="plan-bottom-bar">
      <u-button
        type="primary"
        class="upgrade-btn"
        @click="contactAdmin"
      >
        联系管理员升级
      </u-button>
    </view>

    <!-- 联系方式弹窗 -->
    <u-popup :show="showContact" mode="bottom" :round="20" @close="showContact = false">
      <view class="contact-popup">
        <text class="contact-title">联系管理员</text>
        <view class="contact-info-list">
          <view class="contact-info-item">
            <text class="contact-label">微信</text>
            <text class="contact-value selectable">{{ adminContact.wechat || 'aimat.app' }}</text>
          </view>
          <view class="contact-info-item">
            <text class="contact-label">电话</text>
            <text class="contact-value selectable">{{ adminContact.phone || '请联系管理员' }}</text>
          </view>
        </view>
        <u-button type="primary" @click="copyContact">复制联系方式</u-button>
        <view style="height: 20rpx;" />
      </view>
    </u-popup>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { getUserQuota } from '@/utils/cloud.js'
import { getCurrentRole, checkPermission } from '@/utils/permissions.js'

// ─── State ───────────────────────────────────────────────────────────────
const loading = ref(false)
const showContact = ref(false)

const planInfo = ref({
  plan_name: '',
  expire_at: '',
  is_active: true,
  member_count: 0,
  member_limit: 5,
  storage_used_mb: 0,
  storage_total_mb: 500,
  benefits: null,
})

const quotaData = ref({
  ocr_used: 0,
  ocr_total: 100,
  copy_used: 0,
  copy_total: 100,
  poster_used: 0,
  poster_total: 50,
  voice_used: 0,
  voice_total: 50,
  analysis_used: 0,
  analysis_total: 30,
})

const adminContact = ref({
  wechat: uni.getStorageSync('contact_info') || 'aimat.app',
  phone: '',
})

const defaultBenefits = [
  'OCR 智能识别商品信息',
  'AI 文案一键生成',
  '九宫格海报生成',
  '素材库管理',
  '数据看板统计',
]

// ─── Computed ────────────────────────────────────────────────────────────
const memberText = computed(() => {
  const used = planInfo.value.member_count || 0
  const limit = planInfo.value.member_limit || 5
  return `${used} / ${limit} 人`
})

const storageText = computed(() => {
  return `${formatStorage(planInfo.value.storage_used_mb)} / ${formatStorage(planInfo.value.storage_total_mb)}`
})

// ─── Utils ───────────────────────────────────────────────────────────────
function calcPct(used, total) {
  if (!total || total <= 0) return 0
  const pct = Math.round((used / total) * 100)
  return Math.min(pct, 100)
}

function formatDate(dateStr) {
  if (!dateStr) return ''
  try {
    const d = new Date(dateStr)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  } catch (_) {
    return dateStr
  }
}

function formatStorage(mb) {
  if (!mb || mb <= 0) return '0 MB'
  if (mb >= 1024) return (mb / 1024).toFixed(1) + ' GB'
  return mb + ' MB'
}

// ─── Load data ───────────────────────────────────────────────────────────
async function loadPlanInfo() {
  loading.value = true
  try {
    // Try to get quota info from cloud function
    const quota = await getUserQuota()
    if (quota) {
      quotaData.value.ocr_used = quota.ocr_used ?? quota.quota_used ?? 0
      quotaData.value.ocr_total = quota.ocr_total ?? quota.quota_total ?? 100
      quotaData.value.copy_used = quota.copy_used ?? 0
      quotaData.value.copy_total = quota.copy_total ?? 100
      quotaData.value.poster_used = quota.poster_used ?? 0
      quotaData.value.poster_total = quota.poster_total ?? 50
      quotaData.value.voice_used = quota.voice_used ?? 0
      quotaData.value.voice_total = quota.voice_total ?? 50
      quotaData.value.analysis_used = quota.analysis_used ?? 0
      quotaData.value.analysis_total = quota.analysis_total ?? 30

      planInfo.value.plan_name = quota.plan_name || (uni.getStorageSync('is_pro_member') ? '专业版' : '基础版')
      planInfo.value.expire_at = quota.expire_at || ''
      planInfo.value.is_active = quota.is_active !== false
      planInfo.value.member_count = quota.member_count ?? 1
      planInfo.value.member_limit = quota.member_limit ?? 5
      planInfo.value.storage_used_mb = quota.storage_used_mb ?? 0
      planInfo.value.storage_total_mb = quota.storage_total_mb ?? 500
      planInfo.value.benefits = quota.benefits || null
    } else {
      // Fallback: use local storage flags
      const isPro = uni.getStorageSync('is_pro_member')
      planInfo.value.plan_name = isPro ? '专业版' : '基础版'
      planInfo.value.is_active = true
    }
  } catch (e) {
    console.warn('[PlanInfo] loadPlanInfo error:', e)
    // Graceful degradation
    const isPro = uni.getStorageSync('is_pro_member')
    planInfo.value.plan_name = isPro ? '专业版' : '基础版'
    planInfo.value.is_active = true
  } finally {
    loading.value = false
  }
}

// ─── Actions ─────────────────────────────────────────────────────────────
function contactAdmin() {
  showContact.value = true
}

function copyContact() {
  const contact = adminContact.value
  const text = `微信：${contact.wechat || 'aimat.app'}${contact.phone ? '\n电话：' + contact.phone : ''}`
  uni.setClipboardData({
    data: text,
    success: () => {
      showContact.value = false
      uni.showToast({ title: '联系方式已复制', icon: 'success' })
    },
  })
}

// ─── Lifecycle ───────────────────────────────────────────────────────────
onMounted(() => {
  loadPlanInfo()
})
</script>

<style lang="scss" scoped>
.plan-page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: #f5f6fa;
}

// 顶部渐变卡片
.plan-header-card {
  position: relative;
  width: 100%;
}

.plan-header-bg {
  background: linear-gradient(135deg, #1677ff 0%, #36cfc9 100%);
  padding: 60rpx 32rpx 80rpx;
}

.plan-header-content {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}

.plan-name-row {
  margin-bottom: 8rpx;
}

.plan-tag {
  align-self: flex-start;
}

.plan-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80rpx 0;
}
.plan-loading-text { font-size: 26rpx; color: #999; margin-top: 16rpx; }

.plan-name {
  font-size: 44rpx;
  font-weight: 800;
  color: #ffffff;
}

.plan-expire {
  font-size: 26rpx;
  color: rgba(255, 255, 255, 0.8);
}

.plan-status-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 10rpx;
  margin-top: 8rpx;
}

.plan-status-dot {
  width: 16rpx;
  height: 16rpx;
  border-radius: 50%;
}

.dot-active { background: #52c41a; }
.dot-expired { background: #ff4d4f; }

.plan-status-text {
  font-size: 24rpx;
  color: rgba(255, 255, 255, 0.9);
}

// Scroll
.plan-scroll {
  flex: 1;
  margin-top: -40rpx;
  border-radius: 24rpx 24rpx 0 0;
  background: #f5f6fa;
  padding-top: 8rpx;
}

// Section
.section {
  background: #ffffff;
  border-radius: 16rpx;
  margin: 20rpx 24rpx 0;
  padding: 24rpx;
}

.section-title {
  display: block;
  font-size: 28rpx;
  font-weight: 700;
  color: #1a1a1a;
  margin-bottom: 24rpx;
}

// Quota items
.quota-item {
  margin-bottom: 24rpx;

  &:last-child { margin-bottom: 0; }
}

.quota-header {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12rpx;
}

.quota-name {
  font-size: 26rpx;
  color: #333;
}

.quota-count {
  font-size: 24rpx;
  color: #888;
  font-family: monospace;
}

// Storage
.storage-bar-wrap {
  padding: 0 32rpx 16rpx;
}

.storage-labels {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  margin-top: 8rpx;
}

.storage-used { font-size: 22rpx; color: #1677ff; }
.storage-total { font-size: 22rpx; color: #bbb; }

// Benefits
.benefit-list {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.benefit-item {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 16rpx;
}

.benefit-check {
  font-size: 28rpx;
  color: #07C160;
  font-weight: 700;
  width: 32rpx;
  flex-shrink: 0;
}

.benefit-text {
  font-size: 26rpx;
  color: #333;
}

// Bottom bar
.plan-bottom-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 20rpx 32rpx;
  padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
  background: #ffffff;
  border-top: 1rpx solid #f0f0f0;
  box-shadow: 0 -4rpx 16rpx rgba(0, 0, 0, 0.06);
}

.upgrade-btn {
  width: 100%;
}

// Contact popup
.contact-popup {
  padding: 32rpx 32rpx 20rpx;
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.contact-title {
  font-size: 32rpx;
  font-weight: 700;
  color: #1a1a1a;
  text-align: center;
  margin-bottom: 8rpx;
}

.contact-info-list {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  background: #f5f6fa;
  border-radius: 12rpx;
  padding: 20rpx 24rpx;
}

.contact-info-item {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 16rpx;
}

.contact-label {
  font-size: 24rpx;
  color: #888;
  width: 60rpx;
}

.contact-value {
  font-size: 28rpx;
  color: #1a1a1a;
  font-weight: 600;
  user-select: all;
}
</style>
