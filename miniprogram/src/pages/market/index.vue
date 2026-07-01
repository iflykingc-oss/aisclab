<template>
  <view class="page">
    <u-navbar title="素材市场" :border="false" :background="{background:'#fff'}" />
    <view class="content">
      <u-search v-model="keyword" @search="loadData" @clear="loadData" placeholder="搜索素材..." />
      <u-tabs :list="tabs" :current="current" @change="current=$event.current;loadData()" />

      <view v-if="loading" class="loading-wrap">
        <u-loading-icon size="36" color="#1677ff" />
        <text class="loading-text">加载中...</text>
      </view>

      <view v-else-if="items.length === 0" class="empty-wrap">
        <u-empty mode="data" text="暂无素材" :icon-size="80" />
      </view>

      <view v-else class="items-grid">
        <view v-for="item in items" :key="item.id" class="item-card" @click="handleDownload(item)">
          <image :src="item.thumbnail || '/static/placeholder.png'" mode="aspectFill" class="item-img" lazy-load />
          <view class="item-info">
            <text class="name">{{item.name}}</text>
            <text class="desc">{{item.description}}</text>
            <view class="footer">
              <u-tag :text="item.category" size="mini" type="info" />
              <text class="downloads">{{item.downloads||0}}次下载</text>
            </view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>
<script setup lang="ts">
import { ref } from 'vue'
const keyword = ref(''), current = ref(0), loading = ref(false), items = ref<any[]>([])
const tabs = [{name:'全部'},{name:'海报'},{name:'文案'},{name:'设计'}]
async function loadData() {
  loading.value = true
  try {
    items.value = [{id:'1',name:'节日促销海报',description:'适用于各类节日促销场景',category:'海报模板',downloads:128}]
  } catch (e) {
    uni.showToast({title:'加载失败',icon:'none'})
  } finally {
    loading.value = false
  }
}
async function handleDownload(item: any) {
  uni.showToast({title:'开始下载',icon:'loading'})
  setTimeout(()=>{uni.showToast({title:'已下载',icon:'success'})},1000)
}
loadData()
</script>
<style scoped lang="scss">
.page { min-height: 100vh; background: #f5f7fa; }
.content { padding: 24rpx; }
.loading-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80rpx 0;
}
.loading-text { font-size: 26rpx; color: #999; margin-top: 16rpx; }
.empty-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 80rpx 0;
}
.items-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 20rpx;
  margin-top: 24rpx;
}
.item-card {
  width: calc(50% - 10rpx);
  background: #fff;
  border-radius: 16rpx;
  overflow: hidden;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.06);
  &:active { opacity: 0.85; }
}
.item-img {
  width: 100%;
  height: 240rpx;
}
.item-info {
  padding: 16rpx;
}
.name {
  font-weight: 600;
  font-size: 28rpx;
  color: #303133;
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.desc {
  color: #909399;
  font-size: 22rpx;
  margin: 8rpx 0;
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.downloads { color: #c0c4cc; font-size: 22rpx; }
</style>
