<template>
  <view class="page">
    <u-navbar title="九宫格" :autoBack="true" />

    <view class="section-title">图片选择</view>
    <view class="grid-picker">
      <view v-if="!selectedImages || selectedImages.length === 0" class="empty-tip">
        <text class="empty-text">请选择图片</text>
      </view>
      <view
        v-for="(item, idx) in slots"
        :key="idx"
        class="grid-thumb"
        @longpress="removeSlot(idx)"
      >
        <image :src="item.src" class="thumb-img" mode="aspectFill" />
        <view class="thumb-del" @click.stop="removeSlot(idx)">×</view>
        <view v-if="item.name" class="thumb-label">
          <text class="thumb-name">{{ item.name }}</text>
          <text v-if="item.price" class="thumb-price">¥{{ item.price }}</text>
        </view>
      </view>
      <view
        v-if="slots.length < 9"
        class="grid-thumb grid-thumb--add"
        @click="addImages"
      >
        <text class="add-icon">+</text>
        <text class="add-label">添加</text>
      </view>
    </view>

    <view class="settings-card">
      <view class="settings-row">
        <text class="settings-label">水印</text>
        <input
          class="settings-input"
          v-model="watermarkText"
          placeholder="输入水印文字"
          maxlength="20"
        />
      </view>
      <view class="settings-row">
        <text class="settings-label">显示标签</text>
        <switch :checked="showLabel" @change="e => showLabel = e.detail.value" color="#1677ff" />
      </view>
      <view class="settings-row">
        <text class="settings-label">边框</text>
        <view class="color-picker">
          <view
            v-for="c in borderColors"
            :key="c.val"
            class="color-dot"
            :class="{ 'color-dot--active': borderColor === c.val }"
            :style="{ background: c.val }"
            @click="borderColor = c.val"
          />
        </view>
      </view>
      <view class="settings-row">
        <text class="settings-label">间距</text>
        <view class="gap-btns">
          <view
            v-for="g in [0, 4, 8]"
            :key="g"
            class="gap-btn"
            :class="{ 'gap-btn--active': gridGap === g }"
            @click="gridGap = g"
          >{{ g === 0 ? '无' : g + 'px' }}</view>
        </view>
      </view>
    </view>

    <view class="preview-section">
      <text class="section-title-inline">预览</text>
      <canvas
        type="2d"
        id="nineGridCanvas"
        class="canvas-preview"
        :style="{ width: canvasSize + 'px', height: canvasSize + 'px' }"
      />
    </view>

    <view class="footer-btns">
      <u-button type="info" plain @click="renderPreview" :loading="rendering">预览效果</u-button>
      <u-button type="primary" @click="saveImage" :loading="saving">保存图片</u-button>
      <u-button type="success" plain @click="shareImage" :disabled="saving || rendering">分享</u-button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted, getCurrentInstance } from 'vue'

const slots        = ref([])   // [{ src, name, price }]
const watermarkText = ref('')
const borderColor  = ref('#ffffff')
const gridGap      = ref(4)
const showLabel    = ref(true)
const rendering    = ref(false)
const saving       = ref(false)
const canvasSize   = ref(340)

const borderColors = [
  { val: '#ffffff' }, { val: '#000000' }, { val: '#1677ff' },
  { val: '#f5222d' }, { val: '#faad14' },
]

let _canvasNode = null
const instance  = getCurrentInstance()

function loadFromSelection() {
  try {
    const raw = uni.getStorageSync('poster_selection')
    if (!raw) return
    const items = Array.isArray(raw) ? raw : (raw && raw.name ? [raw] : [])
    if (!items.length) return
    slots.value = items.slice(0, 9).map(item => ({
      src: item.image_url || '',
      name: item.name || '',
      price: item.price != null ? String(item.price) : '',
    })).filter(s => s.src)
    if (slots.value.length) {
      watermarkText.value = uni.getStorageSync('shop_name') || ''
    }
  } catch (e) { /* ignore */ }
}

function addImages() {
  const remaining = 9 - slots.value.length
  uni.chooseImage({
    count: remaining,
    sourceType: ['album', 'camera'],
    success(res) {
      const newSlots = res.tempFilePaths.map(src => ({ src, name: '', price: '' }))
      slots.value = [...slots.value, ...newSlots].slice(0, 9)
    },
    fail() {}
  })
}

function removeSlot(idx) {
  slots.value.splice(idx, 1)
}

function renderPreview() {
  if (slots.value.length === 0) {
    uni.showToast({ title: '请先添加图片', icon: 'none' })
    return
  }
  rendering.value = true
  const sysInfo = uni.getSystemInfoSync()
  const screenW = sysInfo.windowWidth || 375
  canvasSize.value = Math.min(screenW - 32, 360)

  setTimeout(() => {
    _drawCanvas().finally(() => { rendering.value = false })
  }, 100)
}

async function _drawCanvas() {
  return new Promise((resolve, reject) => {
    const query = uni.createSelectorQuery().in(instance?.proxy ?? instance)
    query.select('#nineGridCanvas').fields({ node: true, size: true }).exec(async (res) => {
      try {
        const node = res[0]
        if (!node || !node.node) throw new Error('canvas node not found')
        const canvas = node.node
        _canvasNode = canvas

        const dpr  = (uni.getSystemInfoSync().pixelRatio || 2)
        const size = canvasSize.value
        canvas.width  = size * dpr
        canvas.height = size * dpr
        const ctx = canvas.getContext('2d')
        ctx.scale(dpr, dpr)

        const n    = Math.min(slots.value.length, 9)
        const cols = n <= 1 ? 1 : n <= 4 ? 2 : 3
        const rows = Math.ceil(n / cols)
        const gap  = gridGap.value
        const cellW = (size - gap * (cols + 1)) / cols
        const cellH = (size - gap * (rows + 1)) / rows

        ctx.fillStyle = borderColor.value
        ctx.fillRect(0, 0, size, size)

        for (let i = 0; i < n; i++) {
          const col = i % cols
          const row = Math.floor(i / cols)
          const x   = gap + col * (cellW + gap)
          const y   = gap + row * (cellH + gap)
          const slot = slots.value[i]

          if (slot.src) {
            await new Promise((imgRes) => {
              const img = canvas.createImage()
              img.onload = () => {
                const ia = img.width / img.height
                const ca = cellW / cellH
                let sx, sy, sw, sh
                if (ia > ca) {
                  sh = img.height; sw = sh * ca
                  sx = (img.width - sw) / 2; sy = 0
                } else {
                  sw = img.width; sh = sw / ca
                  sx = 0; sy = (img.height - sh) / 2
                }
                ctx.drawImage(img, sx, sy, sw, sh, x, y, cellW, cellH)
                imgRes()
              }
              img.onerror = () => {
                ctx.fillStyle = '#cccccc'
                ctx.fillRect(x, y, cellW, cellH)
                imgRes()
              }
              img.src = slot.src
            })
          } else {
            ctx.fillStyle = '#e0e0e0'
            ctx.fillRect(x, y, cellW, cellH)
          }

          if (showLabel.value && (slot.name || slot.price)) {
            const barH = Math.round(cellH * 0.28)
            const barY = y + cellH - barH
            ctx.fillStyle = 'rgba(0,0,0,0.52)'
            ctx.fillRect(x, barY, cellW, barH)

            const fontSize = Math.max(10, Math.round(cellH * 0.085))
            ctx.fillStyle = '#ffffff'
            ctx.textBaseline = 'middle'
            ctx.textAlign = 'left'

            if (slot.name && slot.price) {
              ctx.font = 'bold ' + fontSize + 'px sans-serif'
              ctx.fillText(
                _truncate(ctx, slot.name, cellW - 8 - ctx.measureText('¥' + slot.price).width - 4),
                x + 4, barY + barH * 0.35
              )
              ctx.fillStyle = '#ffcc00'
              ctx.font = `bold ${Math.round(fontSize * 1.1)}px sans-serif`
              ctx.textAlign = 'right'
              ctx.fillText('¥' + slot.price, x + cellW - 4, barY + barH * 0.72)
            } else if (slot.name) {
              ctx.font = 'bold ' + fontSize + 'px sans-serif'
              ctx.textAlign = 'center'
              ctx.fillText(_truncate(ctx, slot.name, cellW - 8), x + cellW / 2, barY + barH / 2)
            } else if (slot.price) {
              ctx.fillStyle = '#ffcc00'
              ctx.font = `bold ${Math.round(fontSize * 1.15)}px sans-serif`
              ctx.textAlign = 'center'
              ctx.fillText('¥' + slot.price, x + cellW / 2, barY + barH / 2)
            }
          }
        }

        if (watermarkText.value.trim()) {
          const wmFontSize = Math.round(size * 0.038)
          ctx.font = 'bold ' + wmFontSize + 'px sans-serif'
          ctx.fillStyle = 'rgba(255,255,255,0.88)'
          ctx.textAlign = 'right'
          ctx.textBaseline = 'bottom'
          ctx.shadowColor = 'rgba(0,0,0,0.55)'
          ctx.shadowBlur = 5
          ctx.fillText(watermarkText.value.trim(), size - gap - 6, size - gap - 6)
          ctx.shadowBlur = 0
        }

        resolve()
      } catch (e) {
        console.error('[NineGrid] draw error:', e)
        reject(e)
      }
    })
  })
}

function _truncate(ctx, text, maxW) {
  if (ctx.measureText(text).width <= maxW) return text
  let t = text
  while (t.length > 1 && ctx.measureText(t + '...').width > maxW) t = t.slice(0, -1)
  return t + '...'
}

async function shareImage() {
  uni.showActionSheet({
    itemList: ['保存图片到相册', '取消'],
    success: (res) => {
      if (res.tapIndex === 0) {
        saveImage()
      }
    }
  })
}

async function saveImage() {
  if (slots.value.length === 0) {
    uni.showToast({ title: '请先添加图片', icon: 'none' })
    return
  }
  saving.value = true
  try {
    await _drawCanvas()

    if (!_canvasNode) {
    uni.showToast({ title: '画布未找到', icon: 'none' })
      return
    }

    uni.canvasToTempFilePath({
      canvas: _canvasNode,
      fileType: 'jpg',
      quality: 0.92,
      success(res) {
        uni.saveImageToPhotosAlbum({
          filePath: res.tempFilePath,
          success() {
            uni.showToast({ title: '已保存到相册', icon: 'success' })
          },
          fail(err) {
            if (err.errMsg && (err.errMsg.includes('auth') || err.errMsg.includes('deny'))) {
              uni.showModal({
                title: '权限申请',
                content: '请授权访问相册',
                showCancel: false,
                confirmText: '知道了',
              })
            }
          },
        })
      },
      fail(err) {
        uni.hideLoading()
        console.error('[NineGrid] canvasToTempFilePath fail:', err)
        uni.showToast({ title: '保存失败', icon: 'none' })
      },
    })
  } catch (e) {
    uni.hideLoading()
    console.error('[NineGrid] shareImage error:', e)
    uni.showToast({ title: '分享失败', icon: 'none' })
  }
}

onMounted(() => {
  loadFromSelection()
  if (slots.value.length > 0) {
    renderPreview()
  }
})
</script>

<style scoped>
.page {
  min-height: 100vh;
  background: #f5f7fa;
  padding-bottom: 200rpx;
}
.section-title {
  font-size: 28rpx;
  font-weight: 700;
  color: #1a1a1a;
  padding: 24rpx 32rpx 12rpx;
}
.section-title-inline {
  font-size: 28rpx;
  font-weight: 700;
  color: #1a1a1a;
  display: block;
  padding: 0 0 12rpx;
}
.grid-picker {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
  padding: 0 24rpx 24rpx;
}
.grid-thumb {
  width: 200rpx;
  height: 200rpx;
  border-radius: 12rpx;
  overflow: hidden;
  position: relative;
  background: #e8edf5;
  flex-shrink: 0;
}
.thumb-img { width: 100%; height: 100%; }
.thumb-del {
  position: absolute;
  top: 6rpx;
  right: 6rpx;
  width: 36rpx;
  height: 36rpx;
  background: rgba(0,0,0,0.5);
  color: #fff;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22rpx;
  line-height: 1;
  z-index: 2;
}
.thumb-label {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: rgba(0,0,0,0.52);
  padding: 6rpx 8rpx;
  display: flex;
  flex-direction: column;
  gap: 2rpx;
}
.thumb-name { font-size: 20rpx; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.thumb-price { font-size: 22rpx; color: #ffcc00; font-weight: 700; }
.grid-thumb--add {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: 2rpx dashed #c0c8d8;
  background: #f5f7fa;
  gap: 8rpx;
}
.add-icon { font-size: 52rpx; color: #1677ff; line-height: 1; }
.add-label { font-size: 22rpx; color: #888; }
.settings-card {
  background: #fff;
  border-radius: 16rpx;
  margin: 0 24rpx 24rpx;
  padding: 8rpx 24rpx;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.06);
}
.settings-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  padding: 20rpx 0;
  border-bottom: 1rpx solid #f0f0f0;
  gap: 16rpx;
}
.settings-row:last-child { border-bottom: none; }
.settings-label { width: 140rpx; font-size: 26rpx; color: #555; flex-shrink: 0; }
.settings-input { flex: 1; font-size: 26rpx; color: #1a1a1a; }
.color-picker { display: flex; flex-direction: row; gap: 16rpx; flex-wrap: wrap; }
.color-dot { width: 44rpx; height: 44rpx; border-radius: 50%; border: 3rpx solid #ddd; }
.color-dot--active { border: 4rpx solid #1677ff; box-shadow: 0 0 0 2rpx rgba(22,119,255,0.3); }
.gap-btns { display: flex; flex-direction: row; gap: 12rpx; }
.gap-btn {
  padding: 8rpx 20rpx;
  border-radius: 999rpx;
  border: 1rpx solid #d0d8e8;
  font-size: 22rpx;
  color: #666;
  background: #f5f7fa;
}
.gap-btn--active { background: #e6f0ff; border-color: #1677ff; color: #1677ff; font-weight: 700; }
.preview-section { padding: 0 24rpx 24rpx; }
.canvas-preview {
  display: block;
  border-radius: 12rpx;
  overflow: hidden;
  background: #eee;
  border: 1rpx solid #dde2ee;
}
.footer-btns {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  display: flex;
  flex-direction: row;
  gap: 16rpx;
  padding: 16rpx 24rpx;
  padding-bottom: calc(16rpx + env(safe-area-inset-bottom));
  background: #fff;
  box-shadow: 0 -2rpx 12rpx rgba(0,0,0,0.08);
}
.empty-tip {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 80rpx 0;
}
.empty-text {
  font-size: 28rpx;
  color: #999;
}
</style>
