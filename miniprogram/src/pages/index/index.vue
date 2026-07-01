<template>
  <view class="page">
    <!-- Header -->
    <view class="home-header">
      <view class="home-header-left">
        <text class="home-title">AI 素材管家</text>
        <text class="home-sub">智能商品素材管理</text>
      </view>
      <view class="home-header-right" @click="goSettings">
        <text class="home-settings-icon">⚙️</text>
      </view>
    </view>

    <!-- Stats Cards -->
    <view class="stats-row">
      <view class="stat-card stat-card--total">
        <text class="stat-num">{{ stats.total }}</text>
        <text class="stat-label">总素材</text>
      </view>
      <view class="stat-card stat-card--active">
        <text class="stat-num">{{ stats.active }}</text>
        <text class="stat-label">在售中</text>
      </view>
      <view class="stat-card stat-card--pending">
        <text class="stat-num">{{ stats.pending }}</text>
        <text class="stat-label">待上架</text>
      </view>
      <view class="stat-card stat-card--archived">
        <text class="stat-num">{{ stats.archived }}</text>
        <text class="stat-label">已停售</text>
      </view>
    </view>

    <!-- Quota Card -->
    <view class="quota-card">
      <view class="quota-top">
        <view class="quota-title-row">
          <text class="quota-title">AI 额度</text>
          <text
            class="quota-role-badge"
            :class="quota.role === 'boss' ? 'quota-role--boss' : (quota.role === 'admin' ? 'quota-role--boss' : 'quota-role--employee')"
          >{{ quota.role === 'boss' ? 'Boss 版' : (quota.role === 'admin' ? '管理员版' : '员工版') }}</text>
        </view>
        <text class="quota-expiry">到期: {{ quota.expiryDate }}</text>
      </view>
      <view class="quota-progress-bar">
        <view class="quota-progress-fill" :style="{ width: quotaPercent + '%' }" />
      </view>
      <view class="quota-stats-row">
        <text class="quota-used">已用 {{ quota.total - quota.remaining }} / {{ quota.total }} 次</text>
        <text class="quota-remaining">剩余 {{ quota.remaining }} 次</text>
      </view>
      <view v-if="quotaPercent < 20" class="quota-warn-banner">
        <text class="quota-warn-text">⚠️ 额度不足，请联系管理员续费</text>
        <text class="quota-warn-btn" @click="handleQuotaContact">去联系</text>
      </view>
      <view v-else class="quota-tip">
        <text class="quota-tip-text">💡 每日限额自动重置</text>
      </view>
    </view>

    <!-- Quick Shortcuts -->
    <view class="section-title">快捷操作</view>
    <view class="shortcuts-grid">
      <view class="shortcut-btn" :class="{ 'shortcut-btn--disabled': quotaExhausted }" @click="quotaExhausted ? _warnQuotaExhausted() : handleChooseImage()">
        <text class="shortcut-icon">📷</text>
        <text class="shortcut-label">拍照录入</text>
      </view>
      <view class="shortcut-btn" :class="{ 'shortcut-btn--disabled': quotaExhausted }" @click="quotaExhausted ? _warnQuotaExhausted() : handleChooseFromAlbum()">
        <text class="shortcut-icon">🖼️</text>
        <text class="shortcut-label">相册选图</text>
      </view>
      <view class="shortcut-btn" :class="{ 'shortcut-btn--disabled': quotaExhausted }" @click="quotaExhausted ? _warnQuotaExhausted() : goBatchCapture()">
        <text class="shortcut-icon">📸</text>
        <text class="shortcut-label">批量拍照</text>
      </view>
      <view class="shortcut-btn" :class="{ 'shortcut-btn--disabled': quotaExhausted }" @click="quotaExhausted ? _warnQuotaExhausted() : (showVoiceInput = true)">
        <text class="shortcut-icon">🎤</text>
        <text class="shortcut-label">语音录入</text>
      </view>
      <view class="shortcut-btn" @click="onScanCode">
        <text class="shortcut-icon">🔍</text>
        <text class="shortcut-label">扫码入库</text>
      </view>
    </view>

    <!-- 第二行快捷 -->
    <view class="shortcuts-grid" style="margin-top: 12rpx;">
      <view class="shortcut-btn" @click="goKanban">
        <text class="shortcut-icon">📋</text>
        <text class="shortcut-label">看板管理</text>
      </view>
      <view class="shortcut-btn" :class="{ 'shortcut-btn--disabled': quotaExhausted }" @click="quotaExhausted ? _warnQuotaExhausted() : goPoster()">
        <text class="shortcut-icon">🎨</text>
        <text class="shortcut-label">生成海报</text>
      </view>
      <view class="shortcut-btn" @click="goDashboard">
        <text class="shortcut-icon">📊</text>
        <text class="shortcut-label">库存仪表板</text>
      </view>
      <view class="shortcut-btn" @click="goNineGrid">
        <text class="shortcut-icon">🔲</text>
        <text class="shortcut-label">九宫格</text>
      </view>
    </view>

    <!-- 语音录入弹层 -->
    <view v-if="showVoiceInput" class="voice-overlay" @click.self="showVoiceInput = false">
      <view class="voice-popup">
        <view class="voice-popup-close" @click="showVoiceInput = false">
          <text class="voice-popup-close-icon">×</text>
        </view>
        <text class="voice-popup-title">🎤 语音快速录入</text>
        <text class="voice-popup-hint">长按下方按钮说话，自动识别商品信息并入库</text>
        <view class="voice-center">
          <view
            class="voice-record-btn"
            :class="{
              'voice-record-btn--recording': isVoiceRecording,
              'voice-record-btn--processing': voiceProcessing,
            }"
            @touchstart.prevent="startVoiceRecording"
            @touchend.prevent="stopVoiceRecording"
            @touchcancel.prevent="cancelVoiceRecording"
          >
            <text class="voice-record-icon">{{ voiceProcessing ? '⏳' : (isVoiceRecording ? '🔴' : '🎤') }}</text>
            <text class="voice-record-label">{{ voiceProcessing ? '识别中...' : (isVoiceRecording ? '松开结束' : '按住说话') }}</text>
          </view>
        </view>
        <text v-if="voiceResultText" class="voice-result-display">{{ voiceResultText }}</text>
      </view>
    </view>

    <!-- 图片预览区 -->
    <view v-if="selectedImage" class="preview-wrap">
      <image :src="selectedImage" class="preview-img" mode="aspectFit" />
      <view v-if="recognizing" class="recognizing-mask">
        <text class="recognizing-spinner">⏳</text>
        <text class="recognizing-text">正在识别...</text>
      </view>
    </view>

    <!-- Recent Materials -->
    <view class="section-title" style="margin-top: 20px;">
      <text>最近录入</text>
      <text class="section-more" @click="goLibrary">查看全部 ›</text>
    </view>
    <view v-if="recentLoading" class="recent-loading">
      <text class="loading-spinner">⏳ 加载中...</text>
    </view>
    <view v-else-if="recentMaterials.length === 0" class="recent-empty">
      <text class="recent-empty-text">暂无素材，快去拍照录入吧 📸</text>
    </view>
    <scroll-view v-else scroll-x class="recent-scroll">
      <view class="recent-list">
        <view
          v-for="item in recentMaterials"
          :key="item._id || item.id"
          class="recent-card"
          @click="goLibrary"
        >
          <view class="recent-img-wrap">
            <image v-if="item.image_url" :src="item.image_url" class="recent-img" mode="aspectFill" />
            <view v-else class="recent-img-placeholder">
              <text class="recent-img-emoji">📦</text>
            </view>
          </view>
          <text class="recent-name">{{ item.name }}</text>
          <text class="recent-price">¥{{ Number(item.price || 0).toFixed(0) }}</text>
          <view class="recent-status-dot" :class="'dot-' + (item.status || 'pending')" />
        </view>
      </view>
    </scroll-view>

  </view>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, onUnmounted } from 'vue'
import { onShow, onPullDownRefresh, onShareAppMessage, onShareTimeline } from '@dcloudio/uni-app'
import { getMaterials, getUserQuota } from '@/utils/cloud.js'
import { recognizeProductFromCloud } from '@/utils/ocr-cloud.js'

const selectedImage = ref('')
const recognizing = ref(false)
const recentLoading = ref(false)
const recentMaterials = ref([])
const showVoiceInput = ref(false)

// ── Voice recording state ──────────────────────────────────────────────────────
const isVoiceRecording = ref(false)
const voiceProcessing = ref(false)
const voiceResultText = ref('')
let _recorderMgr = null
let _recTimer = null

const stats = reactive({ total: 0, active: 0, pending: 0, archived: 0 })

const quota = reactive({ remaining: 0, total: 0, expiryDate: '', role: '' })
const quotaPercent = computed(() => quota.total > 0 ? Math.round((quota.remaining / quota.total) * 100) : 0)
const quotaExhausted = computed(() => quota.remaining <= 0)

async function loadQuota() {
  try {
    const result = await getUserQuota()
    if (result) {
      quota.total      = result.quota_total  ?? result.total      ?? 1000
      quota.remaining  = result.remaining    ?? Math.max(0, (result.quota_total ?? 1000) - (result.quota_used ?? 0))
      quota.expiryDate = result.expiryDate   ?? ''
      quota.role       = result.role         ?? ''
    }
  } catch (e) {
    console.warn('[Index] loadQuota failed:', e)
    Object.assign(quota, { remaining: 850, total: 1000, expiryDate: '', role: '' })
  }
}

function handleQuotaContact() {
  uni.showToast({ title: '请联系管理员续费', icon: 'none', duration: 2000 })
}

function _warnQuotaExhausted() {
  uni.showToast({ title: '额度已用完，请联系管理员续费', icon: 'none', duration: 2500 })
}

async function loadStats() {
  recentLoading.value = true
  try {
    const list = await getMaterials()
    stats.total = list.length
    stats.active = list.filter(m => m.status === 'active').length
    stats.pending = list.filter(m => m.status === 'pending' || !m.status).length
    stats.archived = list.filter(m => m.status === 'archived').length
    recentMaterials.value = list.slice(0, 3)
  } catch (e) {
    console.error('[Index] loadStats error:', e)
  } finally {
    recentLoading.value = false
  }
}

function handleChooseImage() {
  chooseImage(['camera', 'album'])
}

function handleChooseFromAlbum() {
  chooseImage(['album'])
}

function chooseImage(sourceType) {
  uni.chooseImage({
    count: 1,
    sourceType,
    success: async (res) => {
      const imagePath = res.tempFilePaths[0]
      selectedImage.value = imagePath
      await runOCR(imagePath)
    },
    fail: (err) => {
      if (err.errMsg && err.errMsg.includes('auth deny')) {
        uni.showModal({
          title: '需要相机权限',
          content: '请在设置中开启相机/相册权限',
          confirmText: '去设置',
          success: (modalRes) => {
            if (modalRes.confirm) uni.openSetting()
          }
        })
      }
    }
  })
}

async function runOCR(imagePath) {
  recognizing.value = true
  uni.showLoading({ title: '正在识别...', mask: true })
  try {
    const result = await recognizeProductFromCloud(imagePath)
    uni.setStorageSync('ocr_temp_data', {
      name: result.name,
      price: result.price,
      tags: result.tags,
      imagePath: result.imagePath,
      brand: result.brand,
      spec: result.spec,
      barcode: result.barcode,
      custom_fields: result.custom_fields || [],
      raw_text: result.raw_text || '',
    })
    uni.hideLoading()
    recognizing.value = false
    uni.navigateTo({ url: '/pages/verify/index' })
  } catch (e) {
    console.error('[Index] OCR 识别失败:', e)
    uni.hideLoading()
    recognizing.value = false
    const is429 = e.code === 429 || (e.message && e.message.includes('429'))
    uni.showToast({
      title: is429 ? '请求过于频繁，请稍后重试' : '识别失败，请重试',
      icon: 'none',
      duration: is429 ? 3000 : 2000,
    })
  }
}

function goKanban() {
  uni.switchTab({ url: '/pages/kanban/index' })
}

function goPoster() {
  uni.switchTab({ url: '/pages/poster/index' })
}

function goLibrary() {
  uni.switchTab({ url: '/pages/library/index' })
}

function goSettings() {
  uni.navigateTo({ url: '/pages/settings/settings' })
}

function goBatchCapture() {
  uni.navigateTo({ url: '/pages/batch-capture/index' })
}

function goDashboard() {
  uni.navigateTo({ url: '/pages/dashboard/index' })
}

function goNineGrid() {
  uni.navigateTo({ url: '/pages/nine-grid/index' })
}

async function onScanCode() {
  try {
    const res = await uni.scanCode({
      scanType: ['barCode', 'qrCode'],
      autoDecodeCharset: true
    })

    const code = res.result
    uni.showLoading({ title: '查询商品...' })

    try {
      const { callProductService } = await import('@/utils/cloud.js')
      const products = await callProductService('listProducts', { barcode: code })

      uni.hideLoading()

      if (products && products.length > 0) {
        const product = products[0]
        uni.navigateTo({
          url: `/pages/verify/index?action=edit&id=${product._id || product.id}`
        })
      } else {
        uni.navigateTo({
          url: `/pages/verify/index?action=create&barcode=${code}`
        })
      }
    } catch (e) {
      uni.hideLoading()
      uni.navigateTo({
        url: `/pages/verify/index?action=create&barcode=${code}`
      })
    }
  } catch (e) {
    if (e.errMsg && !e.errMsg.includes('cancel')) {
      uni.showToast({ title: '扫码失败', icon: 'none' })
    }
  }
}

// ── Voice recording handlers ──────────────────────────────────────────────────

function _getRecMgr() {
  if (!_recorderMgr) {
    _recorderMgr = wx.getRecorderManager()
    _recorderMgr.onStart(() => {
      isVoiceRecording.value = true
      _recTimer = setInterval(() => {}, 1000)
    })
    _recorderMgr.onStop(async (res) => {
      clearInterval(_recTimer)
      isVoiceRecording.value = false
      if (res.tempFilePath) {
        voiceProcessing.value = true
        voiceResultText.value = ''
        try {
          const fs = wx.getFileSystemManager()
          const base64 = await new Promise((resolve) => {
            fs.readFile({
              filePath: res.tempFilePath,
              encoding: 'base64',
              success: (r) => resolve(r.data),
              fail: () => resolve(null),
            })
          })
          if (!base64) {
            uni.showToast({ title: '音频读取失败', icon: 'none' })
            voiceProcessing.value = false
            return
          }
    try {
          const cfRes = await uni.cloud.callFunction({
            name: 'ai-service',
            data: { action: 'voiceToText', data: { audioBase64: base64, format: 'mp3' } }
          })
          const result = cfRes.result || {}
          if (result.code === 0 && result.data) {
            const d = result.data
            voiceResultText.value = `名称：${d.name || d.text || ''}  价格：¥${d.price || '0'}  标签：` + (d.tags || []).join('、') || '无' + ""
            onVoiceConfirmed(d)
          } else {
            voiceResultText.value = '未识别到商品信息，请重试'
          }
        } catch (e) {
          console.error('[Voice] error:', e)
          voiceResultText.value = '语音识别失败，请重试'
          uni.showToast({ title: '语音识别失败', icon: 'none' })
        } finally {
          voiceProcessing.value = false
        }
    } catch (e) {
      console.error("[Kanban] voiceToText error:", e);
      uni.showToast({ title: "语音识别失败", icon: "none" });
      voiceProcessing.value = false;
    }
      }
    })
    _recorderMgr.onError((err) => {
      clearInterval(_recTimer)
      isVoiceRecording.value = false
      voiceProcessing.value = false
      console.error('[Voice] recorder error:', err)
      uni.showToast({ title: '录音失败，请重试', icon: 'none' })
    })
  }
  return _recorderMgr
}

function startVoiceRecording() {
  if (isVoiceRecording.value || voiceProcessing.value) return
  try {
    _getRecMgr().start({
      duration: 60000,
      sampleRate: 16000,
      numberOfChannels: 1,
      encodeBitRate: 48000,
      format: 'mp3',
    })
  } catch (e) {
    console.error('[Voice] start error:', e)
    uni.showToast({ title: '功能开发中', icon: 'none' })
  }
}

function stopVoiceRecording() {
  if (!isVoiceRecording.value) return
  try {
    clearInterval(_recTimer)
    _getRecMgr().stop()
  } catch (e) {
    console.error('[Voice] stop error:', e)
  }
}

function cancelVoiceRecording() {
  if (!isVoiceRecording.value) return
  clearInterval(_recTimer)
  isVoiceRecording.value = false
  try { _getRecMgr().stop() } catch (_) {}
}

function onVoiceConfirmed(data) {
  showVoiceInput.value = false
  loadStats()
}

onMounted(() => {
  loadStats()
  loadQuota()
  uni.$on('material_updated', loadStats)
})

onUnmounted(() => {
  uni.$off('material_updated', loadStats)
  clearInterval(_recTimer)
})

onShow(() => {
  loadStats()
})

onPullDownRefresh(async () => {
  await loadStats()
  uni.stopPullDownRefresh()
})


onShareAppMessage(() => {
  const userInfo = uni.getStorageSync('user_info')
  const userId = userInfo?.userId || userInfo?.id || ''
  return {
    title: 'AI 素材管家 - 中小商家的 AI 营销助手',
    path: `/pages/index/index?inviter=${userId}`,
    imageUrl: ''
  }
})

onShareTimeline(() => {
  return {
    title: 'AI 素材管家 - 一键生成营销文案、智能识别商品',
    query: ''
  }
})
</script>

<style scoped>
.page {
  min-height: 100vh;
  background: #f5f7fa;
  padding-bottom: 80px;
}

/* Header */
.home-header {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: 48rpx 32rpx 24rpx;
  background: linear-gradient(135deg, #1677ff 0%, #4096ff 100%);
}
.home-header-left {
  display: flex;
  flex-direction: column;
}
.home-title {
  font-size: 44rpx;
  font-weight: 800;
  color: #fff;
  letter-spacing: 1px;
}
.home-sub {
  font-size: 24rpx;
  color: rgba(255,255,255,0.8);
  margin-top: 4rpx;
}
.home-settings-icon {
  font-size: 44rpx;
}

/* Stats */
.stats-row {
  display: flex;
  flex-direction: row;
  gap: 16rpx;
  padding: 32rpx 24rpx 24rpx;
  background: linear-gradient(135deg, #1677ff 0%, #4096ff 100%);
}
.stat-card {
  flex: 1;
  background: rgba(255,255,255,0.15);
  backdrop-filter: blur(4rpx);
  border-radius: 16rpx;
  padding: 24rpx 12rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: 1rpx solid rgba(255,255,255,0.3);
  transition: transform 0.2s;
}
.stat-card:active {
  transform: scale(0.95);
}
.stat-num {
  font-size: 44rpx;
  font-weight: 800;
  color: #fff;
  line-height: 1.2;
  letter-spacing: 1rpx;
}
.stat-label {
  font-size: 22rpx;
  color: rgba(255,255,255,0.9);
  margin-top: 6rpx;
  font-weight: 500;
}

/* Section title */
.section-title {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  font-size: 34rpx;
  font-weight: 700;
  color: #111;
  padding: 36rpx 32rpx 20rpx;
  letter-spacing: 0.5rpx;
}
.section-more {
  font-size: 24rpx;
  color: #1677ff;
  font-weight: 400;
}

/* Shortcuts */
.shortcuts-grid {
  display: flex;
  flex-direction: row;
  gap: 16rpx;
  padding: 0 24rpx 8rpx;
}
.shortcut-btn {
  flex: 1;
  background: #fff;
  border-radius: 20rpx;
  padding: 28rpx 12rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10rpx;
  box-shadow: 0 4rpx 16rpx rgba(22,119,255,0.08);
  border: 1rpx solid #e8edf5;
}
.shortcut-btn:active {
  opacity: 0.75;
  background: #f0f5ff;
}
.shortcut-btn--disabled {
  opacity: 0.45;
  background: #f5f5f5;
}
.shortcut-icon {
  width: 64rpx;
  height: 64rpx;
  font-size: 48rpx;
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

.shortcut-icon image {
  width: 64rpx;
  height: 64rpx;
  display: block;
}

.shortcut-label {
  font-size: 22rpx;
  color: #333;
  font-weight: 600;
  text-align: center;
}

/* Preview */
.preview-wrap {
  position: relative;
  width: calc(100% - 48rpx);
  margin: 16rpx 24rpx;
  border-radius: 16rpx;
  overflow: hidden;
  background: #e0e0e0;
}
.preview-img {
  width: 100%;
  height: 360rpx;
  display: block;
}
.recognizing-mask {
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0,0,0,0.55);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}
.recognizing-text {
  color: #fff;
  font-size: 28rpx;
  margin-top: 16rpx;
}

/* Recent */
.recent-loading {
  display: flex;
  justify-content: center;
  padding: 32rpx;
}
.recent-empty {
  padding: 32rpx;
  text-align: center;
}
.recent-empty-text {
  font-size: 26rpx;
  color: #bbb;
}
.recent-scroll {
  width: 100%;
}
.recent-list {
  display: flex;
  flex-direction: row;
  gap: 16rpx;
  padding: 0 24rpx 24rpx;
  white-space: nowrap;
}
.recent-card {
  display: inline-flex;
  flex-direction: column;
  width: 220rpx;
  flex-shrink: 0;
  background: #fff;
  border-radius: 16rpx;
  overflow: hidden;
  box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.07);
  border: 1rpx solid #edf1f7;
  position: relative;
}
.recent-card:active {
  opacity: 0.8;
}
.recent-img-wrap {
  width: 100%;
  height: 180rpx;
  background: #f0f4ff;
  overflow: hidden;
}
.recent-img {
  width: 100%;
  height: 100%;
}
.recent-img-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #e0e7ff, #f0f4ff);
}
.recent-img-emoji {
  font-size: 60rpx;
}
.recent-name {
  font-size: 26rpx;
  font-weight: 600;
  color: #1a1a1a;
  padding: 10rpx 14rpx 2rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.recent-price {
  font-size: 24rpx;
  color: #e4393c;
  font-weight: 700;
  padding: 0 14rpx 10rpx;
}
.recent-status-dot {
  position: absolute;
  top: 10rpx;
  right: 10rpx;
  width: 14rpx;
  height: 14rpx;
  border-radius: 50%;
  border: 2rpx solid #fff;
}
.dot-active { background: #4CAF50; }
.dot-pending { background: #FF9800; }
.dot-archived { background: #9E9E9E; }

/* Voice popup */
.voice-overlay {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0,0,0,0.5);
  z-index: 999;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}
.voice-popup {
  width: 100%;
  background: #fff;
  border-radius: 32rpx 32rpx 0 0;
  padding: 32rpx 32rpx 64rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16rpx;
  position: relative;
}
.voice-popup-close {
  position: absolute;
  top: 24rpx;
  right: 24rpx;
  width: 56rpx;
  height: 56rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.voice-popup-close-icon {
  font-size: 36rpx;
  color: #999;
}
.voice-popup-title {
  font-size: 32rpx;
  font-weight: 700;
  color: #1a1a1a;
}
.voice-popup-hint {
  font-size: 24rpx;
  color: #888;
  text-align: center;
}
.voice-center {
  margin-top: 24rpx;
  margin-bottom: 12rpx;
}
.voice-record-btn {
  width: 180rpx;
  height: 180rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #e8f0ff, #d0e0ff);
  border: 4rpx solid #b0c4f0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8rpx;
  transition: all 0.15s;
}
.voice-record-btn:active {
  transform: scale(0.95);
}
.voice-record-btn--recording {
  background: linear-gradient(135deg, #ffe0e0, #ffb0b0);
  border-color: #ff6666;
  transform: scale(1.1);
}
.voice-record-btn--processing {
  background: linear-gradient(135deg, #fff5e0, #ffe0a0);
  border-color: #ffb300;
}
.voice-record-icon {
  font-size: 56rpx;
}
.voice-record-label {
  font-size: 22rpx;
  color: #444;
  font-weight: 600;
  text-align: center;
}
.voice-result-display {
  font-size: 24rpx;
  color: #333;
  background: #f0f7ff;
  border-radius: 12rpx;
  padding: 16rpx 20rpx;
  text-align: center;
  width: 90%;
  line-height: 1.6;
}
.recognizing-spinner {
  font-size: 56rpx;
}
.loading-spinner {
  font-size: 26rpx;
  color: #888;
}

/* Quota Card */
.quota-card {
  margin: 24rpx 24rpx 0;
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.07);
}
.quota-top {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20rpx;
}
.quota-title-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 12rpx;
}
.quota-title {
  font-size: 30rpx;
  font-weight: 700;
  color: #1a1a1a;
}
.quota-role-badge {
  font-size: 20rpx;
  font-weight: 600;
  padding: 4rpx 14rpx;
  border-radius: 8rpx;
}
.quota-role--boss {
  background: #fff7e0;
  color: #d4a017;
  border: 1rpx solid #faad14;
}
.quota-role--employee {
  background: #f0f0f0;
  color: #888;
  border: 1rpx solid #d9d9d9;
}
.quota-expiry {
  font-size: 22rpx;
  color: #999;
}
.quota-progress-bar {
  height: 16rpx;
  background: #f0f0f0;
  border-radius: 8rpx;
  overflow: hidden;
  margin-bottom: 12rpx;
}
.quota-progress-fill {
  height: 100%;
  background: #1677ff;
  border-radius: 8rpx;
  transition: width 0.3s;
}
.quota-stats-row {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16rpx;
}
.quota-used {
  font-size: 22rpx;
  color: #999;
}
.quota-remaining {
  font-size: 24rpx;
  color: #1a1a1a;
  font-weight: 700;
}
.quota-warn-banner {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  background: #fff2f0;
  border: 1rpx solid #ffccc7;
  border-radius: 10rpx;
  padding: 14rpx 18rpx;
}
.quota-warn-text {
  font-size: 22rpx;
  color: #ff4d4f;
  font-weight: 500;
}
.quota-warn-btn {
  font-size: 22rpx;
  color: #fff;
  background: #ff4d4f;
  border-radius: 8rpx;
  padding: 6rpx 20rpx;
  font-weight: 600;
}
.quota-warn-btn:active {
  opacity: 0.7;
}
.quota-tip {
  padding: 8rpx 0 0;
}
.quota-tip-text {
  font-size: 22rpx;
  color: #999;
}
</style>
