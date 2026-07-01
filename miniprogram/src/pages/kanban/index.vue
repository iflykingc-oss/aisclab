<template>
  <view class="kanban-page">
    <!-- Custom Header to avoid uview-plus addListener error -->
    <view class="kanban-header">
      <text class="kanban-title">看板</text>
      <view class="navbar-right">
        <text
          class="batch-toggle"
          :class="{ 'batch-toggle-active': batchMode }"
          @click="toggleBatchMode"
        >{{ batchMode ? '退出批量' : '批量' }}</text>
      </view>
    </view>
    <custom-tabbar />

    <!-- Drag ghost overlay -->
    <view
      v-if="drag.active"
      class="drag-ghost"
      :style="{ left: drag.ghostX + 'px', top: drag.ghostY + 'px', opacity: 0.82 }"
    >
      <text class="ghost-name">{{ drag.item && drag.item.name }}</text>
    </view>

    <!-- Batch action toolbar -->
    <view v-if="batchMode && selectedIds.size > 0" class="batch-toolbar">
      <text class="batch-count">已选择 {{ selectedIds.size }} 项</text>
      <view class="batch-actions">
        <text class="batch-btn batch-btn-active" @click="showBatchMove">批量移动</text>
        <text class="batch-btn batch-btn-danger" @click="confirmBatchDelete">批量删除</text>
      </view>
    </view>

    <scroll-view
      scroll-y
      class="kanban-body"
      :refresher-enabled="true"
      :refresher-triggered="refreshing"
      refresher-background="#f0f2f5"
      @refresherrefresh="onPullDownRefresh"
    >
      <view v-if="loading" class="kanban-loading">
        <u-loading-icon text="加载中..." />
      </view>
      <view class="kanban-columns">

        <!-- 待上架 -->
        <view
          class="kanban-col"
          @touchmove.stop.prevent="onTouchMove"
          @touchend.stop="onDrop('pending')"
        >
          <view class="col-header" style="background: #FF9800;">
            <text class="col-title">待上架</text>
            <text class="col-count">{{ columns.pending.length }}</text>
          </view>
          <view class="col-cards" :class="{ 'col-drop-active': drag.active && drag.overCol === 'pending' }">
            <view
              v-for="item in columns.pending"
              :key="item._id || item.id"
              class="card-swipe-wrap"
              :class="{ 'card-swipe-open': swipeOpenId === (item._id || item.id) }"
            >
              <!-- Swipe action buttons (revealed on swipe left) -->
              <view class="swipe-actions">
                <view class="swipe-action swipe-detail" @click.stop="viewDetail(item)">
                  <text class="swipe-action-icon">详情</text>
                  <text class="swipe-action-label">查看</text>
                </view>
                <view class="swipe-action swipe-edit" @click.stop="editItem(item)">
                  <text class="swipe-action-icon">编辑</text>
                  <text class="swipe-action-label">修改</text>
                </view>
                <view class="swipe-action swipe-delete" @click.stop="confirmDelete(item)">
                  <text class="swipe-action-icon">删除</text>
                  <text class="swipe-action-label">移除</text>
                </view>
              </view>

              <!-- Card content -->
              <view
                class="kanban-card"
                :class="{
                  'card-dragging': drag.item && (drag.item._id || drag.item.id) === (item._id || item.id),
                  'card-selected': batchMode && selectedIds.has(item._id || item.id),
                  'card-swiped': swipeOpenId === (item._id || item.id)
                }"
                @touchstart.stop="onCardTouchStart($event, item)"
                @touchmove.stop.prevent="onCardTouchMove($event, item)"
                @touchend.stop="onCardTouchEnd($event, item, 'pending')"
                @click.stop="onCardClick(item)"
              >
                <!-- Batch checkbox -->
                <view v-if="batchMode" class="batch-checkbox" @click.stop="toggleSelect(item)">
                  <view class="checkbox-inner" :class="{ 'checkbox-checked': selectedIds.has(item._id || item.id) }">
                    <text v-if="selectedIds.has(item._id || item.id)" class="checkbox-tick">✓</text>
                  </view>
                </view>

                <view class="card-badge-wrap">
                  <view v-if="expiryBadge(item)" class="card-expiry-badge" :class="expiryClass(item)">{{ expiryBadge(item) }}</view>
                </view>
                <view class="card-img-wrap">
                  <image v-if="(item.image_urls?.thumbnail) || item.image_url" :src="(item.image_urls?.thumbnail) || item.image_url" class="card-img" mode="aspectFill" />
                  <view v-else class="card-img-placeholder" />
                </view>
                <view class="card-info">
                  <text class="card-name">{{ item.name }}</text>
                  <text class="card-price">¥{{ item.price }}</text>
                  <view class="card-tags">
                    <text v-for="tag in (item.tags || []).slice(0, 2)" :key="tag" class="card-tag">{{ tag }}</text>
                  </view>
                </view>
                <view v-if="!batchMode" class="card-actions">
                  <view @click.stop="changeStatus(item, 'active')" class="custom-btn btn-success">上架</view>
                  <view @click.stop="changeStatus(item, 'archived')" class="custom-btn btn-info btn-plain">归档</view>
                  <view @click.stop="goGenerateCopy(item)" class="custom-btn btn-warning btn-plain">文案</view>
                </view>
              </view>
            </view>
            <view v-if="columns.pending.length === 0" class="col-empty">
              <text>暂无素材，快去添加吧</text>
            </view>
          </view>
        </view>

        <!-- 在售 -->
        <view
          class="kanban-col"
          @touchmove.stop.prevent="onTouchMove"
          @touchend.stop="onDrop('active')"
        >
          <view class="col-header" style="background: #4CAF50;">
            <text class="col-title">在售</text>
            <text class="col-count">{{ columns.active.length }}</text>
          </view>
          <view class="col-cards" :class="{ 'col-drop-active': drag.active && drag.overCol === 'active' }">
            <view
              v-for="item in columns.active"
              :key="item._id || item.id"
              class="card-swipe-wrap"
              :class="{ 'card-swipe-open': swipeOpenId === (item._id || item.id) }"
            >
              <view class="swipe-actions">
                <view class="swipe-action swipe-detail" @click.stop="viewDetail(item)">
                  <text class="swipe-action-icon">详情</text>
                  <text class="swipe-action-label">查看</text>
                </view>
                <view class="swipe-action swipe-edit" @click.stop="editItem(item)">
                  <text class="swipe-action-icon">编辑</text>
                  <text class="swipe-action-label">修改</text>
                </view>
                <view class="swipe-action swipe-delete" @click.stop="confirmDelete(item)">
                  <text class="swipe-action-icon">删除</text>
                  <text class="swipe-action-label">移除</text>
                </view>
              </view>

              <view
                class="kanban-card"
                :class="{
                  'card-dragging': drag.item && (drag.item._id || drag.item.id) === (item._id || item.id),
                  'card-selected': batchMode && selectedIds.has(item._id || item.id),
                  'card-swiped': swipeOpenId === (item._id || item.id)
                }"
                @touchstart.stop="onCardTouchStart($event, item)"
                @touchmove.stop.prevent="onCardTouchMove($event, item)"
                @touchend.stop="onCardTouchEnd($event, item, 'active')"
                @click.stop="onCardClick(item)"
              >
                <view v-if="batchMode" class="batch-checkbox" @click.stop="toggleSelect(item)">
                  <view class="checkbox-inner" :class="{ 'checkbox-checked': selectedIds.has(item._id || item.id) }">
                    <text v-if="selectedIds.has(item._id || item.id)" class="checkbox-tick">✓</text>
                  </view>
                </view>

                <view class="card-badge-wrap">
                  <view v-if="expiryBadge(item)" class="card-expiry-badge" :class="expiryClass(item)">{{ expiryBadge(item) }}</view>
                </view>
                <view class="card-img-wrap">
                  <image v-if="(item.image_urls?.thumbnail) || item.image_url" :src="(item.image_urls?.thumbnail) || item.image_url" class="card-img" mode="aspectFill" />
                  <view v-else class="card-img-placeholder" />
                </view>
                <view class="card-info">
                  <text class="card-name">{{ item.name }}</text>
                  <text class="card-price">¥{{ item.price }}</text>
                  <view class="card-tags">
                    <text v-for="tag in (item.tags || []).slice(0, 2)" :key="tag" class="card-tag">{{ tag }}</text>
                  </view>
                </view>
                <view v-if="!batchMode" class="card-actions">
                  <view @click.stop="changeStatus(item, 'pending')" class="custom-btn btn-warning btn-plain">待上架</view>
                  <view @click.stop="changeStatus(item, 'archived')" class="custom-btn btn-info btn-plain">归档</view>
                  <view @click.stop="goGenerateCopy(item)" class="custom-btn btn-warning btn-plain">文案</view>
                </view>
              </view>
            </view>
            <view v-if="columns.active.length === 0" class="col-empty">
              <text>暂无素材，快去添加吧</text>
            </view>
          </view>
        </view>

        <!-- 已归档 -->
        <view
          class="kanban-col"
          @touchmove.stop.prevent="onTouchMove"
          @touchend.stop="onDrop('archived')"
        >
          <view class="col-header" style="background: #9E9E9E;">
            <text class="col-title">已归档</text>
            <text class="col-count">{{ columns.archived.length }}</text>
          </view>
          <view class="col-cards" :class="{ 'col-drop-active': drag.active && drag.overCol === 'archived' }">
            <view
              v-for="item in columns.archived"
              :key="item._id || item.id"
              class="card-swipe-wrap"
              :class="{ 'card-swipe-open': swipeOpenId === (item._id || item.id) }"
            >
              <view class="swipe-actions">
                <view class="swipe-action swipe-detail" @click.stop="viewDetail(item)">
                  <text class="swipe-action-icon">详情</text>
                  <text class="swipe-action-label">查看</text>
                </view>
                <view class="swipe-action swipe-edit" @click.stop="editItem(item)">
                  <text class="swipe-action-icon">编辑</text>
                  <text class="swipe-action-label">修改</text>
                </view>
                <view class="swipe-action swipe-delete" @click.stop="confirmDelete(item)">
                  <text class="swipe-action-icon">删除</text>
                  <text class="swipe-action-label">移除</text>
                </view>
              </view>

              <view
                class="kanban-card"
                :class="{
                  'card-dragging': drag.item && (drag.item._id || drag.item.id) === (item._id || item.id),
                  'card-selected': batchMode && selectedIds.has(item._id || item.id),
                  'card-swiped': swipeOpenId === (item._id || item.id)
                }"
                @touchstart.stop="onCardTouchStart($event, item)"
                @touchmove.stop.prevent="onCardTouchMove($event, item)"
                @touchend.stop="onCardTouchEnd($event, item, 'archived')"
                @click.stop="onCardClick(item)"
              >
                <view v-if="batchMode" class="batch-checkbox" @click.stop="toggleSelect(item)">
                  <view class="checkbox-inner" :class="{ 'checkbox-checked': selectedIds.has(item._id || item.id) }">
                    <text v-if="selectedIds.has(item._id || item.id)" class="checkbox-tick">✓</text>
                  </view>
                </view>

                <view class="card-badge-wrap">
                  <view v-if="expiryBadge(item)" class="card-expiry-badge" :class="expiryClass(item)">{{ expiryBadge(item) }}</view>
                </view>
                <view class="card-img-wrap">
                  <image v-if="(item.image_urls?.thumbnail) || item.image_url" :src="(item.image_urls?.thumbnail) || item.image_url" class="card-img" mode="aspectFill" />
                  <view v-else class="card-img-placeholder" />
                </view>
                <view class="card-info">
                  <text class="card-name">{{ item.name }}</text>
                  <text class="card-price">¥{{ item.price }}</text>
                  <view class="card-tags">
                    <text v-for="tag in (item.tags || []).slice(0, 2)" :key="tag" class="card-tag">{{ tag }}</text>
                  </view>
                </view>
                <view v-if="!batchMode" class="card-actions">
                  <view @click.stop="changeStatus(item, 'active')" class="custom-btn btn-success">上架</view>
                  <view @click.stop="changeStatus(item, 'pending')" class="custom-btn btn-warning btn-plain">待上架</view>
                  <view @click.stop="goGenerateCopy(item)" class="custom-btn btn-warning btn-plain">文案</view>
                </view>
              </view>
            </view>
            <view v-if="columns.archived.length === 0" class="col-empty">
              <text>暂无素材，快去添加吧</text>
            </view>
          </view>
        </view>

      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { reactive, ref, onMounted, onUnmounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { getMaterials, updateMaterial, deleteMaterial, batchUpdate } from '@/utils/cloud.js'
import { checkPermission, getCurrentRole } from '@/utils/permissions.js'

const STATUS_MAP = {
  pending:  { label: '待上架', color: '#FF9800' },
  active:   { label: '在售',   color: '#4CAF50' },
  archived: { label: '已归档', color: '#9E9E9E' }
}

const columns   = reactive({ pending: [], active: [], archived: [] })
const refreshing = ref(false)
const loading = ref(false)

// ─────────────────────────────────────────── Batch selection ───────────────────────────────────────────
const batchMode  = ref(false)
const selectedIds = reactive(new Set())

function toggleBatchMode() {
  batchMode.value = !batchMode.value
  if (!batchMode.value) selectedIds.clear()
}

function toggleSelect(item) {
  const id = item._id || item.id
  if (selectedIds.has(id)) selectedIds.delete(id)
  else selectedIds.add(id)
}

function onCardClick(item) {
  if (batchMode.value) toggleSelect(item)
  else closeSwipe()
}

// ─────────────────────────────────────────── Swipe actions ───────────────────────────────────────────
const swipeOpenId  = ref(null)
const swipeStartX  = ref(0)
const swipeStartY  = ref(0)
const swipeMoving  = ref(false)
const SWIPE_THRESHOLD = 40  // px to trigger open

function onCardTouchStart(e, item) {
  if (drag.active) return
  swipeStartX.value  = e.touches[0].clientX
  swipeStartY.value  = e.touches[0].clientY
  swipeMoving.value  = false

  // Also handle long-press drag
  const touch = e.touches[0]
  drag.startX = touch.clientX
  drag.startY = touch.clientY
  drag.ghostX = touch.clientX - 60
  drag.ghostY = touch.clientY - 30
  drag.longPressTimer = setTimeout(() => {
    if (!swipeMoving.value && !batchMode.value) {
      drag.active  = true
      drag.item    = item
      drag.fromCol = item.status || 'active'
      drag.overCol = drag.fromCol
      uni.vibrateShort && uni.vibrateShort({ type: 'light' })
    }
  }, 300)
}

function onCardTouchMove(e, item) {
  const dx = e.touches[0].clientX - swipeStartX.value
  const dy = e.touches[0].clientY - swipeStartY.value

  if (!swipeMoving.value && (Math.abs(dx) > 5 || Math.abs(dy) > 5)) {
    swipeMoving.value = true
    clearTimeout(drag.longPressTimer)
  }

  if (drag.active) {
    const touch = e.touches[0]
    drag.ghostX = touch.clientX - 60
    drag.ghostY = touch.clientY - 30
    const screenW = uni.getSystemInfoSync().windowWidth
    const colW    = screenW / 3
    const idx     = Math.min(2, Math.max(0, Math.floor(touch.clientX / colW)))
    drag.overCol  = COL_ORDER[idx]
  }
}

function onCardTouchEnd(e, item, colKey) {
  clearTimeout(drag.longPressTimer)

  if (drag.active) {
    onDrop(colKey)
    return
  }

  // Swipe logic
  const dx = (e.changedTouches[0] || e.touches[0] || { clientX: swipeStartX.value }).clientX - swipeStartX.value
  const dy = Math.abs((e.changedTouches[0] || e.touches[0] || { clientY: swipeStartY.value }).clientY - swipeStartY.value)
  const id = item._id || item.id

  if (Math.abs(dx) > dy && Math.abs(dx) > SWIPE_THRESHOLD) {
    if (dx < 0) {
      // Swipe left → open actions
      swipeOpenId.value = id
    } else {
      // Swipe right → close
      if (swipeOpenId.value === id) swipeOpenId.value = null
    }
  }
}

function closeSwipe() {
  swipeOpenId.value = null
}

function viewDetail(item) {
  closeSwipe()
  const id = item._id || item.id
  uni.navigateTo({ url: '/pages/library/index?highlight=' + id })
}

function editItem(item) {
  closeSwipe()
  const id = item._id || item.id
  uni.navigateTo({ url: '/pages/publish-resource/index?id=' + id })
}

async function confirmDelete(item) {
  closeSwipe()
  const role = getCurrentRole()
  if (!checkPermission(role, 'delete_material')) {
    uni.showToast({ title: '无权限删除素材', icon: 'none' })
    return
  }
  uni.showModal({
    title: '确认删除',
    content: '确定要删除素材 ' + item.name + ' 吗？',
    confirmText: '删除',
    confirmColor: '#e53935',
    success: async (res) => {
      if (!res.confirm) return
      const id = item._id || item.id
      try {
        await deleteMaterial(id)
        groupMaterials([...columns.pending, ...columns.active, ...columns.archived].filter(
          m => (m._id || m.id) !== id
        ))
        uni.showToast({ title: '已删除', icon: 'success' })
      } catch (e) {
        uni.showToast({ title: '操作失败', icon: 'none' })
      }
    }
  })
}

// ─────────────────────────────────────────── Batch operations ───────────────────────────────────────────
function showBatchMove() {
  const ids = [...selectedIds]
  uni.showActionSheet({
    itemList: ['移至待上架', '移至在售', '移至已归档'],
    success: async (res) => {
      const statusMap = ['pending', 'active', 'archived']
      const newStatus = statusMap[res.tapIndex]
      try {
        await batchUpdate(ids, { status: newStatus })
        await loadMaterials()
        selectedIds.clear()
        batchMode.value = false
        uni.showToast({ title: '已移动至' + STATUS_MAP[newStatus].label, icon: 'success' })
      } catch (e) {
        uni.showToast({ title: '操作失败', icon: 'none' })
      }
    }
  })
}

function confirmBatchDelete() {
  const role = getCurrentRole()
  if (!checkPermission(role, 'delete_material')) {
    uni.showToast({ title: '无权限删除素材', icon: 'none' })
    return
  }
  const count = selectedIds.size
  uni.showModal({
    title: '批量删除',
    content: '确定要批量删除 ' + count + ' 个素材吗？',
    confirmText: '删除',
    confirmColor: '#e53935',
    success: async (res) => {
      if (!res.confirm) return
      const ids = [...selectedIds]
      try {
        for (const id of ids) {
          await deleteMaterial(id)
        }
        await loadMaterials()
        selectedIds.clear()
        batchMode.value = false
        uni.showToast({ title: '已删除 ' + count + ' 个素材', icon: 'success' })
      } catch (e) {
        uni.showToast({ title: '操作失败', icon: 'none' })
      }
    }
  })
}

// ─────────────────────────────────────────── Drag state ───────────────────────────────────────────
const drag = reactive({
  active:  false,
  item:    null,
  fromCol: null,
  overCol: null,
  ghostX:  0,
  ghostY:  0,
  startX:  0,
  startY:  0,
  longPressTimer: null,
})

const COL_ORDER = ['pending', 'active', 'archived']

function groupMaterials(list) {
  columns.pending  = []
  columns.active   = []
  columns.archived = []
  for (const item of list) {
    const s = item.status || 'active'
    if (columns[s]) columns[s].push(item)
    else columns.active.push(item)
  }
}

async function loadMaterials() {
  loading.value = true
  try {
    const list = await getMaterials()
    groupMaterials(list)
  } catch (e) {
    console.error('[Kanban] loadMaterials error:', e)
    uni.showToast({ title: '加载失败，请重试', icon: 'none' })
  } finally {
    loading.value = false
    refreshing.value = false
  }
}

// ─────────────────────────────────────────── Expiry badge helpers ───────────────────────────────────────────
const DAY_MS = 86400000

/** Resolve expiry timestamp from item.expiry_date or custom_fields */
function getExpiryTs(item) {
  if (item.expiry_date) {
    const ts = typeof item.expiry_date === 'number'
      ? item.expiry_date
      : new Date(item.expiry_date).getTime()
    if (!isNaN(ts)) return ts
  }
  const EXPIRY_KEYS = ['expiry_date', 'expiry date', 'expiration_date', 'expiration', 'expiry']
  for (const cf of (item.custom_fields || [])) {
    if (EXPIRY_KEYS.includes((cf.key || '').toLowerCase().trim())) {
      const ts = new Date(cf.value).getTime()
      if (!isNaN(ts)) return ts
    }
  }
  return null
}

function daysUntilExpiry(item) {
  const ts = getExpiryTs(item)
  if (ts === null) return null
  return Math.ceil((ts - Date.now()) / DAY_MS)
}

function expiryBadge(item) {
  const days = daysUntilExpiry(item)
  if (days === null) return ''
  if (days < 0)   return '已过期'
  if (days === 0) return '今天到期'
  if (days <= 7)  return '临期 ' + days + ' 天'
  return ''
}

function expiryClass(item) {
  const days = daysUntilExpiry(item)
  if (days === null) return ''
  if (days < 0)  return 'badge-expired'
  if (days <= 7) return 'badge-near'
  return ''
}

// ─────────────────────────────────────────── Status change (button click) ───────────────────────────────────────────
async function changeStatus(item, newStatus) {
  const role = getCurrentRole()
  if (!checkPermission(role, 'batch_edit')) {
    uni.showToast({ title: '无权限修改状态', icon: 'none' })
    return
  }
  const id = item._id || item.id
  item.status = newStatus
  await updateMaterial(id, { status: newStatus })
  groupMaterials([...columns.pending, ...columns.active, ...columns.archived])
  uni.showToast({ title: '已移动至' + STATUS_MAP[newStatus].label, icon: 'none' })
}

function goGenerateCopy(item) {
  const id = item._id || item.id
  uni.navigateTo({ url: '/pages/copywriting/index?id=' + id })
}

// ─────────────────────────────────────────── Touch drag (column-level, for when drag.active) ───────────────────────────────────────────
function onTouchMove(e) {
  if (!drag.active) return
  e.preventDefault && e.preventDefault()
  const touch = e.touches[0]
  drag.ghostX = touch.clientX - 60
  drag.ghostY = touch.clientY - 30
  const screenW = uni.getSystemInfoSync().windowWidth
  const colW = screenW / 3
  const idx = Math.min(2, Math.max(0, Math.floor(touch.clientX / colW)))
  drag.overCol = COL_ORDER[idx]
}

async function onDrop(colKey) {
  clearTimeout(drag.longPressTimer)
  if (!drag.active || !drag.item) {
    drag.active = false
    drag.item   = null
    return
  }

  const targetCol = drag.overCol || colKey
  const fromCol   = drag.fromCol

  if (targetCol !== fromCol) {
    await changeStatus(drag.item, targetCol)
  }

  drag.active  = false
  drag.item    = null
  drag.fromCol = null
  drag.overCol = null
}

// ─────────────────────────────────────────── Pull-down refresh ───────────────────────────────────────────
async function onPullDownRefresh() {
  refreshing.value = true
  try {
    await loadMaterials()
  } finally {
    refreshing.value = false
  }
}

// ─────────────────────────────────────────── Lifecycle ───────────────────────────────────────────
onMounted(() => {
  loadMaterials()
  uni.$on('material_updated', loadMaterials)
})

onShow(() => {
  loadMaterials()
})

onUnmounted(() => {
  clearTimeout(drag.longPressTimer)
  uni.$off('material_updated', loadMaterials)
})
</script>

<style scoped>

/* Custom Header */
.kanban-header {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  height: 88rpx;
  padding: 0 32rpx;
  background: #fff;
  border-bottom: 1rpx solid #eee;
  box-shadow: 0 2rpx 8rpx rgba(0,0,0,0.05);
}
.kanban-title {
  font-size: 34rpx;
  font-weight: 700;
  color: #1a1a1a;
}

/* Custom Buttons */
.custom-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 8rpx 16rpx;
  border-radius: 100rpx; /* Pill shape */
  font-size: 20rpx;
  color: #fff;
  font-weight: 600;
  box-shadow: 0 2rpx 4rpx rgba(0,0,0,0.1);
}
.btn-success { background: #10b981; }
.btn-info { background: #3b82f6; }
.btn-warning { background: #f59e0b; }
.btn-plain {
  background: transparent;
  border: 1rpx solid currentColor;
}
.btn-success.btn-plain { color: #10b981; border-color: #10b981; }
.btn-info.btn-plain { color: #3b82f6; border-color: #3b82f6; }
.btn-warning.btn-plain { color: #f59e0b; border-color: #f59e0b; }


.kanban-page {
  height: 100vh; /* Use fixed height for scroll-view to work correctly */
  overflow: hidden;
  background: #f0f2f5;
  display: flex;
  flex-direction: column;
}

/* Navbar */
.navbar-right {
  padding-right: 12px;
}
.batch-toggle {
  font-size: 13px;
  color: #1677ff;
  padding: 4px 10px;
  border-radius: 12px;
  border: 1px solid #1677ff;
}
.batch-toggle-active {
  background: #1677ff;
  color: #fff;
}

/* Drag ghost */
.drag-ghost {
  position: fixed;
  z-index: 999;
  pointer-events: none;
  background: #fff;
  border-radius: 8px;
  padding: 8px 14px;
  box-shadow: 0 8px 24px rgba(0,0,0,0.22);
  border: 2px solid #1677ff;
  transform: rotate(-3deg);
  max-width: 120px;
}
.ghost-name {
  font-size: 12px;
  color: #1677ff;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Batch toolbar */
.batch-toolbar {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  background: #fff;
  padding: 10px 14px;
  border-bottom: 1px solid #f0f2f5;
  box-shadow: 0 2px 6px rgba(0,0,0,0.05);
}
.batch-count {
  font-size: 13px;
  color: #666;
}
.batch-actions {
  display: flex;
  flex-direction: row;
  gap: 10px;
}
.batch-btn {
  font-size: 13px;
  padding: 4px 12px;
  border-radius: 12px;
}
.batch-btn-active {
  color: #1677ff;
  background: #e6f0ff;
}
.batch-btn-danger {
  color: #e53935;
  background: #ffeaea;
}

.kanban-body {
  flex: 1;
  height: calc(100vh - 88rpx - 50px); /* Fallback for flex issue */
  overflow: hidden;
  padding: 12px;
  padding-bottom: 120rpx; /* Extra space so cards don't hide behind fixed tabbar */
}

.kanban-columns {
  display: flex;
  flex-direction: row;
  gap: 10px;
  align-items: flex-start;
}

.kanban-col {
  flex: 1;
  min-width: 0;
  background: #fff;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 1px 4px rgba(0,0,0,0.08);
}

.col-header {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: 8px 10px;
}

.col-title {
  font-size: 12px;
  font-weight: 700;
  color: #fff;
}

.col-count {
  font-size: 12px;
  color: #fff;
  background: rgba(255,255,255,0.3);
  border-radius: 10px;
  padding: 0 6px;
}

.col-cards {
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 60px;
  transition: background 0.2s;
}

.col-drop-active {
  background: #e6f4ff;
  border: 2px dashed #1677ff;
  border-radius: 6px;
}

/* Swipe container */
.card-swipe-wrap {
  position: relative;
  overflow: hidden;
  border-radius: 6px;
}

.swipe-actions {
  position: absolute;
  right: 0;
  top: 0;
  height: 100%;
  display: flex;
  flex-direction: row;
  align-items: stretch;
  z-index: 1;
}

.swipe-action {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 52px;
  gap: 2px;
}
.swipe-detail  { background: #1677ff; }
.swipe-edit    { background: #FF9800; }
.swipe-delete  { background: #e53935; }

.swipe-action-icon {
  font-size: 16px;
}
.swipe-action-label {
  font-size: 10px;
  color: #fff;
}

.kanban-card {
  position: relative;
  background: #fff;
  border-radius: 12rpx;
  border: 1rpx solid #e5e7eb;
  padding: 16rpx;
  margin-bottom: 16rpx;
  display: flex;
  flex-direction: column;
  gap: 8rpx;
  box-shadow: 0 2rpx 8rpx rgba(0,0,0,0.04);
  transition: transform 0.1s ease, box-shadow 0.1s ease;
  z-index: 2;
}

.card-swiped {
  transform: translateX(-156px);
}

.card-dragging {
  opacity: 0.35;
  box-shadow: 0 4px 16px rgba(22,119,255,0.18);
}

.card-selected {
  border-color: #1677ff;
  background: #f0f7ff;
}

/* Batch checkbox */
.batch-checkbox {
  position: absolute;
  top: 6px;
  left: 6px;
  z-index: 3;
}
.checkbox-inner {
  width: 18px;
  height: 18px;
  border-radius: 9px;
  border: 2px solid #ccc;
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
}
.checkbox-checked {
  border-color: #1677ff;
  background: #1677ff;
}
.checkbox-tick {
  font-size: 11px;
  color: #fff;
  font-weight: 700;
  line-height: 1;
}

/* Expiry badge */
.card-badge-wrap {
  position: absolute;
  top: 6px;
  right: 6px;
  z-index: 2;
}
.card-expiry-badge {
  font-size: 10px;
  font-weight: 700;
  padding: 1px 5px;
  border-radius: 4px;
  color: #fff;
}
.badge-near {
  background: #FF9800;
}
.badge-expired {
  background: #e53935;
}

.card-img-wrap {
  width: 100%;
  height: 60px;
  border-radius: 4px;
  overflow: hidden;
}

.card-img {
  width: 100%;
  height: 100%;
}

.card-img-placeholder {
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #e0e7ff, #f0f4ff);
}

.card-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.card-name {
  font-size: 12px;
  font-weight: 600;
  color: #333;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-price {
  font-size: 12px;
  color: #e53935;
  font-weight: 700;
}

.card-tags {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 3px;
}

.card-tag {
  font-size: 10px;
  color: #1677ff;
  background: #e6f0ff;
  border-radius: 3px;
  padding: 1px 4px;
}

.card-actions {
  display: flex;
  flex-direction: row;
  gap: 4px;
  flex-wrap: wrap;
}

.col-empty {
  padding: 16px 0;
  text-align: center;
  color: #bbb;
  font-size: 12px;
  min-height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.kanban-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 60px 0;
}
</style>
