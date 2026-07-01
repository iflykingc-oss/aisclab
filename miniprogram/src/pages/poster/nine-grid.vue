<template>
  <view class="ng-page">
    <!-- ─── Navbar ───────────────────────────────────────────── -->
    <u-navbar title="\u4e5d\u5bab\u683c\u6d77\u62a5" :auto-back="true" bg-color="#ffffff" title-color="#1a1a1a" />

    <!-- ─── Template selector ──────────────────────────────────── -->
    <view class="ng-tpl-bar">
      <view
        v-for="tpl in TEMPLATES"
        :key="tpl.id"
        class="ng-tpl-pill"
        :class="{ 'ng-tpl-pill--active': currentTpl === tpl.id }"
        @click="switchTemplate(tpl.id)"
      >
        <view class="ng-tpl-dot" :style="{ background: tpl.color }" />
        <text class="ng-tpl-label">{{ tpl.name }}</text>
      </view>
    </view>

    <!-- ─── Canvas area ─────────────────────────────────────────── -->
    <scroll-view scroll-y class="ng-scroll">
      <view class="ng-canvas-wrap">
        <view v-if="rendering" class="ng-overlay">
          <u-loading-icon text="\u751f\u6210\u4e2d..." />
        </view>
        <canvas
          id="ng-canvas"
          type="2d"
          class="ng-canvas"
        />
      </view>

      <!-- ─── Image edit controls (shown when a cell is selected) ─── -->
      <view v-if="editTarget !== null" class="ng-edit-panel">
        <view class="ng-edit-title">
          <text>编辑格 {{ editTarget + 1 }} ▸</text>
        </view>
        <view class="ng-edit-row">
          <text class="ng-edit-lbl">缩放</text>
          <slider
            class="ng-slider"
            :min="50"
            :max="200"
            :value="cellStates[editTarget].scale * 100"
            @change="onScaleChange"
          />
          <text class="ng-edit-val">{{ Math.round(cellStates[editTarget].scale * 100) }}%</text>
        </view>
        <view class="ng-edit-row">
          <text>旋转</text>
          <slider
            class="ng-slider"
            :min="-180"
            :max="180"
            :value="cellStates[editTarget].rotate"
            @change="onRotateChange"
          />
          <text>{{ cellStates[editTarget].rotate }}°</text>
        </view>
        <view class="ng-edit-actions">
          <u-button @click="pickCellImage">选择图片</u-button>
          <u-button size="mini" @click="resetCell">重置</u-button>
          <u-button size="mini" type="error" plain @click="clearCell">清除</u-button>
        </view>
      </view>

      <!-- ─── Grid thumbnail selector ─────────────────────────────── -->
      <view class="ng-thumb-section">
        <text class="ng-section-title">图片选择</text>
        <view class="ng-thumb-grid">
          <view
            v-for="(cell, idx) in cellStates"
            :key="idx"
            class="ng-thumb-cell"
            :class="{ 'ng-thumb-cell--active': editTarget === idx, 'ng-thumb-cell--filled': !!cell.src }"
            @click="selectCell(idx)"
          >
            <image v-if="cell.src" :src="cell.src" class="ng-thumb-img" mode="aspectFill" />
            <view v-else class="ng-thumb-empty">
              <text class="ng-thumb-num">{{ idx + 1 }}</text>
              <text class="ng-thumb-plus">+</text>
            </view>
          </view>
        </view>
      </view>

      <!-- ─── Poster info panel ─────────────────────────────────── -->
      <view class="ng-info-section">
        <text class="ng-section-title">海报信息</text>
        <view class="ng-info-row">
          <text class="ng-info-lbl">标题</text>
          <input
            class="ng-info-input"
            v-model="posterTitle"
            placeholder="请输入标题" 
            maxlength="20"
            @input="scheduleRender"
          />
        </view>
        <view class="ng-info-row">
          <text class="ng-info-lbl">副标题</text>
          <input
            class="ng-info-input"
            v-model="posterSubtitle"
            placeholder="请输入副标题" 
            maxlength="30"
            @input="scheduleRender"
          />
        </view>
      </view>

      <view style="height: 200rpx;" />
    </scroll-view>

    <!-- ─── Bottom action bar ──────────────────────────────────── -->
    <view class="ng-bottom-bar">
      <u-button class="ng-btn" type="default" plain @click="onPickAll">批量选图</u-button>
      <u-button class="ng-btn" type="primary" @click="generatePoster">生成海报</u-button>


    </view>
  </view>
</template>

<script setup lang="ts">
/**
 * poster/nine-grid.vue
 * Nine-grid (3×3) poster generator using native Canvas 2D API.
 *
 * Features:
 *  - 3×3 grid layout on canvas
 *  - Per-cell image: pick, zoom (scale), rotate
 *  - 3 poster templates: promo (促销/活动), new (新品), clearance (清仓)
 *  - Poster title / subtitle overlay
 *  - Save to album (with permission fallback)
 *
 * Canvas coordinate system: logical CSS px, DPR scaling via canvas.width/height.
 * Images loaded via uni.getImageInfo + canvas.createImage() (wx Canvas 2D).
 */
import {ref, reactive, getCurrentInstance, onMounted, nextTick, onUnmounted } from 'vue'
import { queryPosterCanvas, exportCanvasToFile, saveToAlbum } from '@/utils/poster-canvas-engine.js'
import { handleQuotaError } from '@/utils/cloud.js'

// ─── Constants ──────────────────────────────────────────────────────────

const CANVAS_ID  = 'ng-canvas'
const CELL_COUNT = 9
const GRID_COLS  = 3
const GRID_ROWS  = 3

/** Logical canvas size (CSS px). DPR scaling done inside queryPosterCanvas. */
const CANVAS_W = 375

/** Layout metrics */
const GRID_PAD  = 10    // outer padding from canvas edge
const CELL_GAP  = 4     // gap between cells
const HEADER_H  = 64    // top banner height
const FOOTER_H  = 28    // bottom watermark strip height

const CELL_SIZE = Math.floor(
  (CANVAS_W - GRID_PAD * 2 - CELL_GAP * (GRID_COLS - 1)) / GRID_COLS
)
const GRID_H   = CELL_SIZE * GRID_ROWS + CELL_GAP * (GRID_ROWS - 1)
const TOTAL_H  = HEADER_H + GRID_PAD + GRID_H + GRID_PAD + FOOTER_H

/** Template definitions */
const TEMPLATES = [
  {
    id: 'promo',
    name: '促销',
    color: '#e4393c',
    headerBg: ['#e4393c', '#ff6b35'],
    headerText: '促销'
  },
  {
    id: 'new',
    name: '新品',
    color: '#1677ff',
    headerBg: ['#1677ff', '#36cfc9'],
    headerText: '新品',
  },
  {
    id: 'clearance',
    name: '清仓',
    color: '#fa8c16',
    headerBg: ['#fa8c16', '#fadb14'],
    headerText: '清仓'
  },
]

// ─── State ───────────────────────────────────────────────────────────────
const currentTpl    = ref('promo')
const posterTitle   = ref('')
const posterSubtitle = ref('')
const rendering     = ref(false)
const saving        = ref(false)
const editTarget    = ref(null)  // index of currently-selected cell (0-8) or null

/** Per-cell state */
function makeCellState() {
  return { src: '', imgNode: null, scale: 1, rotate: 0 }
}
const cellStates = reactive(Array.from({ length: CELL_COUNT }, makeCellState))

let canvasInfo  = null
let renderTimer = null
const instance  = getCurrentInstance()

// ─── Template helper ─────────────────────────────────────────────────────
function getTpl() {
  return TEMPLATES.find(t => t.id === currentTpl.value) || TEMPLATES[0]
}

// ─── Cell geometry ───────────────────────────────────────────────────────
/** Return top-left {x, y} of a cell in logical canvas pixels. */
function cellOrigin(idx) {
  const col = idx % GRID_COLS
  const row = Math.floor(idx / GRID_COLS)
  return {
    x: GRID_PAD + col * (CELL_SIZE + CELL_GAP),
    y: HEADER_H + GRID_PAD + row * (CELL_SIZE + CELL_GAP),
  }
}

// ─── Canvas init ─────────────────────────────────────────────────────────
async function initCanvas() {
  rendering.value = true
  try {
    await nextTick()
    canvasInfo = await queryPosterCanvas(CANVAS_ID, instance)
    // Override backing store to our fixed logical size
    const { canvas, dpr } = canvasInfo
    canvas.width  = CANVAS_W * dpr
    canvas.height = TOTAL_H  * dpr
    const ctx = canvas.getContext('2d')
    ctx.scale(dpr, dpr)
    canvasInfo = { ...canvasInfo, ctx, width: CANVAS_W, height: TOTAL_H }
    await draw()
  } catch (err) { if (handleQuotaError(err, 'AI功能')) return
    uni.showToast({ title: '初始化失败', icon: 'none' })
  } finally {
    rendering.value = false
  }
}

// ─── Main draw ───────────────────────────────────────────────────────────

async function draw() {
  if (!canvasInfo) return
  rendering.value = true
  try {
    const { ctx, width, height } = canvasInfo
    const tpl = getTpl()
    ctx.clearRect(0, 0, width, height)
    drawBackground(ctx, width, height)
    drawHeader(ctx, width, tpl)
    drawGrid(ctx, tpl)
    drawFooter(ctx, width, height)
    await drawWatermarkLogo(ctx, width, height)
  } catch (err) {
    uni.showToast({ title: '生成失败', icon: 'none' })
  } finally {
    rendering.value = false
  }
}

// ─── Background ──────────────────────────────────────────────────────────

function drawBackground(ctx, width, height) {
  ctx.fillStyle = '#f5f5f5'
  ctx.fillRect(0, 0, width, height)
}

// ─── Header banner ───────────────────────────────────────────────────────
function drawHeader(ctx, width, tpl) {
  const grad = ctx.createLinearGradient(0, 0, width, 0)
  grad.addColorStop(0, tpl.headerBg[0])
  grad.addColorStop(1, tpl.headerBg[1])
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, width, HEADER_H)

  // Template label (left)
  ctx.fillStyle    = 'rgba(255,255,255,0.92)'
  ctx.font         = 'bold 18px -apple-system, PingFang SC, sans-serif'
  ctx.textAlign    = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText(tpl.headerText, 16, HEADER_H / 2)

  // Poster title (right side)
  const title = posterTitle.value || ''
  if (title) {
    ctx.fillStyle    = '#ffffff'
    ctx.font         = 'bold 15px -apple-system, PingFang SC, sans-serif'
    ctx.textAlign    = 'right'
    ctx.textBaseline = 'middle'
    let t = title
    while (ctx.measureText(t).width > width - 130 && t.length > 0) t = t.slice(0, -1)
    if (t !== title) t += '...'
    ctx.fillText(t, width - 14, HEADER_H / 3)
  }

  // Subtitle
  const sub = posterSubtitle.value || ''
  if (sub) {
    ctx.fillStyle    = 'rgba(255,255,255,0.82)'
    ctx.font         = '12px -apple-system, PingFang SC, sans-serif'
    ctx.textAlign    = 'right'
    ctx.textBaseline = 'middle'
    let s = sub
    while (ctx.measureText(s).width > width - 130 && s.length > 0) s = s.slice(0, -1)
    if (s !== sub) s += '...'
    ctx.fillText(s, width - 14, (HEADER_H * 2) / 3)
  }
}

// ─── Grid cells ──────────────────────────────────────────────────────────

function drawGrid(ctx, tpl) {
  for (let i = 0; i < CELL_COUNT; i++) {
    const { x, y } = cellOrigin(i)
    const cell = cellStates[i]

    // Cell background
    ctx.fillStyle = '#e0e0e0'
    ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE)

    if (cell.src && cell.imgNode) {
      drawCellImage(ctx, x, y, cell)
    } else {
      drawCellPlaceholder(ctx, x, y, i + 1)
    }

    // Cell border ...highlight selected cell
    const isSelected = editTarget.value === i
    ctx.strokeStyle = isSelected ? '#ffffff' : tpl.headerBg[0]
    ctx.lineWidth   = isSelected ? 3 : 1
    ctx.strokeRect(x + 0.5, y + 0.5, CELL_SIZE - 1, CELL_SIZE - 1)

    // Number badge (top-left corner)
    drawCellBadge(ctx, x, y, i + 1, tpl)
  }
}

function drawCellImage(ctx, x, y, cell) {
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, CELL_SIZE, CELL_SIZE)
  ctx.clip()

  const img = cell.imgNode
  const cx  = x + CELL_SIZE / 2
  const cy  = y + CELL_SIZE / 2

  // Cover-fit base scale
  const baseScale = Math.max(CELL_SIZE / img.width, CELL_SIZE / img.height)
  const s         = baseScale * cell.scale
  const angle     = (cell.rotate * Math.PI) / 180

  ctx.translate(cx, cy)
  ctx.rotate(angle)
  ctx.drawImage(img, -(img.width * s) / 2, -(img.height * s) / 2, img.width * s, img.height * s)
  ctx.restore()
}

function drawCellPlaceholder(ctx, x, y, num) {
  ctx.fillStyle    = 'rgba(200,200,200,0.6)'
  ctx.font         = '28px -apple-system, PingFang SC, sans-serif'
  ctx.textAlign    = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('+', x + CELL_SIZE / 2, y + CELL_SIZE / 2 - 6)

  ctx.fillStyle = 'rgba(170,170,170,0.9)'
  ctx.font      = '11px -apple-system, PingFang SC, sans-serif'
  ctx.fillText('第' + num + '格', x + CELL_SIZE / 2, y + CELL_SIZE / 2 + 16)
}

function drawCellBadge(ctx, x, y, num, tpl) {
  const bSize = 18
  ctx.fillStyle = tpl.headerBg[0]
  ctx.fillRect(x, y, bSize, bSize)
  ctx.fillStyle    = '#ffffff'
  ctx.font         = 'bold 11px -apple-system, PingFang SC, sans-serif'
  ctx.textAlign    = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(String(num), x + bSize / 2, y + bSize / 2)
}

// ─── Load watermark config ────────────────────────────────────────────────
function getWatermarkConfig() {
  try {
    return {
      show_platform: uni.getStorageSync('watermark_show_platform') !== false,
      custom_text: uni.getStorageSync('watermark_custom_text') || '',
      custom_logo_url: uni.getStorageSync('watermark_custom_logo_url') || '',
    }
  } catch (_) { if (handleQuotaError(_, 'AI功能')) return 
    return { show_platform: true, custom_text: '', custom_logo_url: '' }
  }
}

// ─── Footer watermark ────────────────────────────────────────────────────
function drawFooter(ctx, width, height) {
  const y = height - FOOTER_H
  ctx.fillStyle = 'rgba(0,0,0,0.08)'
  ctx.fillRect(0, y, width, FOOTER_H)

  const wm = getWatermarkConfig()

  // Platform watermark text
  if (wm.show_platform) {
    ctx.fillStyle    = 'rgba(80,80,80,0.55)'
    ctx.font         = '11px -apple-system, PingFang SC, sans-serif'
    ctx.textAlign    = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('AI 素材管家', width / 2, y + FOOTER_H / 2)
  }

  // Custom text watermark (semi-transparent, tilted)
  if (wm.custom_text) {
    ctx.save()
    ctx.globalAlpha = 0.18
    ctx.fillStyle = '#333333'
    ctx.font = 'bold 13px -apple-system, PingFang SC, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.translate(width / 2, height / 2)
    ctx.rotate(-Math.PI / 8)
    ctx.fillText(wm.custom_text, 0, 0)
    ctx.restore()
  }
}

// ─── Custom logo watermark (async) ────────────────────────────────────────
async function drawWatermarkLogo(ctx, width, height) {
  const wm = getWatermarkConfig()
  if (!wm.custom_logo_url) return
  try {
    const info = await new Promise((resolve, reject) => {
      uni.getImageInfo({ src: wm.custom_logo_url, success: resolve, fail: reject })
    })
    const localPath = info.path || wm.custom_logo_url
    const logoImg = await new Promise((resolve, reject) => {
      if (canvasInfo?.canvas?.createImage) {
        const img = canvasInfo.canvas.createImage()
        img.onload = () => resolve(img)
        img.onerror = () => reject(new Error('logo load failed'))
        img.src = localPath
      } else {
        const img = new Image()
        img.onload = () => resolve(img)
        img.onerror = () => reject(new Error('logo load failed'))
        img.src = localPath
      }
    })
    // Draw logo at bottom-right corner, 40px size
    const logoSize = 40
    const margin = 8
    ctx.save()
    ctx.globalAlpha = 0.75
    ctx.drawImage(logoImg, width - logoSize - margin, height - logoSize - margin, logoSize, logoSize)
    ctx.restore()
  } catch (e) { if (handleQuotaError(e, 'AI功能')) return 
    console.warn('[nine-grid] drawWatermarkLogo failed:', e)
  }
}

// ─── Debounced re-render ──────────────────────────────────────────────────
function scheduleRender() {
  clearTimeout(renderTimer)
  renderTimer = setTimeout(() => draw(), 300)
}

// ─── Template switch ─────────────────────────────────────────────────────
function switchTemplate(id) {
  if (currentTpl.value === id) return
  currentTpl.value = id
  scheduleRender()
}

// ─── Cell selection ──────────────────────────────────────────────────────
function selectCell(idx) {
  if (editTarget.value === idx) {
    editTarget.value = null
    return
  }
  editTarget.value = idx
  if (!cellStates[idx].src) {
    pickCellImage()
  }
}

// ─── Image picking ───────────────────────────────────────────────────────
function pickCellImage() {
  if (editTarget.value === null) return
  uni.chooseImage({
    count: 1,
    sizeType: ['original', 'compressed'],
    sourceType: ['album', 'camera'],
    success: async (res) => {
      await loadCellImage(editTarget.value, res.tempFilePaths[0])
    },
  })
}

/** Batch-fill empty cells from album */
function onPickAll() {
  const emptySlots = cellStates.reduce((acc, c, i) => { if (!c.src) acc.push(i); return acc }, [])
  if (!emptySlots.length) {
    uni.showToast({ title: '请先选择格子', icon: 'none' }); return
  }
  uni.chooseImage({
    count: Math.min(emptySlots.length, 9),
    sizeType: ['original', 'compressed'],
    sourceType: ['album', 'camera'],
    success: async (res) => {
      for (let i = 0; i < res.tempFilePaths.length; i++) {
        if (i >= emptySlots.length) break
        await loadCellImage(emptySlots[i], res.tempFilePaths[i])
      }
    },
  })
}

/**
 * Load image src into cell.
 * wx Canvas 2D: must use canvas.createImage() to create drawable image objects.
 */
async function loadCellImage(idx, src) {
  try {
    uni.showLoading({ title: '加载中...', mask: false })
    const info = await new Promise((resolve, reject) => {
      uni.getImageInfo({ src, success: resolve, fail: reject })
    })
    const localPath = info.path || src

    const imgNode = await new Promise((resolve, reject) => {
      if (canvasInfo?.canvas?.createImage) {
        // wx Canvas 2D path
        const img = canvasInfo.canvas.createImage()
        img.onload  = () => resolve(img)
        img.onerror = () => reject(new Error('createImage failed'))
        img.src = localPath
      } else {
        // H5 / fallback
        const img = new Image()
        img.onload  = () => resolve(img)
        img.onerror = () => reject(new Error('Image load failed'))
        img.src = localPath
      }
    })

    uni.hideLoading()
    cellStates[idx].src     = src
    cellStates[idx].imgNode = imgNode
    cellStates[idx].scale   = 1
    cellStates[idx].rotate  = 0
    scheduleRender()
  } catch (err) {
    uni.hideLoading()
      uni.showToast({ title: '图片加载失败', icon: 'none' })
  }
}

// ─── Cell edit controls ──────────────────────────────────────────────────

function onScaleChange(e) {
  if (editTarget.value === null) return
  cellStates[editTarget.value].scale = e.detail.value / 100
  scheduleRender()
}

function onRotateChange(e) {
  if (editTarget.value === null) return
  cellStates[editTarget.value].rotate = e.detail.value
  scheduleRender()
}

function resetCell() {
  if (editTarget.value === null) return
  cellStates[editTarget.value].scale  = 1
  cellStates[editTarget.value].rotate = 0
  scheduleRender()
}

function clearCell() {
  if (editTarget.value === null) return
  const idx = editTarget.value
  Object.assign(cellStates[idx], makeCellState())
  editTarget.value = null
  scheduleRender()
}

// ─── Save to album ───────────────────────────────────────────────────────
async function generatePoster() {
  if (typeof onSave === 'function') {
    onSave()
  }
}

async function onSave() {
  if (!canvasInfo || saving.value) return
  saving.value = true
  uni.showLoading({ title: '生成中...', mask: true })
  try {
    await draw()
    const filePath = await exportCanvasToFile(CANVAS_ID, canvasInfo.canvas, instance)
    await saveToAlbum(filePath)
    uni.hideLoading()
      uni.showToast({ title: '图片已保存 ✓', icon: 'success', duration: 2000 })
  } catch (err) {
    uni.hideLoading()
    const msg = String(err?.message || err)
    if (msg.includes('auth') || msg.includes('denied') || msg.includes('authorize')) {
      uni.showModal({
        title: '权限申请',
        content: '请授权访问相册以保存海报',
        confirmText: '知道了',
        cancelText: '取消',
        success: (res) => {
          if (res.confirm) {
            uni.openSetting({
              success: (sr) => {
                if (sr.authSetting?.['scope.writePhotosAlbum']) {
                  uni.showToast({ title: '保存失败，请重试', icon: 'none' })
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

// ─── Pre-fill from poster_selection storage ──────────────────────────────
function loadFromStorage() {
  try {
    const raw   = uni.getStorageSync('poster_selection')
    const items = Array.isArray(raw) ? raw : (raw ? [raw] : [])
    if (items.length && items[0]?.name) {
      posterTitle.value    = items[0].name
      posterSubtitle.value = items[0].price ? '¥' + items[0].price : ''
    }
  } catch (_) {}
}

// ─── Lifecycle ───────────────────────────────────────────────────────────

onMounted(async () => {
  loadFromStorage()
  await initCanvas()
})

onUnmounted(() => {
  clearTimeout(renderTimer)
  // Release image node references to help GC (large image memory)
  for (const cell of cellStates) {
    cell.imgNode = null
  }
})
</script>

<style lang="scss">
// (comment removed)
// (comment removed)
.ng-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #f5f7fa;
  overflow: hidden;
}

// (comment removed)
.ng-tpl-bar {
  flex-shrink: 0;
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  gap: 16rpx;
  padding: 16rpx 24rpx;
  background: #ffffff;
  border-bottom: 1rpx solid #f0f0f0;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.04);
}

.ng-tpl-pill {
  display: flex;
  align-items: center;
  gap: 8rpx;
  padding: 10rpx 28rpx;
  border-radius: 999rpx;
  background: #f0f2f5;
  border: 2rpx solid transparent;

  &--active {
    background: #e8f4fd;
    border-color: #1677ff;
  }

  &:active { opacity: 0.7; }
}

.ng-tpl-dot {
  width: 14rpx;
  height: 14rpx;
  border-radius: 50%;
}

.ng-tpl-label {
  font-size: 26rpx;
  font-weight: 500;
  color: #595959;

  .ng-tpl-pill--active & {
    color: #1677ff;
    font-weight: 700;
  }
}

.ng-scroll {
  flex: 1;
  overflow: hidden;
}

// (comment removed)
.ng-canvas-wrap {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 28rpx 24rpx 16rpx;
}

// Canvas: 375px 讆480px logical (CANVAS_W 譚OTAL_H)
.ng-canvas {
  width: 375px;
  height: 480px;
  border-radius: 16rpx;
  box-shadow: 0 8rpx 32rpx rgba(0, 0, 0, 0.16);
  background: #fff;
  display: block;
}

// Render overlay
.ng-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.82);
  border-radius: 16rpx;
  z-index: 10;
}

// (comment removed)
.ng-edit-panel {
  margin: 0 24rpx 20rpx;
  padding: 24rpx;
  background: #ffffff;
  border-radius: 16rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.08);
}

.ng-edit-title {
  font-size: 26rpx;
  font-weight: 600;
  color: #1a1a1a;
  margin-bottom: 16rpx;
}

.ng-edit-row {
  display: flex;
  align-items: center;
  gap: 12rpx;
  margin-bottom: 12rpx;
}

.ng-edit-lbl {
  font-size: 24rpx;
  color: #888;
  width: 60rpx;
  flex-shrink: 0;
}

.ng-slider {
  flex: 1;
}

.ng-edit-val {
  font-size: 22rpx;
  color: #1677ff;
  width: 70rpx;
  text-align: right;
  flex-shrink: 0;
}

.ng-edit-actions {
  display: flex;
  gap: 16rpx;
  margin-top: 8rpx;
}

.ng-section-title {
  display: block;
  font-size: 24rpx;
  color: #888;
  margin-bottom: 16rpx;
  padding: 0 4rpx;
}

// (comment removed)
.ng-thumb-section {
  margin: 0 24rpx 20rpx;
  padding: 20rpx;
  background: #ffffff;
  border-radius: 16rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.06);
}

.ng-thumb-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
}

.ng-thumb-cell {
  width: calc((100% - 24rpx) / 3);
  aspect-ratio: 1 / 1;
  border-radius: 10rpx;
  overflow: hidden;
  border: 2rpx solid #e8edf5;
  background: #f5f5f5;
  position: relative;

  &--active {
    border-color: #1677ff;
    box-shadow: 0 0 0 3rpx rgba(22, 119, 255, 0.25);
  }

  &--filled { border-color: #b7d3f5; }

  &:active { opacity: 0.75; }
}

.ng-thumb-img {
  width: 100%;
  height: 100%;
}

.ng-thumb-empty {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4rpx;
}

.ng-thumb-num {
  font-size: 20rpx;
  color: #c0c0c0;
}

.ng-thumb-plus {
  font-size: 36rpx;
  color: #c8c8c8;
  line-height: 1;
}

// (comment removed)
.ng-info-section {
  margin: 0 24rpx 20rpx;
  padding: 20rpx;
  background: #ffffff;
  border-radius: 16rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.06);
}

.ng-info-row {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 12rpx 0;
  border-bottom: 1rpx solid #f5f5f5;

  &:last-child { border-bottom: none; }
}

.ng-info-lbl {
  font-size: 26rpx;
  color: #595959;
  width: 80rpx;
  flex-shrink: 0;
}

.ng-info-input {
  flex: 1;
  font-size: 26rpx;
  color: #1a1a1a;
  height: 60rpx;
  line-height: 60rpx;
}

.ng-bottom-bar {
  flex-shrink: 0;
  display: flex;
  gap: 20rpx;
  padding: 20rpx 32rpx;
  padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
  background: #ffffff;
  border-top: 1rpx solid #e8edf5;
  box-shadow: 0 -4rpx 16rpx rgba(0, 0, 0, 0.06);
}

.ng-btn {
  flex: 1;
}
</style>
