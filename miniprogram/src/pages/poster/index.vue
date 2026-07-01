<template>
  <view class="poster-page">
    <!-- 导航栏 -->
    <u-navbar title="海报生成" :auto-back="true" bg-color="#ffffff" title-color="#1a1a1a" />

    <!-- 空状态 -->
    <view v-if="!selection || selection.length === 0" class="poster-empty">
      <u-empty text="请先在素材库选择商品" icon="list" />
      <u-button type="primary" size="small" style="margin-top: 32rpx;" @click="goBack">
        返回素材库
      </u-button>
    </view>

    <!-- 主内容区 -->
    <view v-else class="poster-content">

      <!-- 行业筛选标签 -->
      <view class="industry-filter-bar">
        <view
          class="industry-filter-tab"
          :class="{ 'industry-filter-tab--active': industryFilter === 'all' }"
          @click="onIndustryFilter('all')"
        >
          <text class="industry-filter-tab__text">全部</text>
        </view>
        <view
          v-if="userIndustry"
          class="industry-filter-tab"
          :class="{ 'industry-filter-tab--active': industryFilter === userIndustry }"
          @click="onIndustryFilter(userIndustry)"
        >
          <text class="industry-filter-tab__text">{{ INDUSTRY_FILTER_MAP[userIndustry] || userIndustry }}</text>
        </view>
      </view>

      <!-- ═══════════════════════════════════════════════════════════════════════════════
           模板选择器 — 顶部药丸标签
      ═══════════════════════════════════════════════════════════════════════════════ -->
      <view class="tpl-selector">
        <view
          v-for="tpl in filteredTemplates"
          :key="tpl.id"
          class="tpl-pill"
          :class="{ 'tpl-pill--active': currentTpl.id === tpl.id }"
          @click="onSwitchTemplate(tpl)"
        >
          <view class="tpl-pill__dot" :style="{ background: tpl.dotColor }" />
          <text class="tpl-pill__name">{{ tpl.name }}</text>
        </view>
      </view>

      <!-- ════════════════════════
           CANVAS AREA — poster renders here
      ═══════════════════════╗ -->
      <scroll-view scroll-y class="poster-scroll">
        <view class="poster-canvas-wrap">
          <!-- Rendering overlay -->
          <view v-if="rendering" class="poster-loading-overlay">
            <u-loading-icon text="渲染中..." />
          </view>

          <!--
            Canvas node — type="2d" is required for wx Canvas 2D API.
            CSS width/height set to logical poster size (300脳400 px, ~600脳800 rpx).
            DPR scaling is handled inside poster-canvas-engine.js.
          -->
          <canvas
            id="poster-canvas"
            type="2d"
            class="poster-canvas"
          />
        </view>
      </scroll-view>

      <!-- ════════════════════════
           ITEM CHIPS — selected products summary
      ═══════════════════════╗ -->
      <view class="poster-items-bar">
        <scroll-view scroll-x class="poster-items-scroll">
          <view class="poster-items-list">
            <view
              v-for="(item, idx) in selection"
              :key="item._id || item.id || idx"
              class="poster-item-chip"
              :class="{ 'poster-item-chip--primary': idx === 0 }"
            >
              <text class="poster-item-chip__name">{{ item.name }}</text>
              <text class="poster-item-chip__price">¥{{ item.price }}</text>
            </view>
          </view>
        </scroll-view>
      </view>

      <!-- ════════════════════════
           BOTTOM ACTION BAR
      ═══════════════════════╗ -->
      <view class="poster-bottom-bar">
        <u-button
          class="poster-btn poster-btn--save"
          type="primary"
          :loading="saving"
          :disabled="rendering"
          @click="onSavePoster"
        >
          <text>保存到相册</text>
        </u-button>
        <u-button
          class="poster-btn poster-btn--share"
          type="success"
          plain
          :disabled="rendering"
          @click="onSharePoster"
        >
          <text>分享给好友</text>
        </u-button>
      </view>
    </view>

    <!-- Custom TabBar -->
    <custom-tabbar />
  </view>
</template>

<script setup lang="ts">
/**
 * poster/index.vue
 * ────────────────────────────────────────────────────────────────────────────鈹€
 * Canvas 2D poster generator — powered by poster-canvas-engine.js
 *
 * Flow:
 *  onMounted -> loadSelection() -> initCanvas()
 *    1. queryPosterCanvas()     get real wx Canvas 2D node
 *    2. renderPoster()          draw JSON-driven template onto canvas
 *    3. onSwitchTemplate()      re-render on template change
 *    4. onSavePoster()          export -> save to album (with permission check)
 *    5. onSharePoster()         copy temp file path -> guide user
 */
import { ref, computed, getCurrentInstance, onMounted, nextTick } from 'vue'
import { onShareAppMessage, onShareTimeline } from '@dcloudio/uni-app'
import {
  queryPosterCanvas,
  renderPoster,
  exportCanvasToFile,
  saveToAlbum,
} from '@/utils/poster-canvas-engine.js'
import { getUserIndustry } from '@/utils/industry-templates.js'

// ──鈹€ Template definitions ────────────────────────────────────────────────────

const templates = [
  { id: 'simple', name: '简约风', dotColor: '#1677ff' },
  { id: 'promo',  name: '促销风', dotColor: '#e4393c' },
  { id: 'detail', name: '详情风', dotColor: '#722ed1' },
]

// ──鈹€ Industry filter ──────────────────────────────────────────────────────────

const INDUSTRY_FILTER_MAP = {
  bakery:   '烘焙',
  food:     '食材',
  hardware: '五金',
}

const userIndustry   = ref('')
const industryFilter = ref('all') // 'all' or industry id

const filteredTemplates = computed(() => {
  if (industryFilter.value === 'all') return templates
  return templates.filter(t => !t.industry || t.industry === industryFilter.value)
})

function onIndustryFilter(val) {
  industryFilter.value = val
  // If current template is hidden by filter, switch to first visible one
  const visible = val === 'all' ? templates : templates.filter(t => !t.industry || t.industry === val)
  if (visible.length && !visible.find(t => t.id === currentTpl.value.id)) {
    onSwitchTemplate(visible[0])
  }
}


// ──鈹€ State ──────────────────────────────────────────────────────────────────鈹€

const currentTpl  = ref(templates[0])
const selection   = ref([])          // array of material items from storage
const rendering   = ref(false)       // canvas render in-progress flag
const saving      = ref(false)       // save-to-album in-progress flag

/** Cached canvas query result (canvas node + ctx + dimensions) */
let canvasInfo    = null

const instance    = getCurrentInstance()

/** Shop info read from settings storage */
const shopInfo    = ref({ shopName: '', contactInfo: '' })

// ──鈹€ Computed ────────────────────────────────────────────────────────────────鈹€

const primaryItem = computed(() => selection.value[0] || {})

// ──鈹€ Data loading ────────────────────────────────────────────────────────────鈹€

function loadSelection() {
  const raw = uni.getStorageSync('poster_selection')
  if (Array.isArray(raw) && raw.length > 0 && raw[0]?.name) {
    selection.value = raw
  } else if (raw && raw.name) {
    selection.value = [raw]
  } else {
    selection.value = []
  }
  // Load shop info from settings
  shopInfo.value = {
    shopName:    uni.getStorageSync('shop_name')    || '',
    contactInfo: uni.getStorageSync('contact_info') || '',
  }
}

// ──鈹€ Canvas initialisation ────────────────────────────────────────────────────

/**
 * Query canvas node then trigger first render.
 * Must be called after the canvas element is guaranteed to be in DOM.
 */
async function initCanvas() {
  if (!selection.value.length) return
  rendering.value = true
  try {
    // nextTick ensures canvas DOM node is mounted before we query it
    await nextTick()
    canvasInfo = await queryPosterCanvas('poster-canvas', instance)
    await drawCurrentTemplate()
  } catch (err) {
    console.error('[Poster] Canvas init failed:', err)
    uni.showToast({ title: '画板初始化失败', icon: 'none' })
  } finally {
    rendering.value = false
  }
}

// ──鈹€ Render ──────────────────────────────────────────────────────────────────鈹€

async function drawCurrentTemplate() {
  if (!canvasInfo) return
  rendering.value = true
  try {
    const { ctx, width, height } = canvasInfo
    renderPoster(ctx, width, height, currentTpl.value.id, selection.value, shopInfo.value)
  } catch (err) {
    console.error('[Poster] renderPoster error:', err)
    uni.showToast({ title: '渲染失败，请重试', icon: 'none' })
  } finally {
    rendering.value = false
  }
}

// ──鈹€ Template switch ──────────────────────────────────────────────────────────

async function onSwitchTemplate(tpl) {
  if (tpl.id === currentTpl.value.id) return
  currentTpl.value = tpl
  await drawCurrentTemplate()
}

// ──鈹€ Save to album ────────────────────────────────────────────────────────────

async function onSavePoster() {
  if (!canvasInfo || saving.value) return
  saving.value = true
  uni.showLoading({ title: '生成海报中...', mask: true })
  try {
    // Re-render at full quality before export
    await drawCurrentTemplate()

    const filePath = await exportCanvasToFile('poster-canvas', canvasInfo.canvas, instance)
    await saveToAlbum(filePath)
    uni.hideLoading()
    uni.showToast({ title: '已保存到相册 ✓', icon: 'success', duration: 2000 })
  } catch (err) {
    uni.hideLoading()
    console.error('[Poster] save error:', err)
    const msg = String(err?.message || err)

    if (msg.includes('auth') || msg.includes('denied') || msg.includes('authorize')) {
      // Permission denied — guide user to settings
      uni.showModal({
        title: '需要相册权限',
        content: '请前往手机设置，允许小程序访问相册',
        confirmText: '去设置',
        cancelText: '取消',
        success: (res) => {
          if (res.confirm) {
            uni.openSetting({
              success: (settingRes) => {
                if (settingRes.authSetting?.['scope.writePhotosAlbum']) {
                  uni.showToast({ title: '权限已开启，请重新保存', icon: 'none' })
                }
              },
            })
          }
        },
      })
    } else {
      uni.showToast({ title: '保存失败', icon: 'none', duration: 2500 })
    }
  } finally {
    saving.value = false
  }
}

// ──鈹€ Share ────────────────────────────────────────────────────────────────────

async function onSharePoster() {
  if (!canvasInfo) return
  try {
    uni.showLoading({ title: '准备分享中...', mask: true })
    await drawCurrentTemplate()
    const filePath = await exportCanvasToFile('poster-canvas', canvasInfo.canvas, instance)
    uni.hideLoading()

    // WeChat Mini Program: use wx.shareFileMessage or guide user
    // uni-app cross-platform: attempt share then fall back
    try {
      await uni.shareWithSystem({
        type:    'image',
        imageUrl: filePath,
      })
    } catch (_) {
      // shareWithSystem not available — guide user to long-press share
      uni.showModal({
        title: '分享提示',
        content: '海报已生成。请先保存到相册，再从相册长按发送给好友。',
        showCancel: false,
        confirmText: '好的',
      })
    }
  } catch (err) {
    uni.hideLoading()
    console.error('[Poster] share error:', err)
    uni.showToast({ title: '分享失败', icon: 'none' })
  }
}

// ──鈹€ Navigation ──────────────────────────────────────────────────────────────鈹€

function goBack() {
  uni.navigateBack({ delta: 1 })
}

// ──鈹€ Lifecycle ────────────────────────────────────────────────────────────────

onMounted(async () => {
  // Load user industry and pre-select filter
  const industry = getUserIndustry()
  if (industry) {
    userIndustry.value = industry
    industryFilter.value = industry
  }
  loadSelection()
  await initCanvas()
})


onShareAppMessage(() => {
  return {
    title: 'AI 素材管家 - 智能海报生成',
    path: '/pages/poster/index'
  }
})


onShareTimeline(() => {
  return {
    title: 'AI 素材管家 - 智能海报生成',
    query: 'from=poster'
  };
});
</script>

<style lang="scss">
// ═════════════════════════════════
//  poster/index — "UI UX Pro Max" Commercial Shell
// ═════════════════════════════════

// ── Page shell ────────────────────────────────────────────────────
.poster-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #f5f7fa;
  overflow: hidden;
}

// ── Industry filter bar ──────────────────────────────────────────
.industry-filter-bar {
  flex-shrink: 0;
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 12rpx;
  padding: 16rpx 24rpx 8rpx;
  background: #ffffff;
}

.industry-filter-tab {
  padding: 8rpx 24rpx;
  border-radius: 999rpx;
  background: #f0f2f5;
  border: 2rpx solid transparent;
  transition: all 0.15s;

  &--active {
    background: #e6f4ff;
    border-color: #1677ff;
  }

  &:active {
    opacity: 0.7;
  }
}

.industry-filter-tab__text {
  font-size: 24rpx;
  font-weight: 500;
  color: #595959;

  .industry-filter-tab--active & {
    color: #1677ff;
    font-weight: 700;
  }
}

.poster-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

// ── Empty state ──────────────────────────────────────────────────鈹€
.poster-empty {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40rpx;
}

// ── Template selector (pill tabs) ────────────────────────────────
.tpl-selector {
  flex-shrink: 0;
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  gap: 16rpx;
  padding: 20rpx 24rpx 16rpx;
  background: #ffffff;
  border-bottom: 1rpx solid #f0f0f0;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.04);
}

.tpl-pill {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 8rpx;
  padding: 10rpx 28rpx;
  border-radius: 999rpx;
  background: #f0f2f5;
  border: 2rpx solid transparent;
  transition: all 0.15s;

  &--active {
    background: #e8f4fd;
    border-color: #1677ff;
  }

  &:active {
    opacity: 0.7;
  }
}

.tpl-pill__dot {
  width: 14rpx;
  height: 14rpx;
  border-radius: 50%;
}

.tpl-pill__name {
  font-size: 26rpx;
  font-weight: 500;
  color: #595959;

  .tpl-pill--active & {
    color: #1677ff;
    font-weight: 700;
  }
}

// ── Canvas scroll container ──────────────────────────────────────鈹€
.poster-scroll {
  flex: 1;
  overflow: hidden;
}

.poster-canvas-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32rpx 24rpx 16rpx;
  position: relative;
}

// Canvas element — 300×400 logical px ≈ 600×800 rpx (3:4 ratio)
.poster-canvas {
  width: 300px;
  height: 400px;
  border-radius: 20rpx;
  box-shadow: 0 8rpx 32rpx rgba(0, 0, 0, 0.18);
  background: #fff;
  display: block;
}

// Rendering overlay
.poster-loading-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.82);
  border-radius: 20rpx;
  z-index: 10;
}

// ── Selected items chips bar ──────────────────────────────────────
.poster-items-bar {
  flex-shrink: 0;
  background: #ffffff;
  border-top: 1rpx solid #f0f0f0;
  padding: 12rpx 0;
}

.poster-items-scroll {
  white-space: nowrap;
}

.poster-items-list {
  display: flex;
  flex-direction: row;
  padding: 0 20rpx;
  gap: 12rpx;
}

.poster-item-chip {
  display: inline-flex;
  flex-direction: column;
  padding: 10rpx 20rpx;
  border-radius: 12rpx;
  background: #f5f7fa;
  border: 1rpx solid #e8edf5;
  min-width: 120rpx;
  max-width: 220rpx;

  &--primary {
    background: #e6f4ff;
    border-color: #91caff;
  }
}

.poster-item-chip__name {
  font-size: 22rpx;
  font-weight: 600;
  color: #1a1a1a;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 200rpx;
}

.poster-item-chip__price {
  font-size: 20rpx;
  color: #e4393c;
  font-weight: 700;
  margin-top: 4rpx;
}

// ── Bottom action bar ────────────────────────────────────────────鈹€
.poster-bottom-bar {
  flex-shrink: 0;
  display: flex;
  flex-direction: row;
  gap: 20rpx;
  padding: 20rpx 32rpx;
  padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
  background: #ffffff;
  border-top: 1rpx solid #e8edf5;
  box-shadow: 0 -4rpx 16rpx rgba(0, 0, 0, 0.06);
}

.poster-btn {
  flex: 1;

  &--save {
    // default primary blue from uview-plus
  }
  &--share {
    // success green outlined
  }
}
</style>
