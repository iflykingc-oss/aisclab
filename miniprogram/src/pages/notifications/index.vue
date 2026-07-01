<template>
  <view class="notification-page">
    <view class="notif-header">
      <view class="notif-stat">
        <text class="notif-stat-num">{{ unreadCount }}</text>
        <text class="notif-stat-label">未读</text>
      </view>
      <view class="notif-stat" @click="handleMarkAllRead">
        <text class="notif-stat-icon">✓</text>
        <text class="notif-stat-label">全部已读</text>
      </view>
    </view>

    <view class="notif-filter">
      <view
        v-for="tab in tabs"
        :key="tab.value"
        class="notif-filter-tab"
        :class="{ 'notif-filter-tab--active': activeTab === tab.value }"
        @click="activeTab = tab.value; loadNotifications()"
      >
        {{ tab.label }}
      </view>
    </view>

    <view v-if="loading" class="notif-loading">
      <u-loading-icon size="36" color="#1677ff" />
      <text class="notif-loading-text">加载中...</text>
    </view>

    <view class="notif-list" v-else-if="notifList.length > 0">
      <view
        v-for="item in notifList"
        :key="item._id || item.id"
        class="notif-item"
        :class="{ 'notif-item--unread': !item.isRead }"
        @click="handleRead(item)"
      >
        <view class="notif-item-left">
          <text class="notif-icon">{{ getTypeIcon(item.type) }}</text>
          <view class="notif-content">
            <text class="notif-title">{{ item.title }}</text>
            <text class="notif-desc">{{ item.content }}</text>
            <text class="notif-time">{{ formatTime(item.createdAt) }}</text>
          </view>
        </view>
        <view class="notif-item-right">
          <text class="notif-unread-dot" v-if="!item.isRead"></text>
          <text class="notif-type-tag">{{ getTypeName(item.type) }}</text>
        </view>
      </view>
    </view>

    <view class="notif-empty" v-else>
      <text class="notif-empty-icon">📭</text>
      <text class="notif-empty-text">暂无通知消息</text>
    </view>

    <view class="notif-loadmore" v-if="hasMore && notifList.length > 0">
      <u-button type="info" size="small" :loading="loadingMore" @click="loadMore">
        {{ loadingMore ? '加载中...' : '加载更多' }}
      </u-button>
    </view>

    <!-- 报告详情弹层 -->
    <view v-if="reportItem" class="notif-report-mask" @click.self="reportItem = null">
      <view class="notif-report-panel">
        <view class="notif-report-header">
          <text class="notif-report-title">{{ reportItem.extra.title }}</text>
          <text class="notif-report-close" @click="reportItem = null">✕</text>
        </view>
        <view class="notif-report-summary">
          <text class="notif-report-summary-text">{{ reportItem.extra.summary }}</text>
        </view>
        <view
          v-for="(section, idx) in reportItem.extra.sections"
          :key="idx"
          class="notif-report-section"
        >
          <view class="notif-report-section-title">
            <text class="notif-report-section-dot"></text>
            <text class="notif-report-section-label">{{ section.title }}</text>
          </view>
          <text class="notif-report-section-content">{{ section.content }}</text>
        </view>
        <view class="notif-report-footer">
          <text class="notif-report-gen-at">生成于 {{ formatTime(reportItem.extra.generatedAt) }}</text>
        </view>
      </view>
    </view>

    <u-toast ref="toastRef" />
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  getNotificationTypeName,
  getNotificationTypeIcon,
  formatNotificationTime,
} from '@/utils/notification.js'

const toastRef = ref(null)
const notifList = ref([])
const unreadCount = ref(0)
const activeTab = ref('all')
const loading = ref(false)
const loadingMore = ref(false)
const currentPage = ref(1)
const hasMore = ref(true)
const reportItem = ref(null)

const tabs = [
  { label: '全部', value: 'all' },
  { label: '额度告警', value: 'quota_warn' },
  { label: '审核通知', value: 'audit_result' },
  { label: '系统公告', value: 'announcement' },
]

function getTypeName(type) { return getNotificationTypeName(type) }
function getTypeIcon(type) { return getNotificationTypeIcon(type) }
function formatTime(ts) { return formatNotificationTime(ts) }

async function loadUnreadCount() {
  try {
    const res = await getUnreadCount()
    if (res.code === 0) unreadCount.value = res.data?.count || 0
  } catch (e) {}
}

async function loadNotifications(isRefresh = false) {
  if (loading.value) return
  if (isRefresh) {
    currentPage.value = 1
    notifList.value = []
    hasMore.value = true
  }
  loading.value = true
  try {
    const params = { page: currentPage.value, pageSize: 20 }
    if (activeTab.value !== 'all') params.type = activeTab.value
    const res = await getNotifications(params)
    if (res.code === 0) {
      const list = res.data?.list || []
      if (isRefresh) notifList.value = list
      else notifList.value = [...notifList.value, ...list]
      hasMore.value = res.data?.hasMore || false
      currentPage.value++
    }
  } catch (e) {
    uni.showToast({ title: '加载失败', icon: 'none' })
  } finally {
    loading.value = false
    loadingMore.value = false
  }
}

function loadMore() {
  loadingMore.value = true
  loadNotifications()
}

async function handleRead(item) {
  if (!item.isRead) {
    try {
      await markAsRead(item._id || item.id)
      item.isRead = true
      loadUnreadCount()
    } catch (e) {}
  }
  if (item.type === 'announcement') {
    if (item.extra && item.extra.sections) {
      reportItem.value = item
    } else {
      uni.showToast({ title: item.title, icon: 'none', duration: 2000 })
    }
  } else if (item.type === 'audit_result') {
    uni.navigateTo({ url: '/pages/audit/index' })
  } else if (item.type === 'quota_warn') {
    uni.navigateTo({ url: '/pages/settings/settings' })
  }
}

async function handleMarkAllRead() {
  if (unreadCount.value === 0) {
    uni.showToast({ title: '已全部读完啦', icon: 'none' })
    return
  }
  uni.showModal({
    title: '全部已读',
    content: '确认将所有通知标记为已读？',
    success: async (res) => {
      if (!res.confirm) return
      try {
        const result = await markAllAsRead()
        if (result.code === 0) {
          unreadCount.value = 0
          notifList.value.forEach(item => { item.isRead = true })
          uni.showToast({ title: '已全部标记已读', icon: 'success' })
        }
      } catch (e) {
        uni.showToast({ title: '操作失败', icon: 'none' })
      }
    }
  })
}

onMounted(() => {
  loadNotifications(true)
  loadUnreadCount()
})
</script>

<style lang="scss" scoped>
.notification-page {
  min-height: 100vh;
  background: #f5f6fa;
  padding: 24rpx;
}

.notif-header {
  display: flex;
  justify-content: space-between;
  background: linear-gradient(135deg, #1677ff, #40a9ff);
  border-radius: 16rpx;
  padding: 32rpx 24rpx;
  margin-bottom: 24rpx;
}

.notif-stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  color: #fff;
}

.notif-stat-num {
  font-size: 48rpx;
  font-weight: 700;
}

.notif-stat-label {
  font-size: 24rpx;
  opacity: 0.85;
  margin-top: 4rpx;
}

.notif-stat-icon {
  font-size: 36rpx;
}

.notif-filter {
  display: flex;
  gap: 16rpx;
  margin-bottom: 24rpx;
  overflow-x: auto;
  white-space: nowrap;
}

.notif-filter-tab {
  padding: 12rpx 28rpx;
  border-radius: 32rpx;
  font-size: 26rpx;
  color: #666;
  background: #fff;
  flex-shrink: 0;
}

.notif-filter-tab--active {
  background: #1677ff;
  color: #fff;
}

.notif-list {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.notif-item {
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.notif-item--unread {
  border-left: 6rpx solid #1677ff;
}

.notif-item-left {
  display: flex;
  gap: 20rpx;
  flex: 1;
  overflow: hidden;
}

.notif-icon {
  font-size: 40rpx;
  flex-shrink: 0;
}

.notif-content {
  display: flex;
  flex-direction: column;
  gap: 6rpx;
  overflow: hidden;
}

.notif-title {
  font-size: 28rpx;
  font-weight: 600;
  color: #1a1a1a;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.notif-desc {
  font-size: 24rpx;
  color: #888;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.notif-time {
  font-size: 22rpx;
  color: #bbb;
}

.notif-item-right {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8rpx;
  flex-shrink: 0;
}

.notif-unread-dot {
  width: 12rpx;
  height: 12rpx;
  background: #ff4d4f;
  border-radius: 50%;
}

.notif-type-tag {
  font-size: 20rpx;
  color: #999;
  background: #f5f5f5;
  padding: 4rpx 12rpx;
  border-radius: 8rpx;
}

.notif-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 120rpx 0;
}

.notif-empty-icon {
  font-size: 80rpx;
  margin-bottom: 24rpx;
}

.notif-empty-text {
  font-size: 28rpx;
  color: #bbb;
}

.notif-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80rpx 0;
}
.notif-loading-text { font-size: 26rpx; color: #999; margin-top: 16rpx; }

.notif-loadmore {
  padding: 32rpx 0;
  display: flex;
  justify-content: center;
}

/* ---- 报告卡片弹层 ---- */
.notif-report-mask {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  z-index: 1000;
  display: flex;
  align-items: flex-end;
}

.notif-report-panel {
  width: 100%;
  background: #fff;
  border-radius: 32rpx 32rpx 0 0;
  padding: 40rpx 32rpx calc(40rpx + env(safe-area-inset-bottom));
  max-height: 80vh;
  overflow-y: auto;
}

.notif-report-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24rpx;
}

.notif-report-title {
  font-size: 32rpx;
  font-weight: 700;
  color: #1a1a1a;
  flex: 1;
}

.notif-report-close {
  font-size: 36rpx;
  color: #999;
  padding: 8rpx 16rpx;
  &:active { opacity: 0.6; }
}

.notif-report-summary {
  background: #e6f4ff;
  border-radius: 12rpx;
  padding: 20rpx 24rpx;
  margin-bottom: 24rpx;
}

.notif-report-summary-text {
  font-size: 26rpx;
  color: #1677ff;
  line-height: 1.6;
}

.notif-report-section {
  margin-bottom: 20rpx;
}

.notif-report-section-title {
  display: flex;
  align-items: center;
  gap: 12rpx;
  margin-bottom: 10rpx;
}

.notif-report-section-dot {
  width: 10rpx;
  height: 10rpx;
  border-radius: 50%;
  background: #1677ff;
  flex-shrink: 0;
}

.notif-report-section-label {
  font-size: 28rpx;
  font-weight: 700;
  color: #1a1a1a;
}

.notif-report-section-content {
  font-size: 26rpx;
  color: #595959;
  line-height: 1.8;
  padding-left: 22rpx;
}

.notif-report-footer {
  margin-top: 32rpx;
  border-top: 1rpx solid #f0f0f0;
  padding-top: 20rpx;
}

.notif-report-gen-at {
  font-size: 22rpx;
  color: #bbb;
}
</style>
