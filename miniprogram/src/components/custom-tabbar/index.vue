<template>
  <view class="custom-tabbar-wrap">
    <!-- Offline indicator bar -->
    <view v-if="!isOnline" class="offline-bar">
      <text class="offline-text">📴 离线模式，数据已本地保存</text>
    </view>

    <u-tabbar
      :value="current"
      :fixed="true"
      :safe-area-inset-bottom="true"
      active-color="#1677ff"
      inactive-color="#999999"
      bg-color="#ffffff"
      :border="true"
      @change="onChange"
    >
      <u-tabbar-item text="首页"   icon="home"  />
      <u-tabbar-item text="看板"   icon="grid"  :badge="badges[1] > 0 ? String(badges[1] > 99 ? '99+' : badges[1]) : ''" />
      <u-tabbar-item text="素材库" icon="list"  />
      <u-tabbar-item text="海报"   icon="photo" />
    </u-tabbar>
  </view>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, onUnmounted } from 'vue'

/** Map from pagePath ??tabBar index */
const PAGE_MAP = {
  'pages/index/index':   0,
  'pages/kanban/index':  1,
  'pages/library/index': 2,
  'pages/poster/index':  3,
}

/** Map from index ??pagePath */
const INDEX_MAP = [
  '/pages/index/index',
  '/pages/kanban/index',
  '/pages/library/index',
  '/pages/poster/index',
]

const current  = ref(0)
const isOnline = ref(true)
const badges   = reactive({ 0: 0, 1: 0, 2: 0, 3: 0 })

/** Derive the active tab from the current page route */
onMounted(() => {
  const pages = getCurrentPages()
  if (pages.length > 0) {
    const route = pages[pages.length - 1]?.route || ''
    current.value = PAGE_MAP[route] ?? 0
  }

  // Load initial badge counts from App globalData
  try {
    const app = getApp()
    if (app && app.globalData) {
      isOnline.value = app.globalData.isOnline !== false
      const tb = app.globalData.tabBadges || {}
      Object.assign(badges, tb)
    }
  } catch (_) {}

  // Load pending count from cache
  _updatePendingBadge()

  // Subscribe to events
  uni.$on('network_status_change', _onNetworkChange)
  uni.$on('tab_badges_update', _onBadgesUpdate)
  uni.$on('material_updated', _updatePendingBadge)
})

onUnmounted(() => {
  uni.$off('network_status_change', _onNetworkChange)
  uni.$off('tab_badges_update', _onBadgesUpdate)
  uni.$off('material_updated', _updatePendingBadge)
})

function _onNetworkChange(payload) {
  isOnline.value = payload?.isOnline !== false
}

function _onBadgesUpdate(payload) {
  if (payload && typeof payload === 'object') {
    Object.assign(badges, payload)
  }
}

function _updatePendingBadge() {
  try {
    const cache = uni.getStorageSync('materials_cache') || []
    const count = Array.isArray(cache) ? cache.filter(m => m.status === 'pending').length : 0
    badges[1] = count
  } catch (_) {}
}

function onChange(index) {
  if (index === current.value) return
  current.value = index
  uni.switchTab({ url: INDEX_MAP[index] })
}
</script>

<style scoped>
.custom-tabbar-wrap {
  /* u-tabbar handles its own fixed positioning */
}

.offline-bar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 9999;
  background: #ff9800;
  padding: 6rpx 0;
  text-align: center;
}
.offline-text {
  font-size: 22rpx;
  color: #fff;
  font-weight: 600;
}
</style>
