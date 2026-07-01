<template>
  <view class="qs-page">
    <u-navbar title="报价单" :auto-back="true" bg-color="#ffffff" title-color="#1a1a1a" />

    <!-- Step 0: 选择商品 -->
    <view class="qs-section" v-if="step === 0">
      <view class="section-hd">
        <text class="section-title">选择商品</text>
        <view class="select-actions">
          <text class="select-all" @tap="toggleSelectAll">{{ isAllSelected ? '取消全选' : '全选' }}</text>
          <text class="selected-count">已选 {{ selectedItems.length }} 件</text>
        </view>
      </view>
      <view v-if="loading" class="loading-center">
        <u-loading-icon size="36" color="#1677ff" />
        <text class="loading-text">加载中...</text>
      </view>
      <view v-else-if="materials.length === 0" class="empty-state">
        <u-empty mode="data" text="暂无素材，快去入库吧" />
        <u-button type="primary" size="small" style="margin-top:24rpx" @tap="goCapture">去拍照入库</u-button>
      </view>
      <scroll-view v-else scroll-y class="material-scroll">
        <view
          v-for="item in materials"
          :key="item._id || item.id"
          class="material-row"
          :class="{ 'material-row--selected': isItemSelected(item) }"
          @tap="toggleItem(item)"
        >
          <view class="row-check">
            <view class="check-box" :class="{ checked: isItemSelected(item) }">
              <text v-if="isItemSelected(item)" class="check-icon">✓</text>
            </view>
          </view>
          <view class="row-info">
            <text class="row-name">{{ item.name }}</text>
            <view class="row-meta">
              <text class="row-price">¥{{ Number(item.price || 0).toFixed(2) }}</text>
              <text v-if="(item.tags || []).length" class="row-tag">{{ item.tags[0] }}</text>
            </view>
          </view>
          <view class="row-qty">
            <view class="qty-btn" @tap.stop="changeQty(item, -1)">−</view>
            <text class="qty-num">{{ getQty(item) }}</text>
            <view class="qty-btn" @tap.stop="changeQty(item, 1)">+</view>
          </view>
        </view>
      </scroll-view>
      <view class="step-bar">
        <u-button type="primary" :disabled="selectedItems.length === 0" @tap="step = 1">
          下一步 ({{ selectedItems.length }} 件)        </u-button>
      </view>
    </view>

    <!-- Step 1: 设置信息 -->
    <view class="qs-section" v-else-if="step === 1">
      <scroll-view scroll-y class="settings-scroll">
        <view class="settings-card">
          <text class="settings-card-title">报价设置</text>
          <view class="settings-row">
            <text class="settings-label">店铺名称</text>
            <input class="settings-input" v-model="shopName" placeholder="请输入店铺名称" maxlength="30" />
          </view>
          <view class="settings-row">
            <text class="settings-label">联系方式</text>
            <input class="settings-input" v-model="contactInfo" placeholder="电话 / 微信号" maxlength="40" />
          </view>
          <view class="settings-row">
            <text class="settings-label">有效期至</text>
            <picker mode="date" :value="validDate" :start="today" @change="onDateChange">
              <view class="date-pick">{{ validDate || '点击选择' }} ▾</view>
            </picker>
          </view>
          <view class="settings-row">
            <text class="settings-label">备注</text>
            <input class="settings-input" v-model="remark" placeholder="可填写优惠说明等内容" maxlength="60" />
          </view>
        </view>
        <view class="tpl-card">
          <text class="settings-card-title">选择模板样式</text>
          <view class="tpl-row">
            <view
              v-for="tpl in TEMPLATES"
              :key="tpl.id"
              class="tpl-item"
              :class="{ 'tpl-item--active': currentTpl === tpl.id }"
              @tap="currentTpl = tpl.id"
            >
              <view class="tpl-preview" :style="{ background: tpl.previewBg }">
                <view class="tpl-preview-bar" :style="{ background: tpl.accentColor }" />
                <view class="tpl-preview-line" />
                <view class="tpl-preview-line tpl-preview-line--short" />
              </view>
              <text class="tpl-name">{{ tpl.name }}</text>
            </view>
          </view>
        </view>
      </scroll-view>
      <view class="step-bar step-bar--two">
        <u-button type="info" plain @tap="step = 0">
取消</u-button>
        <u-button type="primary" @tap="onGenerate">生成报价单</u-button>
      </view>
    </view>

    <!-- Step 2: Canvas 预览 -->
    <view class="qs-section" v-else-if="step === 2">
      <view class="tpl-selector">
        <view
          v-for="tpl in TEMPLATES"
          :key="tpl.id"
          class="tpl-pill"
          :class="{ 'tpl-pill--active': currentTpl === tpl.id }"
          @tap="onSwitchTemplate(tpl.id)"
        >
          <view class="tpl-pill__dot" :style="{ background: tpl.accentColor }" />
          <text class="tpl-pill__name">{{ tpl.name }}</text>
        </view>
      </view>
      <scroll-view scroll-y class="canvas-scroll">
        <view class="canvas-wrap">
          <view v-if="rendering" class="canvas-overlay">
            <u-loading-icon text="渲染中..." />
          </view>
          <canvas id="quote-canvas" type="2d" class="quote-canvas" />
        </view>
        <view class="items-summary">
          <text class="summary-title">共 {{ selectedItems.length }} 件商品</text>
          <view v-for="(item, idx) in selectedItems" :key="idx" class="summary-row">
            <text class="summary-name">{{ item.name }}</text>
            <text class="summary-qty">x{{ item._qty || 1 }}</text>
            <text class="summary-price">¥{{ (Number(item.price || 0) * (item._qty || 1)).toFixed(2) }}</text>
          </view>
          <view class="summary-total">
            <text class="total-label">合计</text>
            <text class="total-value">¥{{ totalPrice }}</text>
          </view>
        </view>
      </scroll-view>
      <view class="bottom-bar">
        <u-button type="info" plain @tap="step = 1">
取消</u-button>
        <u-button type="primary" :loading="saving" @tap="onSave">保存图片</u-button>
        <u-button type="success" plain @tap="onShare">分享</u-button>
      </view>
    </view>

    <custom-tabbar />
  </view>
</template>

<script setup lang="ts">
import { ref, computed, getCurrentInstance, onMounted, nextTick } from 'vue'
import { getMaterials } from '@/utils/cloud.js'
import { checkPermission, getCurrentRole } from '@/utils/permissions.js'

const TEMPLATES = [
  {
    id: 'blue', name: '清新蓝', accentColor: '#1677ff', previewBg: '#e8f4fd',
    palette: {
      bg: '#f0f7ff', header: '#1677ff', headerFg: '#ffffff',
      rowEven: '#ffffff', rowOdd: '#f5f8ff', border: '#c5d9f7',
      text: '#1a1a1a', sub: '#666666', price: '#e4393c',
      total: '#1677ff', footer: 'rgba(100,140,200,0.25)',
    },
  },
  {
    id: 'orange', name: '暖橙色', accentColor: '#fa8c16', previewBg: '#fff7e6',
    palette: {
      bg: '#fff8f0', header: '#fa8c16', headerFg: '#ffffff',
      rowEven: '#ffffff', rowOdd: '#fff9f2', border: '#ffd591',
      text: '#1a1a1a', sub: '#6b4a1a', price: '#d4380d',
      total: '#d46b08', footer: 'rgba(200,130,40,0.2)',
    },
  },
  {
    id: 'dark', name: '深色', accentColor: '#2d2d3e', previewBg: '#2d2d3e',
    palette: {
      bg: '#1d1d2e', header: '#2a2a3e', headerFg: '#e0e6ff',
      rowEven: '#23233a', rowOdd: '#1d1d2e', border: '#3a3a5a',
      text: '#e0e6ff', sub: '#8888aa', price: '#ff7875',
      total: '#69c0ff', footer: 'rgba(100,120,200,0.18)',
    },
  },
]

const step          = ref(0)
const materials     = ref([])
const loading       = ref(true)
const selectedItems = ref([])
const qtyMap        = ref({})
const shopName      = ref('')
const contactInfo   = ref('')
const validDate     = ref('')
const remark        = ref('')
const currentTpl    = ref('blue')
const rendering     = ref(false)
const saving        = ref(false)

let canvasInfo = null
const instance = getCurrentInstance()
const today    = new Date().toISOString().split('T')[0]

const isAllSelected = computed(() =>
  materials.value.length > 0 &&
  materials.value.every(m => selectedItems.value.some(s => (s._id || s.id) === (m._id || m.id)))
)
const totalPrice = computed(() =>
  selectedItems.value.reduce((sum, item) =>
    sum + Number(item.price || 0) * (item._qty || 1), 0
  ).toFixed(2)
)
const currentPalette = computed(() =>
  TEMPLATES.find(t => t.id === currentTpl.value)?.palette || TEMPLATES[0].palette
)

onMounted(async () => {
  shopName.value    = uni.getStorageSync('app:shop_name')    || ''
  contactInfo.value = uni.getStorageSync('app:contact_info') || ''
  await loadMaterials()
  const presel = uni.getStorageSync('poster_selection')
  if (presel) {
    const arr = Array.isArray(presel) ? presel : [presel]
    arr.forEach(item => {
      const id = item._id || item.id
      if (!selectedItems.value.some(s => (s._id || s.id) === id)) {
        selectedItems.value.push({ ...item, _qty: 1 })
        qtyMap.value[id] = 1
      }
    })
  }
})

async function loadMaterials() {
  loading.value = true
  try {
    const list = await getMaterials()
    materials.value = list || []
  } catch (e) {
    console.error('[QuoteSheet] loadMaterials:', e)
    materials.value = []
  } finally {
    loading.value = false
  }
}

function isItemSelected(item) {
  const id = item._id || item.id
  return selectedItems.value.some(s => (s._id || s.id) === id)
}
function toggleItem(item) {
  const id  = item._id || item.id
  const idx = selectedItems.value.findIndex(s => (s._id || s.id) === id)
  if (idx >= 0) { selectedItems.value.splice(idx, 1); delete qtyMap.value[id] }
  else { selectedItems.value.push({ ...item, _qty: 1 }); qtyMap.value[id] = 1 }
}
function toggleSelectAll() {
  if (isAllSelected.value) { selectedItems.value = []; qtyMap.value = {} }
  else {
    selectedItems.value = materials.value.map(m => ({ ...m, _qty: qtyMap.value[m._id || m.id] || 1 }))
    materials.value.forEach(m => { qtyMap.value[m._id || m.id] = qtyMap.value[m._id || m.id] || 1 })
  }
}
function getQty(item) { return qtyMap.value[item._id || item.id] || 1 }
function changeQty(item, delta) {
  const id  = item._id || item.id
  const nxt = Math.max(1, (qtyMap.value[id] || 1) + delta)
  qtyMap.value[id] = nxt
  const sel = selectedItems.value.find(s => (s._id || s.id) === id)
  if (sel) sel._qty = nxt
}
function onDateChange(e) { validDate.value = e.detail.value }
function goCapture()     { uni.navigateTo({ url: '/pages/index/index' }) }

async function onGenerate() {
  const role = getCurrentRole()
  if (!checkPermission(role, 'export_excel')) {
    uni.showToast({ title: '无权限导出', icon: 'none' })
    return
  }
  uni.setStorageSync('app:shop_name',    shopName.value)
  uni.setStorageSync('app:contact_info', contactInfo.value)
  step.value = 2
  rendering.value = true
  await nextTick()
  try {
    canvasInfo = await queryCanvas('quote-canvas', instance)
    drawQuote()
  } catch (err) {
    console.error('[QuoteSheet] canvas init:', err)
    uni.showToast({ title: '生成失败，请重试', icon: 'none' })
  } finally {
    rendering.value = false
  }
}

async function onSwitchTemplate(id) {
  if (id === currentTpl.value) return
  currentTpl.value = id
  rendering.value  = true
  try {
    await nextTick()
    if (!canvasInfo) canvasInfo = await queryCanvas('quote-canvas', instance)
    drawQuote()
  } catch (err) { console.error(err) } finally { rendering.value = false }
}

function queryCanvas(canvasId, inst) {
  return new Promise((resolve, reject) => {
    uni.createSelectorQuery().in(inst?.proxy ?? inst)
      .select('#' + canvasId).fields({ node: true, size: true })
      .exec(res => {
        const node = res?.[0]
        if (!node?.node) return reject(new Error('Canvas #' + canvasId + ' not found'))
        const canvas = node.node
        const dpr    = Math.min((uni.getSystemInfoSync().pixelRatio || 2), 3)
        const width  = node.width  || 320
        const height = node.height || 480
        canvas.width  = width  * dpr
        canvas.height = height * dpr
        const ctx = canvas.getContext('2d')
        ctx.scale(dpr, dpr)
        resolve({ canvas, ctx, width, height, dpr })
      })
  })
}

function drawQuote() {
  if (!canvasInfo) return
  const { ctx, width, height } = canvasInfo
  const p = currentPalette.value
  ctx.clearRect(0, 0, width, height)
  ctx.fillStyle = p.bg
  ctx.fillRect(0, 0, width, height)

  const pad = 16
  const cw = [(width-pad*2)*0.44, (width-pad*2)*0.14, (width-pad*2)*0.22, (width-pad*2)*0.20]
  const cx = [pad, pad+cw[0], pad+cw[0]+cw[1], pad+cw[0]+cw[1]+cw[2]]

  // Header band
  const hH = 60
  ctx.fillStyle = p.header
  ctx.fillRect(0, 0, width, hH)
  ctx.fillStyle    = p.headerFg
  ctx.textBaseline = 'middle'
  ctx.font         = 'bold 14px -apple-system, PingFang SC, sans-serif'
  ctx.textAlign    = 'left'
  ctx.fillText(shopName.value || '报价单', pad + 4, hH / 2 - 8)
  ctx.font = '11px -apple-system, PingFang SC, sans-serif'
  if (contactInfo.value) ctx.fillText('联系方式：' + contactInfo.value, pad + 4, hH / 2 + 10)
  ctx.textAlign = 'right'
  const dateLabel = validDate.value ? ('有效期至：' + validDate.value) : ('日期：' + fmtDate(new Date()))
  ctx.fillText(dateLabel, width - pad, hH / 2)

  let y = hH + 10
  if (remark.value) {
    ctx.fillStyle = p.sub
    ctx.font = '11px -apple-system, PingFang SC, sans-serif'
    ctx.textAlign = 'left'; ctx.textBaseline = 'top'
    ctx.fillText('备注：' + remark.value, pad, y); y += 18
  }
  y += 6

  // Table header
  const rH = 30
  ctx.fillStyle = p.header + '44'
  ctx.fillRect(0, y, width, rH)
  ;['商品名称', '数量', '单价', '小计'].forEach((h, i) => {
    ctx.fillStyle    = p.text
    ctx.font         = 'bold 11px -apple-system, PingFang SC, sans-serif'
    ctx.textAlign    = i === 0 ? 'left' : 'right'
    ctx.textBaseline = 'middle'
    ctx.fillText(h, i === 0 ? cx[i] + 4 : cx[i] + cw[i] - 4, y + rH / 2)
  })
  ctx.beginPath(); ctx.moveTo(0, y + rH); ctx.lineTo(width, y + rH)
  ctx.strokeStyle = p.border; ctx.lineWidth = 1; ctx.stroke()
  y += rH

  // Data rows
  selectedItems.value.forEach((item, ri) => {
    ctx.fillStyle = ri % 2 === 0 ? p.rowEven : p.rowOdd
    ctx.fillRect(0, y, width, rH)
    ctx.fillStyle    = p.text
    ctx.font         = '11px -apple-system, PingFang SC, sans-serif'
    ctx.textAlign    = 'left'; ctx.textBaseline = 'middle'
    let nm = item.name || ''
    while (ctx.measureText(nm).width > cw[0] - 8 && nm.length > 0) nm = nm.slice(0, -1)
    if (nm !== item.name) nm += '...'
    ctx.fillText(nm, cx[0] + 4, y + rH / 2)
    ctx.fillStyle = p.sub; ctx.textAlign = 'right'
    ctx.fillText(String(item._qty || 1), cx[1] + cw[1] - 4, y + rH / 2)
    ctx.fillStyle = p.price
    ctx.fillText('¥' + Number(item.price || 0).toFixed(2), cx[2] + cw[2] - 4, y + rH / 2)
    ctx.fillText('¥' + (Number(item.price || 0) * (item._qty || 1)).toFixed(2), cx[3] + cw[3] - 4, y + rH / 2)
    ctx.beginPath(); ctx.moveTo(0, y + rH); ctx.lineTo(width, y + rH)
    ctx.strokeStyle = p.border; ctx.lineWidth = 0.5; ctx.stroke()
    y += rH
  })

  // Total
  y += 6
  ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(width - pad, y)
  ctx.strokeStyle = p.border; ctx.lineWidth = 1.5; ctx.stroke()
  y += 10
  ctx.fillStyle    = p.total
  ctx.font         = 'bold 16px -apple-system, PingFang SC, sans-serif'
  ctx.textAlign    = 'right'; ctx.textBaseline = 'top'
  ctx.fillText('合计：¥' + totalPrice.value, width - pad, y)

  // Footer
  ctx.fillStyle    = p.footer
  ctx.font         = '10px -apple-system, PingFang SC, sans-serif'
  ctx.textAlign    = 'center'; ctx.textBaseline = 'bottom'
  const footLine = (shopName.value ? shopName.value + ' · ' : '') + 'AI 报价单 · 素材管家'
  ctx.fillText(footLine, width / 2, height - 10)
}

function fmtDate(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}

function exportCanvas() {
  return new Promise((resolve, reject) => {
    uni.canvasToTempFilePath({
      canvasId: 'quote-canvas',
      canvas:   canvasInfo.canvas,
      fileType: 'png',
      quality:  1,
      success: res => resolve(res.tempFilePath),
      fail:    err => reject(new Error(JSON.stringify(err))),
    }, instance?.proxy ?? instance)
  })
}

async function onSave() {
  if (!canvasInfo || saving.value) return
  saving.value = true
  uni.showLoading({ title: '保存中...', mask: true })
  try {
    drawQuote()
    const fp = await exportCanvas()
    await new Promise((res, rej) => {
      uni.saveImageToPhotosAlbum({ filePath: fp, success: () => res(), fail: e => rej(e) })
    })
    uni.hideLoading()
    uni.showToast({ title: '图片已保存 ✓', icon: 'success', duration: 2000 })
  } catch (err) {
    uni.hideLoading()
    const msg = String(err?.message || err)
    if (msg.includes('auth') || msg.includes('denied') || msg.includes('authorize')) {
      uni.showModal({
        title: '权限申请', content: '请授权访问相册以保存报价单',
        confirmText: '知道了', cancelText: '取消',
        success: r => { if (r.confirm) uni.openSetting() },
      })
    } else {
      uni.showToast({ title: '保存失败，请重试', icon: 'none', duration: 2500 })
    }
  } finally { saving.value = false }
}

async function onShare() {
  if (!canvasInfo) return
  try {
    uni.showLoading({ title: '处理中...', mask: true })
    drawQuote()
    const fp = await exportCanvas()
    uni.hideLoading()
    try { await uni.shareWithSystem({ type: 'image', imageUrl: fp }) }
    catch (_) {
      uni.showModal({
        title: '提示',
        content: '请长按图片保存到相册',
        showCancel: false, confirmText: '知道了',
      })
    }
  } catch (err) {
    uni.hideLoading()
    uni.showToast({ title: '分享失败', icon: 'none' })
  }
}
</script>

<style lang="scss" scoped>
.qs-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #f5f7fa;
  overflow: hidden;
}
.qs-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.section-hd {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: 20rpx 24rpx 12rpx;
  background: #fff;
  border-bottom: 1rpx solid #f0f0f0;
}
.section-title  { font-size: 28rpx; font-weight: 700; color: #1a1a1a; }
.select-actions { display: flex; align-items: center; gap: 20rpx; }
.select-all     { font-size: 26rpx; color: #1677ff; }
.selected-count { font-size: 24rpx; color: #999; }

.material-scroll { flex: 1; overflow: hidden; }
.material-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  padding: 20rpx 24rpx;
  background: #fff;
  border-bottom: 1rpx solid #f5f5f5;
  gap: 16rpx;
  &--selected { background: #f0f7ff; }
  &:active    { opacity: 0.8; }
}
.row-check { flex-shrink: 0; }
.check-box {
  width: 40rpx; height: 40rpx;
  border-radius: 50%;
  border: 3rpx solid #d0d0d0;
  background: #fff;
  display: flex; align-items: center; justify-content: center;
  &.checked { background: #1677ff; border-color: #1677ff; }
}
.check-icon { color: #fff; font-size: 22rpx; font-weight: 700; }
.row-info   { flex: 1; min-width: 0; }
.row-name {
  font-size: 28rpx; color: #1a1a1a; font-weight: 500;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  display: block; margin-bottom: 6rpx;
}
.row-meta  { display: flex; align-items: center; gap: 12rpx; }
.row-price { font-size: 28rpx; font-weight: 700; color: #e4393c; }
.row-tag   { font-size: 20rpx; color: #1677ff; background: #e6f4ff; padding: 2rpx 12rpx; border-radius: 6rpx; }
.row-qty   { display: flex; align-items: center; gap: 10rpx; flex-shrink: 0; }
.qty-btn {
  width: 44rpx; height: 44rpx; border-radius: 50%;
  background: #f0f0f0; display: flex; align-items: center; justify-content: center;
  font-size: 28rpx; color: #333;
  &:active { opacity: 0.6; }
}
.qty-num { font-size: 28rpx; font-weight: 600; color: #1a1a1a; min-width: 40rpx; text-align: center; }

.step-bar {
  padding: 20rpx 24rpx;
  padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
  background: #fff;
  border-top: 1rpx solid #e8edf5;
  box-shadow: 0 -4rpx 16rpx rgba(0, 0, 0, 0.06);
  &--two { display: flex; flex-direction: row; gap: 16rpx; }
}

.settings-scroll { flex: 1; overflow: hidden; }
.settings-card,
.tpl-card {
  margin: 20rpx 24rpx;
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx;
  box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.05);
}
.settings-card-title {
  font-size: 28rpx; font-weight: 700; color: #1a1a1a;
  display: block; margin-bottom: 20rpx;
  padding-bottom: 16rpx; border-bottom: 1rpx solid #f0f0f0;
}
.settings-row {
  display: flex; flex-direction: row; align-items: center;
  padding: 18rpx 0; border-bottom: 1rpx solid #f5f5f5;
  &:last-child { border-bottom: none; }
}
.settings-label { font-size: 26rpx; color: #666; width: 140rpx; flex-shrink: 0; }
.settings-input {
  flex: 1; font-size: 26rpx; color: #1a1a1a;
  border: none; outline: none; background: transparent; min-height: 56rpx;
}
.date-pick {
  flex: 1; font-size: 26rpx; color: #1677ff;
  min-height: 56rpx; display: flex; align-items: center;
}

.tpl-row  { display: flex; flex-direction: row; gap: 20rpx; }
.tpl-item {
  flex: 1; display: flex; flex-direction: column; align-items: center;
  gap: 10rpx; padding: 16rpx; border-radius: 12rpx;
  border: 3rpx solid transparent; background: #f5f5f5;
  &--active { border-color: #1677ff; background: #e8f4ff; }
}
.tpl-preview {
  width: 100%; height: 120rpx; border-radius: 8rpx;
  overflow: hidden; display: flex; flex-direction: column;
}
.tpl-preview-bar  { width: 100%; height: 30rpx; }
.tpl-preview-line {
  margin: 8rpx 10rpx 0; height: 10rpx;
  border-radius: 5rpx; background: rgba(0, 0, 0, 0.15);
  &--short { width: 60%; margin-top: 6rpx; }
}
.tpl-name { font-size: 24rpx; color: #333; font-weight: 500; }

.tpl-selector {
  display: flex; flex-direction: row;
  align-items: center; justify-content: center;
  gap: 16rpx; padding: 16rpx 24rpx;
  background: #fff; border-bottom: 1rpx solid #f0f0f0;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.04);
}
.tpl-pill {
  display: flex; flex-direction: row; align-items: center; gap: 8rpx;
  padding: 10rpx 24rpx; border-radius: 999rpx;
  background: #f0f2f5; border: 2rpx solid transparent;
  &--active { background: #e8f4fd; border-color: #1677ff; }
}
.tpl-pill__dot { width: 14rpx; height: 14rpx; border-radius: 50%; }
.tpl-pill__name {
  font-size: 26rpx; font-weight: 500; color: #595959;
  .tpl-pill--active & { color: #1677ff; font-weight: 700; }
}

.canvas-scroll { flex: 1; overflow: hidden; }
.canvas-wrap {
  display: flex; align-items: center; justify-content: center;
  padding: 24rpx; position: relative;
}
.quote-canvas {
  width: 320px; height: 480px;
  border-radius: 16rpx;
  box-shadow: 0 8rpx 32rpx rgba(0, 0, 0, 0.18);
  background: #fff; display: block;
}
.canvas-overlay {
  position: absolute; inset: 0;
  display: flex; align-items: center; justify-content: center;
  background: rgba(255, 255, 255, 0.82);
  border-radius: 16rpx; z-index: 10;
}

.items-summary {
  margin: 0 24rpx 24rpx;
  background: #fff; border-radius: 16rpx;
  padding: 20rpx 24rpx;
  box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.05);
}
.summary-title  { font-size: 24rpx; color: #999; display: block; margin-bottom: 16rpx; }
.summary-row {
  display: flex; flex-direction: row; align-items: center;
  padding: 10rpx 0; border-bottom: 1rpx solid #f5f5f5;
}
.summary-name   { flex: 1; font-size: 24rpx; color: #333; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.summary-qty    { font-size: 24rpx; color: #999; margin: 0 16rpx; min-width: 60rpx; text-align: center; }
.summary-price  { font-size: 26rpx; font-weight: 600; color: #e4393c; min-width: 100rpx; text-align: right; }
.summary-total  { display: flex; flex-direction: row; justify-content: space-between; align-items: center; padding-top: 14rpx; margin-top: 6rpx; }
.total-label    { font-size: 28rpx; font-weight: 700; color: #1a1a1a; }
.total-value    { font-size: 36rpx; font-weight: 900; color: #e4393c; }

.bottom-bar {
  display: flex; flex-direction: row; gap: 16rpx;
  padding: 16rpx 24rpx;
  padding-bottom: calc(16rpx + env(safe-area-inset-bottom));
  background: #fff; border-top: 1rpx solid #e8edf5;
  box-shadow: 0 -4rpx 16rpx rgba(0, 0, 0, 0.06);
}

.loading-center {
  display: flex; flex-direction: column; align-items: center;
  justify-content: center; padding: 80rpx 0;
}
.loading-text { font-size: 26rpx; color: #999; margin-top: 16rpx; }
.empty-state  { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 80rpx 0; }
</style>
