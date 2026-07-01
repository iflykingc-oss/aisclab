<template>
  <view class="template-market-page">
    <!-- 搜索栏 -->
    <view class="search-bar">
      <u-search
        v-model="searchText"
        placeholder="搜索模板名称"
        :show-action="false"
        bg-color="#f5f5f5"
        @search="onSearch"
        @change="onSearch"
      />
    </view>

    <!-- 行业筛选标签 -->
    <scroll-view scroll-x class="industry-scroll" :show-scrollbar="false">
      <view class="industry-tabs">
        <view
          v-for="tab in industryTabs"
          :key="tab.id"
          class="industry-tab"
          :class="{ 'industry-tab--active': selectedIndustry === tab.id }"
          @tap="onSelectIndustry(tab.id)"
        >
          <text class="industry-tab-icon">{{ tab.icon }}</text>
          <text class="industry-tab-name">{{ tab.name }}</text>
        </view>
      </view>
    </scroll-view>

    <!-- 模板数量统计 -->
    <view class="stats-bar">
      <text class="stats-text">共 {{ filteredTemplates.length }} 个模板</text>
    </view>

    <!-- 加载状态 -->
    <view v-if="loading" class="loading-state">
      <u-loading-icon size="36" color="#1677ff" />
      <text class="loading-text">加载模板中...</text>
    </view>

    <!-- 空状态 -->
    <view v-else-if="filteredTemplates.length === 0" class="empty-state">
      <u-empty mode="search" text="未找到相关模板" :icon-size="80" />
      <u-button type="primary" size="small" @tap="resetFilter" style="margin-top: 16rpx">
        重置筛选
      </u-button>
    </view>

    <!-- 模板网格 -->
    <scroll-view v-else scroll-y class="template-scroll" @scrolltolower="onLoadMore">
      <view class="template-grid">
        <view
          v-for="tpl in displayList"
          :key="tpl.id"
          class="template-card"
          @tap="onPreview(tpl)"
        >
          <view class="template-img-wrap">
            <image :src="tpl.thumbnail" class="template-img" mode="aspectFill" lazy-load />
            <view class="template-industry-badge">
              <text class="badge-icon">{{ tpl.industryIcon }}</text>
              <text class="badge-text">{{ tpl.industryName }}</text>
            </view>
          </view>
          <view class="template-info">
            <text class="template-name">{{ tpl.name }}</text>
            <view class="template-meta">
              <u-tag :text="tpl.industryName" type="primary" plain size="mini" />
              <text class="template-usage">{{ tpl.usageCount }} 次使用</text>
            </view>
          </view>
        </view>
      </view>

      <!-- 加载更多 -->
      <view v-if="hasMore" class="load-more">
        <u-loading-icon v-if="loadingMore" size="24" />
        <text v-else class="load-more-text" @tap="onLoadMore">加载更多</text>
      </view>
      <view v-else-if="displayList.length >= 6" class="load-more">
        <text class="no-more-text">已显示全部模板</text>
      </view>
    </scroll-view>

    <!-- 预览弹窗 -->
    <u-popup :show="previewShow" mode="center" :round="20" @close="previewShow = false">
      <view v-if="previewTpl" class="preview-popup">
        <view class="preview-header">
          <text class="preview-title">{{ previewTpl.name }}</text>
          <u-icon name="close" size="22" @tap="previewShow = false" />
        </view>
        <view class="preview-img-wrap">
          <image :src="previewTpl.thumbnail" class="preview-img" mode="aspectFit" />
        </view>
        <view class="preview-info">
          <view class="preview-row">
            <text class="preview-label">行业：</text>
            <u-tag :text="previewTpl.industryName" type="primary" plain size="mini" />
          </view>
          <view class="preview-row">
            <text class="preview-label">使用次数：</text>
            <text class="preview-value">{{ previewTpl.usageCount }}</text>
          </view>
          <view v-if="previewTpl.description" class="preview-row">
            <text class="preview-label">描述：</text>
            <text class="preview-desc">{{ previewTpl.description }}</text>
          </view>
        </view>
        <u-button
          type="primary"
          :custom-style="{ marginTop: '24rpx' }"
          @tap="onUseTemplate(previewTpl)"
        >
          使用此模板
        </u-button>
      </view>
    </u-popup>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'

const searchText = ref('')
const selectedIndustry = ref('all')
const loading = ref(true)
const loadingMore = ref(false)
const page = ref(1)
const previewShow = ref(false)
const previewTpl = ref(null)

const PAGE_SIZE = 10

const industryTabs = [
  { id: 'all', name: '全部', icon: '📋' },
  { id: 'catering', name: '餐饮', icon: '🍜' },
  { id: 'retail', name: '零售', icon: '🛍️' },
  { id: 'beauty', name: '美业', icon: '💇' },
  { id: 'education', name: '教育', icon: '📚' },
  { id: 'fitness', name: '健身', icon: '💪' },
]

const INDUSTRY_MAP = {
  catering: { name: '餐饮', icon: '🍜' },
  retail: { name: '零售', icon: '🛍️' },
  beauty: { name: '美业', icon: '💇' },
  education: { name: '教育', icon: '📚' },
  fitness: { name: '健身', icon: '💪' },
}

// 模拟模板数据
const templates = ref([
  { id: 't001', name: '新品上市海报', industry: 'catering', thumbnail: '/static/logo.png', usageCount: 1280, description: '适合餐饮行业新品推广，突出美食图片和价格信息' },
  { id: 't002', name: '周末特惠海报', industry: 'catering', thumbnail: '/static/logo.png', usageCount: 960, description: '周末促销专用，醒目价格标签设计' },
  { id: 't003', name: '会员日专享', industry: 'retail', thumbnail: '/static/logo.png', usageCount: 750, description: '零售行业会员日活动海报模板' },
  { id: 't004', name: '清仓大促', industry: 'retail', thumbnail: '/static/logo.png', usageCount: 2100, description: '换季清仓促销，大字体价格展示' },
  { id: 't005', name: '美容体验卡', industry: 'beauty', thumbnail: '/static/logo.png', usageCount: 520, description: '美业体验卡推广，优雅配色方案' },
  { id: 't006', name: '护肤新品推荐', industry: 'beauty', thumbnail: '/static/logo.png', usageCount: 430, description: '护肤新品上市推荐海报' },
  { id: 't007', name: '暑期班招生', industry: 'education', thumbnail: '/static/logo.png', usageCount: 880, description: '教育培训机构暑期招生海报' },
  { id: 't008', name: '公开课预告', industry: 'education', thumbnail: '/static/logo.png', usageCount: 340, description: '公开课活动预告，简洁大方' },
  { id: 't009', name: '健身卡优惠', industry: 'fitness', thumbnail: '/static/logo.png', usageCount: 670, description: '健身房年卡/季卡促销海报' },
  { id: 't010', name: '私教课程推广', industry: 'fitness', thumbnail: '/static/logo.png', usageCount: 290, description: '私教课程一对一推广海报' },
  { id: 't011', name: '节日促销海报', industry: 'catering', thumbnail: '/static/logo.png', usageCount: 1560, description: '各类节日餐饮促销通用模板' },
  { id: 't012', name: '团购优惠海报', industry: 'retail', thumbnail: '/static/logo.png', usageCount: 890, description: '团购/拼团活动推广海报' },
])

const filteredTemplates = computed(() => {
  let list = templates.value

  if (selectedIndustry.value !== 'all') {
    list = list.filter(t => t.industry === selectedIndustry.value)
  }

  const kw = searchText.value.trim().toLowerCase()
  if (kw) {
    list = list.filter(t =>
      t.name.toLowerCase().includes(kw) ||
      (t.description || '').toLowerCase().includes(kw)
    )
  }

  return list
})

const displayList = computed(() => filteredTemplates.value.slice(0, page.value * PAGE_SIZE))
const hasMore = computed(() => displayList.value.length < filteredTemplates.value.length)

function onSelectIndustry(id) {
  selectedIndustry.value = id
  page.value = 1
}

function onSearch() {
  page.value = 1
}

function resetFilter() {
  searchText.value = ''
  selectedIndustry.value = 'all'
  page.value = 1
}

function onLoadMore() {
  if (!hasMore.value || loadingMore.value) return
  loadingMore.value = true
  setTimeout(() => {
    page.value++
    loadingMore.value = false
  }, 300)
}

function onPreview(tpl) {
  previewTpl.value = {
    ...tpl,
    industryName: INDUSTRY_MAP[tpl.industry]?.name || tpl.industry,
    industryIcon: INDUSTRY_MAP[tpl.industry]?.icon || '📋',
  }
  previewShow.value = true
}

function onUseTemplate(tpl) {
  previewShow.value = false
  uni.navigateTo({
    url: `/pages/poster/index?templateId=${tpl.id}`
  })
}

onMounted(() => {
  // 模拟加载延迟
  setTimeout(() => {
    loading.value = false
  }, 500)
})
</script>

<style lang="scss" scoped>
.template-market-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #f5f7fa;
}

.search-bar {
  padding: 12rpx 20rpx;
  background: #fff;
}

.industry-scroll {
  background: #fff;
  padding: 0 20rpx 16rpx;
  white-space: nowrap;
  border-bottom: 1rpx solid #f0f0f0;
}

.industry-tabs {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 16rpx;
}

.industry-tab {
  display: inline-flex;
  flex-direction: row;
  align-items: center;
  gap: 6rpx;
  padding: 12rpx 28rpx;
  border-radius: 40rpx;
  background: #f0f0f0;
  white-space: nowrap;
  transition: all 0.15s;

  &--active {
    background: #1677ff;
    .industry-tab-name { color: #fff; }
  }

  &:active { opacity: 0.75; }
}

.industry-tab-icon { font-size: 26rpx; }
.industry-tab-name {
  font-size: 24rpx;
  color: #666;
  font-weight: 500;
}

.stats-bar {
  padding: 16rpx 24rpx 8rpx;
}

.stats-text {
  font-size: 24rpx;
  color: #999;
}

.loading-state {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16rpx;
}

.loading-text {
  font-size: 26rpx;
  color: #999;
}

.empty-state {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80rpx 0;
}

.template-scroll {
  flex: 1;
  overflow: hidden;
}

.template-grid {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 16rpx;
  padding: 12rpx 16rpx;
}

.template-card {
  width: calc(50% - 8rpx);
  background: #fff;
  border-radius: 16rpx;
  overflow: hidden;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.06);
  transition: all 0.15s;

  &:active {
    opacity: 0.85;
    transform: scale(0.98);
  }
}

.template-img-wrap {
  position: relative;
  width: 100%;
  height: 320rpx;
  background: #f0f4ff;
  overflow: hidden;
}

.template-img {
  width: 100%;
  height: 100%;
}

.template-industry-badge {
  position: absolute;
  top: 12rpx;
  left: 12rpx;
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 4rpx;
  padding: 4rpx 12rpx;
  background: rgba(0, 0, 0, 0.55);
  border-radius: 8rpx;
}

.badge-icon { font-size: 20rpx; }
.badge-text {
  font-size: 20rpx;
  color: #fff;
  font-weight: 500;
}

.template-info {
  padding: 16rpx;
}

.template-name {
  font-size: 28rpx;
  font-weight: 600;
  color: #1a1a1a;
  display: block;
  margin-bottom: 10rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.template-meta {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
}

.template-usage {
  font-size: 22rpx;
  color: #999;
}

.load-more {
  text-align: center;
  padding: 24rpx;
}

.load-more-text {
  font-size: 24rpx;
  color: #1677ff;
}

.no-more-text {
  font-size: 24rpx;
  color: #bbb;
}

/* 预览弹窗 */
.preview-popup {
  width: 600rpx;
  padding: 32rpx;
}

.preview-header {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20rpx;
}

.preview-title {
  font-size: 32rpx;
  font-weight: 700;
  color: #1a1a1a;
}

.preview-img-wrap {
  width: 100%;
  height: 500rpx;
  border-radius: 12rpx;
  overflow: hidden;
  background: #f0f4ff;
  margin-bottom: 20rpx;
}

.preview-img {
  width: 100%;
  height: 100%;
}

.preview-info {
  margin-bottom: 8rpx;
}

.preview-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  margin-bottom: 12rpx;
}

.preview-label {
  font-size: 26rpx;
  color: #666;
  margin-right: 8rpx;
}

.preview-value {
  font-size: 26rpx;
  color: #1a1a1a;
  font-weight: 600;
}

.preview-desc {
  font-size: 24rpx;
  color: #888;
  line-height: 1.5;
}
</style>
