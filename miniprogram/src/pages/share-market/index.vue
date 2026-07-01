<template>
  <view class="share-market-page">
    <view class="header">
      <text class="title">素材市场</text>
      <text class="desc">发现热门分享素材，点赞收藏下载</text>
    </view>

    <view class="search-section">
      <u-search
        v-model="keyword"
        placeholder="搜索素材名称"
        @search="handleSearch"
      ></u-search>
      <view class="filter-row">
        <picker :range="categoryOptions" range-key="text" @change="handleCategoryChange">
          <u-button size="mini" type="info">
            分类: {{ category || '全部' }}
          </u-button>
        </picker>
        <picker :range="sortOptions" range-key="text" @change="handleSortChange">
          <u-button size="mini" type="info">
            排序: {{ sortLabel(sortBy) }}
          </u-button>
        </picker>
      </view>
    </view>

    <view class="market-grid">
      <view
        v-for="item in marketList"
        :key="item.id"
        class="market-item"
      >
        <view class="card" @click="handlePreview(item)">
          <view class="card-image">
            <u-image
              :src="item.coverUrl"
              width="100%"
              height="200rpx"
              :showLoading="true"
            ></u-image>
          </view>
          <view class="card-content">
            <text class="card-title">{{ item.name }}</text>
            <text class="card-author">作者: {{ item.author }}</text>
            <view class="card-stats">
              <view class="stat-item">
                <u-icon name="thumb-up" size="14"></u-icon>
                <text class="stat-text">{{ item.likes }}</text>
              </view>
              <view class="stat-item">
                <u-icon name="download" size="14"></u-icon>
                <text class="stat-text">{{ item.downloads }}</text>
              </view>
              <view class="stat-item">
                <u-icon name="eye" size="14"></u-icon>
                <text class="stat-text">{{ item.views }}</text>
              </view>
            </view>
            <view class="card-actions">
              <u-button
                :type="item.liked ? 'primary' : 'info'"
                size="mini"
                @click.stop="handleLike(item)"
              >点赞</u-button>
              <u-button
                :type="item.collected ? 'warning' : 'info'"
                size="mini"
                @click.stop="handleCollect(item)"
              >收藏</u-button>
              <u-button type="success" size="mini" @click.stop="handleDownload(item)">下载</u-button>
            </view>
          </view>
        </view>
      </view>
    </view>

    <u-empty v-if="marketList.length === 0 && !loading" description="暂无素材"></u-empty>
    <view v-if="loading" class="loading-more"><u-loading-icon size="24" /><text>加载中...</text></view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'

interface MarketItem {
  id: string
  name: string
  author: string
  coverUrl: string
  category: string
  likes: number
  downloads: number
  views: number
  collected: boolean
  liked: boolean
}

const keyword = ref('')
const category = ref('')
const sortBy = ref('latest')
const loading = ref(false)
const marketList = ref<MarketItem[]>([])

const categoryOptions = [
  { text: '全部', value: '' },
  { text: '海报', value: '海报' },
  { text: '模板', value: '模板' },
  { text: '图片', value: '图片' },
  { text: '视频', value: '视频' },
  { text: '文案', value: '文案' },
]

const sortOptions = [
  { text: '最新发布', value: 'latest' },
  { text: '最多点赞', value: 'likes' },
  { text: '最多下载', value: 'downloads' },
]

const mockMarket: MarketItem[] = [
  { id: '1', name: '五一劳动节海报', author: '设计师A', coverUrl: '', category: '海报', likes: 128, downloads: 56, views: 890, collected: false, liked: false },
  { id: '2', name: '餐饮促销模板', author: '设计师B', coverUrl: '', category: '模板', likes: 95, downloads: 42, views: 654, collected: false, liked: false },
  { id: '3', name: '品牌VI素材包', author: '设计师C', coverUrl: '', category: '图片', likes: 210, downloads: 88, views: 1200, collected: false, liked: false },
  { id: '4', name: '短视频开场动画', author: '设计师D', coverUrl: '', category: '视频', likes: 156, downloads: 67, views: 980, collected: false, liked: false },
  { id: '5', name: '端午节文案集', author: '文案E', coverUrl: '', category: '文案', likes: 78, downloads: 34, views: 456, collected: false, liked: false },
  { id: '6', name: '夏季清凉海报', author: '设计师F', coverUrl: '', category: '海报', likes: 189, downloads: 72, views: 1100, collected: false, liked: false },
]

const fetchMarket = () => {
  loading.value = true
  setTimeout(() => {
    marketList.value = mockMarket
    loading.value = false
  }, 500)
}

const handleSearch = () => fetchMarket()

const handleCategoryChange = (e: any) => {
  category.value = categoryOptions[e.detail.value].value
  handleSearch()
}

const handleSortChange = (e: any) => {
  sortBy.value = sortOptions[e.detail.value].value
  handleSearch()
}

const handlePreview = (item: MarketItem) => {
  uni.showToast({ title: item.name, icon: 'none' })
}

const handleLike = (item: MarketItem) => {
  item.liked = !item.liked
  item.likes += item.liked ? 1 : -1
  uni.showToast({ title: item.liked ? '已点赞' : '取消点赞', icon: 'success' })
}

const handleCollect = (item: MarketItem) => {
  item.collected = !item.collected
  uni.showToast({ title: item.collected ? '已收藏' : '取消收藏', icon: 'success' })
}

const handleDownload = (item: MarketItem) => {
  item.downloads++
  uni.showToast({ title: '下载成功', icon: 'success' })
}

const sortLabel = (value: string) => {
  const map: Record<string, string> = { latest: '最新发布', likes: '最多点赞', downloads: '最多下载' }
  return map[value] || '排序'
}

onMounted(() => fetchMarket())
</script>

<style scoped>
.share-market-page {
  padding: 24rpx;
  background-color: #f5f7fa;
  min-height: 100vh;
}
.header {
  background: #fff;
  padding: 32rpx;
  border-radius: 16rpx;
  margin-bottom: 24rpx;
}
.title {
  font-size: 36rpx;
  font-weight: bold;
  display: block;
  margin-bottom: 12rpx;
}
.desc {
  font-size: 24rpx;
  color: #909399;
}
.search-section {
  background: #fff;
  padding: 24rpx;
  border-radius: 16rpx;
  margin-bottom: 24rpx;
}
.filter-row {
  display: flex;
  justify-content: space-between;
  margin-top: 16rpx;
}
.market-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}
.market-item {
  width: calc(50% - 8rpx);
}
.card {
  background: #fff;
  border-radius: 16rpx;
  overflow: hidden;
}
.card-image {
  height: 200rpx;
  background: #f5f7fa;
}
.card-content {
  padding: 16rpx;
}
.card-title {
  font-size: 28rpx;
  font-weight: 600;
  display: block;
  margin-bottom: 8rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.card-author {
  font-size: 22rpx;
  color: #909399;
  display: block;
  margin-bottom: 12rpx;
}
.card-stats {
  display: flex;
  gap: 24rpx;
  margin-bottom: 12rpx;
}
.stat-item {
  display: flex;
  align-items: center;
  gap: 4rpx;
}
.stat-text {
  font-size: 20rpx;
  color: #606266;
}
.card-actions {
  display: flex;
  gap: 8rpx;
}
.loading-more {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8rpx;
  padding: 24rpx 0;
  font-size: 24rpx;
  color: #909399;
}
</style>
