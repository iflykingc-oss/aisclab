<template>
  <view class="pub-page">
    <u-navbar title="发布资源" :autoBack="true" />

    <view v-if="loadingProduct" class="product-loading">
      <u-loading-icon text="加载商品中..." />
    </view>
    <view v-else-if="product" class="product-card">
      <view class="product-card-row">
        <view class="product-card-info">
          <text class="product-name">{{ product.name }}</text>
          <text class="product-price">{{ Number(product.price || 0).toFixed(2) }}</text>
        </view>
        <view class="product-tags">
          <text
            v-for="tag in (product.tags || []).slice(0, 3)"
            :key="tag"
            class="product-tag"
          >{{ tag }}</text>
        </view>
      </view>
    </view>
    <view v-else class="product-empty">
      <u-empty text="暂无产品，请先选择产品" icon="list" />
    </view>

    <view class="section-card">
      <text class="section-title">选择语气风格</text>
      <view class="tone-list">
        <view
          v-for="opt in TONE_OPTIONS"
          :key="opt.value"
          class="tone-chip"
          :class="{ 'tone-chip--active': tone === opt.value }"
          @click="onToneChange(opt.value)"
        >{{ opt.label }}</view>
      </view>
    </view>

    <view class="section-card">
      <text class="section-title">选择发布平台</text>
      <scroll-view scroll-x class="platform-scroll">
        <view class="platform-tab-list">
          <view
            v-for="p in PLATFORMS"
            :key="p.key"
            class="platform-tab"
            :class="{ 'platform-tab--active': activePlatform === p.key }"
            @click="onPlatformChange(p.key)"
          >
            <text class="platform-icon">{{ p.icon }}</text>
            <text class="platform-name">{{ p.label }}</text>
          </view>
        </view>
      </scroll-view>
    </view>

    <view v-if="generatedCopy" class="copy-card">
      <view class="copy-card-header">
        <text class="copy-card-title">{{ currentPlatform.icon }} {{ currentPlatform.label }} 文案</text>
        <view class="copy-card-actions">
          <view class="copy-btn" @click="onRefresh">
            <text class="copy-btn-label">换一版</text>
          </view>
          <view class="copy-btn copy-btn--primary" @click="onCopy">
            <text class="copy-btn-label">复制文案</text>
          </view>
        </view>
      </view>
      <view class="copy-body">
        <view v-if="formattedCopy.title" class="copy-section copy-section--title">
          <text class="copy-section-label">标题</text>
          <text class="copy-section-text copy-section-text--title selectable">{{ formattedCopy.title }}</text>
        </view>
        <view class="copy-section">
          <text class="copy-section-label">开场钩子</text>
          <text class="copy-section-text selectable">{{ generatedCopy.hook }}</text>
        </view>
        <view class="copy-section">
          <text class="copy-section-label">产品知识点</text>
          <text class="copy-section-text selectable">{{ generatedCopy.knowledge }}</text>
        </view>
        <view class="copy-section">
          <text class="copy-section-label">情感共鸣</text>
          <text class="copy-section-text selectable">{{ generatedCopy.resonance }}</text>
        </view>
        <view v-if="formattedCopy.hashtags" class="copy-section">
          <text class="copy-section-label">话题标签</text>
          <text class="copy-section-text copy-section-text--tags selectable">{{ formattedCopy.hashtags }}</text>
        </view>
        <view class="copy-preview">
          <text class="copy-preview-label">完整预览</text>
          <text class="copy-preview-text selectable">{{ formattedCopy.full }}</text>
        </view>
      </view>
    </view>

    <view v-else-if="product && generating" class="copy-skeleton">
      <u-loading-icon text="正在生成文案..." />
    </view>

    <view v-else-if="product && !generatedCopy && !generating" class="copy-skeleton">
      <u-empty text="暂未生成文案，请点击语气风格开始生成" icon="list" />
    </view>

    <view v-if="product && generatedCopy" class="section-card section-card--options">
      <text class="section-title">文案选项</text>
      <view class="option-row">
        <view class="option-info">
          <text class="option-label">显示价格</text>
          <text class="option-desc">在文案中展示产品价格信息</text>
        </view>
        <u-switch v-model="opts.showPrice" size="22" active-color="#1677ff" />
      </view>
      <view class="option-row">
        <view class="option-info">
          <text class="option-label">显示话题标签</text>
          <text class="option-desc">为小红书/抖音自动添加话题标签</text>
        </view>
        <u-switch v-model="opts.showHashtags" size="22" active-color="#1677ff" />
      </view>
      <view class="option-row">
        <view class="option-info">
          <text class="option-label">显示行动召唤</text>
          <text class="option-desc">在文案末尾添加引导用户行动的语句</text>
        </view>
        <u-switch v-model="opts.showCta" size="22" active-color="#1677ff" />
      </view>
    </view>

    <view v-if="product && generatedCopy" class="footer-bar">
      <u-button type="default" size="normal" class="footer-btn" @click="onCopyAllPlatforms">
        复制全平台文案
      </u-button>
      <u-button type="primary" size="normal" class="footer-btn" @click="onCopy">
        复制当前文案
      </u-button>
    </view>

    <u-toast ref="toastRef" />
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { generateCopywriting, TONE_OPTIONS } from '@/utils/hkr-engine.js'
import { getMaterials } from '@/utils/cloud.js'

const PLATFORMS = [
  { key: 'moments', label: '朋友圈', icon: '💬', hashtagStyle: false },
  { key: 'xiaohongshu', label: '小红书', icon: '📕', hashtagStyle: true },
  { key: 'douyin', label: '抖音', icon: '🎵', hashtagStyle: true },
  { key: 'wechat_group', label: '微信群', icon: '👥', hashtagStyle: false },
]

const toastRef = ref(null)
const product = ref<any>(null)
const tone = ref('enthusiastic')
const activePlatform = ref('moments')
const generating = ref(false)
const loading = ref(false)
const loadingProduct = ref(false)
const generatedCopy = ref(null)
const opts = ref({
  showPrice: true,
  showHashtags: true,
  showCta: true,
})

const currentPlatform = computed(
  () => PLATFORMS.find(p => p.key === activePlatform.value) || PLATFORMS[0]
)

const formattedCopy = computed(() => {
  if (!generatedCopy.value || !product.value) return null

  const { hook, knowledge, resonance } = generatedCopy.value
  const pf = activePlatform.value
  const p = product.value

  const ctaLine = opts.value.showCta ? '\n👉 点击链接立即购买，数量有限！' : ''
  const priceLine = opts.value.showPrice
    ? '\n💰 活动价：¥' + Number(p.price || 0).toFixed(2)
    : ''

  let hashtags = ''
  if (opts.value.showHashtags && currentPlatform.value.hashtagStyle) {
    const baseTags = ['好物推荐', '种草', '生活好物']
    const prodTags = (p.tags || []).slice(0, 2)
    hashtags = [...prodTags, ...baseTags].map(t => '#' + t).join(' ')
  }

  let title = ''
  let full = ''

  if (pf === 'moments') {
    full = hook + '\n\n' + knowledge + priceLine + '\n\n' + resonance + ctaLine
  } else if (pf === 'xiaohongshu') {
    title = hook
    full = hook + '\n\n' + knowledge + priceLine + '\n\n' + resonance + ctaLine + (hashtags ? '\n\n' + hashtags : '')
  } else if (pf === 'douyin') {
    full = hook + '\n\n' + knowledge + priceLine + '\n\n' + resonance + ctaLine + (hashtags ? '\n\n' + hashtags : '')
  } else if (pf === 'wechat_group') {
    full = hook + '\n\n' + knowledge + priceLine + '\n\n' + resonance + ctaLine
  }

  return { title, full, hashtags }
})

function generateCopy() {
  if (!product.value) return
  generating.value = true
  try {
    const result = generateCopywriting(product.value, { tone: tone.value, useAI: false })
    generatedCopy.value = result
  } catch (e) {
    console.error('[Publish] generateCopywriting error:', e)
    uni.showToast({ title: '文案生成失败，请重试', icon: 'none' })
  } finally {
    generating.value = false
    loading.value = false
  }
}

function onToneChange(val) {
  tone.value = val
  generateCopy()
}

function onPlatformChange(key) {
  activePlatform.value = key
}

function onRefresh() {
  if (!product.value) return
  const tones = TONE_OPTIONS.map(t => t.value)
  const currentIdx = tones.indexOf(tone.value)
  const nextIdx = (currentIdx + 1) % tones.length
  tone.value = tones[nextIdx]
  generateCopy()
}

function onCopy() {
  if (!formattedCopy.value?.full) return
  uni.setClipboardData({
    data: formattedCopy.value.full,
    success() {
      uni.showToast({ title: '文案已复制到剪贴板', icon: 'success', duration: 1500 })
    },
    fail() {
      uni.showToast({ title: '复制失败，请手动复制', icon: 'none' })
    },
  })
}

function onCopyAllPlatforms() {
  if (!product.value || !generatedCopy.value) return

  const allCopy = PLATFORMS.map(p => {
    const { hook, knowledge, resonance } = generatedCopy.value
    const priceLine = opts.value.showPrice
      ? '\n💰 活动价：¥' + Number(product.value.price || 0).toFixed(2)
      : ''
    const ctaLine = opts.value.showCta ? '\n👉 点击链接立即购买，数量有限！' : ''
    let hashtagsLine = ''
    if (opts.value.showHashtags && p.hashtagStyle) {
      const baseTags = ['好物推荐', '种草', '生活好物']
      const prodTags = (product.value.tags || []).slice(0, 2)
      hashtagsLine = '\n\n' + [...prodTags, ...baseTags].map(t => '#' + t).join(' ')
    }
    return '【' + p.icon + ' ' + p.label + '】\n' + hook + '\n\n' + knowledge + priceLine + '\n\n' + resonance + ctaLine + hashtagsLine
  }).join('\n\n' + '—'.repeat(20) + '\n\n')

  uni.setClipboardData({
    data: allCopy,
    success() {
      uni.showToast({ title: '全平台文案已复制', icon: 'success', duration: 2000 })
    },
    fail() {
      uni.showToast({ title: '复制失败，请重试', icon: 'none' })
    },
  })
}

let _loadId = null


async function loadProduct(id) {
  if (!id) return
  loadingProduct.value = true
  try {
    const res = await uni.cloud.callFunction('product-service', {
      action: 'getProduct',
      data: { id }
    })
    if (res && res.data) {
      product.value = { ...res.data }
    }
  } catch (e) {
    console.error('[publish-resource] loadProduct failed:', e)
    uni.showToast({ title: '加载商品失败', icon: 'none' })
  } finally {
    loadingProduct.value = false
  }
}

onLoad((query) => {
  _loadId = query?.id || null
})

onMounted(async () => {
  await loadProduct(_loadId)
  if (product.value) {
    generateCopy()
  }
})

onShow(async () => {
  await loadProduct(_loadId)
  if (product.value && !generatedCopy.value) {
    generateCopy()
  }
})

watch(product, (newVal) => {
  if (newVal) generateCopy()
})
</script>

<style scoped>
.pub-page {
  min-height: 100vh;
  background: #f5f7fa;
  padding-bottom: 240rpx;
}
.product-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 80rpx 0;
}
.product-card {
  margin: 24rpx 32rpx 0;
  background: #ffffff;
  border-radius: 28rpx;
  padding: 28rpx 32rpx;
  box-shadow: 0 4rpx 20rpx rgba(22, 119, 255, 0.08);
  border: 2rpx solid #e6f0ff;
}
.product-card-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 20rpx;
}
.product-card-info {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
  flex: 1;
  overflow: hidden;
}
.product-name {
  font-size: 32rpx;
  font-weight: 700;
  color: #1a1a1a;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.product-price {
  font-size: 30rpx;
  font-weight: 700;
  color: #e4393c;
}
.product-tags {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 8rpx;
  justify-content: flex-end;
}
.product-tag {
  font-size: 20rpx;
  color: #1677ff;
  background: #e6f0ff;
  border-radius: 8rpx;
  padding: 4rpx 12rpx;
}
.product-empty { margin: 48rpx 32rpx; }
.section-card {
  margin: 24rpx 32rpx 0;
  background: #ffffff;
  border-radius: 28rpx;
  padding: 28rpx 32rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.05);
}
.section-card--options { padding-bottom: 16rpx; }
.section-title {
  font-size: 28rpx;
  font-weight: 700;
  color: #1a1a1a;
  display: block;
  margin-bottom: 24rpx;
}
.tone-list { display: flex; flex-direction: row; gap: 20rpx; flex-wrap: wrap; }
.tone-chip {
  padding: 14rpx 36rpx;
  border-radius: 999rpx;
  font-size: 26rpx;
  font-weight: 500;
  color: #595959;
  background: #f0f2f5;
  border: 2rpx solid transparent;
  transition: all 0.15s;
}
.tone-chip:active { opacity: 0.75; }
.tone-chip--active { background: #1677ff; color: #ffffff; font-weight: 600; }
.platform-scroll { margin: 0 -4rpx; }
.platform-tab-list {
  display: flex;
  flex-direction: row;
  gap: 20rpx;
  padding: 4rpx 4rpx 8rpx;
  white-space: nowrap;
}
.platform-tab {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8rpx;
  padding: 20rpx 28rpx;
  border-radius: 24rpx;
  background: #f5f7fa;
  border: 3rpx solid transparent;
  min-width: 128rpx;
  transition: all 0.15s;
}
.platform-tab:active { opacity: 0.75; }
.platform-tab--active { background: #e6f4ff; border-color: #1677ff; }
.platform-icon { font-size: 44rpx; line-height: 1; }
.platform-name { font-size: 22rpx; font-weight: 600; color: #595959; }
.platform-tab--active .platform-name { color: #1677ff; }
.copy-card {
  margin: 24rpx 32rpx 0;
  background: #ffffff;
  border-radius: 28rpx;
  padding: 28rpx 32rpx;
  box-shadow: 0 4rpx 20rpx rgba(22, 119, 255, 0.07);
  border: 2rpx solid #e6f4ff;
}
.copy-card-header {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 28rpx;
}
.copy-card-title { font-size: 28rpx; font-weight: 700; color: #1677ff; }
.copy-card-actions { display: flex; flex-direction: row; gap: 16rpx; }
.copy-btn {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 6rpx;
  padding: 10rpx 22rpx;
  border-radius: 16rpx;
  background: #f0f2f5;
  border: 2rpx solid #e0e6ef;
}
.copy-btn:active { opacity: 0.75; }
.copy-btn--primary { background: #1677ff; border-color: #1677ff; }
.copy-btn--primary .copy-btn-label { color: #ffffff; }
.copy-btn-label { font-size: 24rpx; font-weight: 600; color: #595959; }
.copy-body { display: flex; flex-direction: column; gap: 20rpx; }
.copy-section { background: #f8fbff; border-radius: 20rpx; padding: 20rpx 24rpx; }
.copy-section--title { background: #fffbe6; border: 2rpx solid #ffe58f; }
.copy-section-label { font-size: 22rpx; font-weight: 600; color: #8c8c8c; display: block; margin-bottom: 10rpx; }
.copy-section-text { font-size: 26rpx; color: #1a1a1a; line-height: 1.65; }
.copy-section-text--title { font-size: 28rpx; font-weight: 600; color: #333; }
.copy-section-text--tags { color: #1677ff; font-size: 24rpx; }
.copy-preview {
  background: #f0f5ff;
  border-radius: 20rpx;
  padding: 24rpx 28rpx;
  border: 2rpx solid #d6e8ff;
  margin-top: 8rpx;
}
.copy-preview-label { font-size: 22rpx; font-weight: 700; color: #1677ff; display: block; margin-bottom: 16rpx; }
.copy-preview-text { font-size: 24rpx; color: #333; line-height: 1.75; white-space: pre-line; }
.copy-skeleton {
  margin: 40rpx 32rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 80rpx;
  background: #fff;
  border-radius: 28rpx;
}
.option-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: 20rpx 0;
  border-bottom: 2rpx solid #f5f5f5;
}
.option-row:last-child { border-bottom: none; padding-bottom: 8rpx; }
.option-info { display: flex; flex-direction: column; gap: 4rpx; flex: 1; padding-right: 20rpx; }
.option-label { font-size: 28rpx; font-weight: 500; color: #1a1a1a; }
.option-desc { font-size: 22rpx; color: #aaa; }
.footer-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  display: flex;
  flex-direction: row;
  gap: 24rpx;
  padding: 24rpx 32rpx;
  padding-bottom: calc(24rpx + env(safe-area-inset-bottom));
  background: #ffffff;
  box-shadow: 0 -4rpx 24rpx rgba(0, 0, 0, 0.08);
}
.footer-btn { flex: 1; }
.selectable { user-select: text; }
</style>
