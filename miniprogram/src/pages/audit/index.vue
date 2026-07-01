<template>
  <view class="audit-page">
    <!-- Header Stats -->
    <view class="stat-cards">
      <view class="stat-card stat-card--pending">
        <text class="stat-num">{{ pendingCount }}</text>
        <text class="stat-label">待审核</text>
      </view>
      <view class="stat-card stat-card--high">
        <text class="stat-num">{{ highRiskCount }}</text>
        <text class="stat-label">高风险</text>
      </view>
      <view class="stat-card stat-card--done">
        <text class="stat-num">{{ approvedCount }}</text>
        <text class="stat-label">已通过</text>
      </view>
    </view>

    <!-- One-click Pass All -->
    <view class="batch-section">
      <button
        class="batch-pass-btn"
        :loading="batchLoading"
        :disabled="pendingCount === 0"
        @click="handleBatchPassAll"
      >
        <text class="batch-icon">✅</text>
        <text class="batch-text">一键审核通过全部 ({{ pendingCount }})</text>
      </button>
    </view>

    <!-- Loading -->
    <view v-if="loading" class="loading-wrap">
      <u-loading-icon size="36" color="#1677ff" />
      <text class="loading-text">加载中...</text>
    </view>

    <!-- Pending Items List -->
    <view v-else class="list-section">
      <view class="list-header">
        <text class="list-title">待审核内容</text>
        <view class="filter-tabs">
          <text
            class="filter-tab"
            :class="{ 'filter-tab--active': activeFilter === '' }"
            @click="activeFilter = ''"
          >全部</text>
          <text
            class="filter-tab filter-tab--high"
            :class="{ 'filter-tab--active': activeFilter === 'high' }"
            @click="activeFilter = 'high'"
          >🔴 高风险</text>
          <text
            class="filter-tab filter-tab--medium"
            :class="{ 'filter-tab--active': activeFilter === 'medium' }"
            @click="activeFilter = 'medium'"
          >🟡 中风险</text>
        </view>
      </view>

      <view v-if="filteredItems.length === 0" class="empty-state">
        <text class="empty-icon">🎉</text>
        <text class="empty-text">暂无待审核内容</text>
      </view>

      <view
        v-for="item in filteredItems"
        :key="item.id"
        class="audit-item"
      >
        <view class="item-header">
          <view class="item-meta">
            <text class="item-type-tag" :class="'type-' + item.type">
              {{ item.type === 'image' ? '📷 图片' : '📝 文本' }}
            </text>
            <text class="item-risk-tag" :class="'risk-' + item.risk">
              {{ riskLabel(item.risk) }}
            </text>
          </view>
          <text class="item-time">{{ item.time }}</text>
        </view>

        <view class="item-content">
          <text class="content-text">{{ item.content }}</text>
        </view>

        <view class="item-footer">
          <text class="item-author">作者：{{ item.author }}</text>
          <view class="item-actions">
            <button
              class="action-btn action-btn--approve"
              size="mini"
              @click="handleApprove(item)"
            >通过</button>
            <button
              class="action-btn action-btn--reject"
              size="mini"
              @click="handleReject(item)"
            >驳回</button>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { onPullDownRefresh } from '@dcloudio/uni-app'

const batchLoading = ref(false)
const activeFilter = ref('')
const loading = ref(false)

const auditItems = ref([])

const pendingItems = computed(() => auditItems.value.filter(i => i.status === 'pending'))
const pendingCount = computed(() => pendingItems.value.length)
const highRiskCount = computed(() => pendingItems.value.filter(i => i.risk === 'high').length)
const approvedCount = computed(() => auditItems.value.filter(i => i.status === 'approved').length)

const filteredItems = computed(() => {
  if (!activeFilter.value) return pendingItems.value
  return pendingItems.value.filter(i => i.risk === activeFilter.value)
})

function riskLabel(risk) {
  return { high: '🔴 高风险', medium: '🟡 中风险', low: '🟢 低风险' }[risk] || risk
}

async function loadAuditData() {
  loading.value = true
  try {
    const token = uni.getStorageSync('token')
    const res = await uni.cloud.callFunction({
      name: 'product-service',
      data: {
        action: 'getPendingAudit',
        token
      }
    })

    if (res.result && res.result.success) {
      auditItems.value = (res.result.materials || []).map(m => ({
        id: m._id,
        content: m.name || m.description || '无内容',
        author: m.created_by || '未知',
        time: formatTime(m.created_at),
        risk: m.risk_level || 'low',
        status: m.status || 'pending',
        type: m.image_url ? 'image' : 'text',
        materialId: m._id
      }))
    }
  } catch (e) {
    console.error('Load audit data failed:', e)
    uni.showToast({ title: '加载失败', icon: 'none' })
  } finally {
    loading.value = false
  }
}

function formatTime(timestamp) {
  if (!timestamp) return ''
  const date = timestamp instanceof Date ? timestamp : new Date(timestamp)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hour = String(date.getHours()).padStart(2, '0')
  const minute = String(date.getMinutes()).padStart(2, '0')
  return `${year}-${month}-${day} ${hour}:${minute}`
}

async function handleApprove(item) {
  try {
    const token = uni.getStorageSync('token')
    const res = await uni.cloud.callFunction({
      name: 'product-service',
      data: {
        action: 'approveMaterial',
        data: { materialId: item.materialId },
        token
      }
    })

    if (res.result && res.result.success) {
      item.status = 'approved'
      uni.showToast({ title: '已通过', icon: 'success' })
      await loadAuditData()
    } else {
      uni.showToast({ title: res.result?.message || '操作失败', icon: 'none' })
    }
  } catch (e) {
    console.error('Approve failed:', e)
    uni.showToast({ title: '操作失败', icon: 'none' })
  }
}

function handleReject(item) {
  uni.showModal({
    title: '驳回确认',
    content: '确定驳回该内容吗？',
    confirmText: '确认驳回',
    confirmColor: '#ff4d4f',
    async success(res) {
      if (res.confirm) {
        try {
          const token = uni.getStorageSync('token')
          const result = await uni.cloud.callFunction({
            name: 'product-service',
            data: {
              action: 'rejectMaterial',
              data: { materialId: item.materialId },
              token
            }
          })

          if (result.result && result.result.success) {
            item.status = 'rejected'
            uni.showToast({ title: '已驳回', icon: 'none' })
            await loadAuditData()
          } else {
            uni.showToast({ title: result.result?.message || '操作失败', icon: 'none' })
          }
        } catch (e) {
          console.error('Reject failed:', e)
          uni.showToast({ title: '操作失败', icon: 'none' })
        }
      }
    }
  })
}

async function handleBatchPassAll() {
  if (pendingCount.value === 0) return
  uni.showModal({
    title: '⚠️ 确认操作',
    content: `确定一键通过全部 ${pendingCount.value} 条待审核内容吗？`,
    confirmText: '确认通过',
    async success(res) {
      if (res.confirm) {
        batchLoading.value = true
        try {
          const token = uni.getStorageSync('token')
          const pending = pendingItems.value

          for (const item of pending) {
            await uni.cloud.callFunction({
              name: 'product-service',
              data: {
                action: 'approveMaterial',
                data: { materialId: item.materialId },
                token
              }
            })
          }

          uni.showToast({ title: '全部已通过', icon: 'success' })
          await loadAuditData()
        } catch (e) {
          console.error('Batch approve failed:', e)
          uni.showToast({ title: '批量操作失败', icon: 'none' })
        } finally {
          batchLoading.value = false
        }
      }
    }
  })
}

onMounted(() => {
  loadAuditData()
})

onPullDownRefresh(async () => {
  await loadAuditData()
  uni.stopPullDownRefresh()
})
</script>

<style lang="scss" scoped>
.audit-page { min-height: 100vh; background: #f5f6fa; padding: 24rpx; }

.loading-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80rpx 0;
}
.loading-text { font-size: 26rpx; color: #999; margin-top: 16rpx; }

.stat-cards { display: flex; flex-direction: row; gap: 16rpx; margin-bottom: 24rpx; }
.stat-card {
  flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center;
  padding: 28rpx 16rpx; border-radius: 16rpx; gap: 8rpx;
}
.stat-card--pending { background: #fff7e6; border: 2rpx solid #ffd591; }
.stat-card--high { background: #fff2f0; border: 2rpx solid #ffccc7; }
.stat-card--done { background: #f6ffed; border: 2rpx solid #b7eb8f; }
.stat-num { font-size: 52rpx; font-weight: 800; color: #1a1a1a; }
.stat-label { font-size: 22rpx; color: #888; }

.batch-section { margin-bottom: 24rpx; }
.batch-pass-btn {
  width: 100%; height: 96rpx; background: #07C160; color: #fff;
  border-radius: 48rpx; font-size: 30rpx; font-weight: 700;
  display: flex; flex-direction: row; align-items: center; justify-content: center; gap: 12rpx;
  border: none;
}
.batch-pass-btn[disabled] { background: #ccc; }
.batch-pass-btn:active { opacity: 0.85; }
.batch-icon { font-size: 32rpx; }
.batch-text { font-size: 30rpx; }

.list-section { background: #fff; border-radius: 16rpx; padding: 24rpx; }
.list-header { display: flex; flex-direction: row; align-items: center; justify-content: space-between; margin-bottom: 20rpx; flex-wrap: wrap; gap: 12rpx; }
.list-title { font-size: 28rpx; font-weight: 700; color: #1a1a1a; }
.filter-tabs { display: flex; flex-direction: row; gap: 12rpx; }
.filter-tab { font-size: 22rpx; color: #888; padding: 6rpx 16rpx; border-radius: 24rpx; border: 2rpx solid #e0e0e0; }
.filter-tab--active { background: #1677ff; color: #fff; border-color: #1677ff; }

.empty-state { display: flex; flex-direction: column; align-items: center; padding: 60rpx 0; gap: 16rpx; }
.empty-icon { font-size: 64rpx; }
.empty-text { font-size: 28rpx; color: #bbb; }

.audit-item {
  border: 2rpx solid #f0f0f0; border-radius: 12rpx;
  padding: 20rpx; margin-bottom: 16rpx;
}
.audit-item:last-child { margin-bottom: 0; }
.item-header { display: flex; flex-direction: row; align-items: center; justify-content: space-between; margin-bottom: 12rpx; }
.item-meta { display: flex; flex-direction: row; gap: 10rpx; }
.item-type-tag { font-size: 20rpx; padding: 4rpx 12rpx; border-radius: 8rpx; background: #f0f5ff; color: #1677ff; }
.item-risk-tag { font-size: 20rpx; padding: 4rpx 12rpx; border-radius: 8rpx; }
.risk-high { background: #fff2f0; color: #ff4d4f; }
.risk-medium { background: #fff7e6; color: #fa8c16; }
.risk-low { background: #f6ffed; color: #52c41a; }
.item-time { font-size: 20rpx; color: #bbb; }

.item-content { margin-bottom: 16rpx; }
.content-text { font-size: 26rpx; color: #333; line-height: 1.5; }

.item-footer { display: flex; flex-direction: row; align-items: center; justify-content: space-between; }
.item-author { font-size: 22rpx; color: #888; }
.item-actions { display: flex; flex-direction: row; gap: 16rpx; }
.action-btn { font-size: 24rpx; padding: 0 24rpx; height: 56rpx; border-radius: 28rpx; border: none; }
.action-btn--approve { background: #07C160; color: #fff; }
.action-btn--approve:active { opacity: 0.85; }
.action-btn--reject { background: #fff2f0; color: #ff4d4f; border: 2rpx solid #ffccc7; }
.action-btn--reject:active { opacity: 0.85; }
</style>
