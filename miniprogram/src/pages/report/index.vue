<template>
  <view class="report-page">
    <view class="header">
      <text class="title">数据报表</text>
      <text class="desc">多维度业务数据分析</text>
    </view>

    <view v-if="loading" class="loading-wrap">
      <u-loading-icon size="36" color="#1677ff" />
      <text class="loading-text">加载数据中...</text>
    </view>

    <template v-else>
      <view class="kpi-row">
        <view class="kpi-card">
          <text class="kpi-value">{{ kpi.total }}</text>
          <text class="kpi-label">素材总量</text>
        </view>
        <view class="kpi-card">
          <text class="kpi-value">{{ kpi.rate }}%</text>
          <text class="kpi-label">通过率</text>
        </view>
        <view class="kpi-card">
          <text class="kpi-value">{{ kpi.ai }}</text>
          <text class="kpi-label">AI 调用</text>
        </view>
      </view>

      <view class="chart-section">
        <view class="section-title">创建趋势</view>
        <view v-if="trendData.length === 0" class="empty-chart">
          <text class="empty-chart-text">暂无趋势数据</text>
        </view>
        <view v-else class="bar-chart">
          <view v-for="(item, i) in trendData" :key="i" class="bar-item">
            <view class="bar" :style="{ height: item.height + '%' }">
              <text class="bar-value">{{ item.value }}</text>
            </view>
            <text class="bar-label">{{ item.label }}</text>
          </view>
        </view>
      </view>

      <view class="chart-section">
        <view class="section-title">类型分布</view>
        <view v-if="typeData.length === 0" class="empty-chart">
          <text class="empty-chart-text">暂无分布数据</text>
        </view>
        <template v-else>
          <view class="pie-legend">
            <view v-for="(item, i) in typeData" :key="i" class="legend-item">
              <view class="legend-dot" :style="{ background: item.color }"></view>
              <text class="legend-label">{{ item.name }}</text>
              <text class="legend-value">{{ item.value }}</text>
            </view>
          </view>
          <view class="pie-bars">
            <view v-for="(item, i) in typeData" :key="i" class="pie-bar-item">
              <view class="pie-bar-bg">
                <view class="pie-bar-fill" :style="{ width: item.percent + '%', background: item.color }"></view>
              </view>
            </view>
          </view>
        </template>
      </view>

      <view class="table-section">
        <view class="section-title">店铺对比</view>
        <view v-if="storeData.length === 0" class="empty-chart">
          <text class="empty-chart-text">暂无店铺数据</text>
        </view>
        <view v-else>
          <view v-for="(store, i) in storeData" :key="i" class="store-item">
            <text class="store-name">{{ store.name }}</text>
            <view class="store-bar">
              <view class="store-fill" :style="{ width: store.percent + '%' }"></view>
            </view>
            <text class="store-value">{{ store.count }}</text>
          </view>
        </view>
      </view>
    </template>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { onShow, onPullDownRefresh } from '@dcloudio/uni-app'
import { getMaterials } from '@/utils/cloud.js'

const loading = ref(false)
const kpi = ref({ total: 0, rate: 0, ai: 0 })
const trendData = ref([])
const typeData = ref([])
const storeData = ref([])

async function loadData() {
  loading.value = true
  try {
    const list = await getMaterials()
    kpi.value.total = list.length
    kpi.value.rate = list.length > 0 ? Math.round((list.filter(m => m.status === 'active').length / list.length) * 100) : 0
    kpi.value.ai = list.reduce((s, m) => s + (m.ai_calls || 0), 0)

    // Build trend data from last 7 days
    const now = Date.now()
    const DAYS = 7
    const dayLabels = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
    const counts = new Array(DAYS).fill(0)
    for (const item of list) {
      const ts = item.createdAt
      if (!ts) continue
      const t = typeof ts === 'number' ? ts : new Date(ts).getTime()
      if (isNaN(t)) continue
      const daysAgo = Math.floor((now - t) / 86400000)
      if (daysAgo >= 0 && daysAgo < DAYS) {
        counts[DAYS - 1 - daysAgo]++
      }
    }
    const maxCount = Math.max(...counts, 1)
    const d = new Date()
    trendData.value = counts.map((v, i) => {
      const dayIdx = (d.getDay() - DAYS + 1 + i + 7) % 7
      return { label: dayLabels[dayIdx], value: v, height: Math.round((v / maxCount) * 100) }
    })

    // Build type distribution
    const catCount: Record<string, number> = {}
    for (const item of list) {
      const cat = (item.tags && item.tags[0]) || '未分类'
      catCount[cat] = (catCount[cat] || 0) + 1
    }
    const colors = ['#409eff', '#67c23a', '#e6a23c', '#f56c6c', '#722ed1']
    const total = list.length || 1
    typeData.value = Object.entries(catCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([name, value], i) => ({
        name,
        value,
        percent: Math.round((value / total) * 100),
        color: colors[i % colors.length],
      }))

    // Store comparison placeholder
    storeData.value = []
  } catch (e) {
    console.error('[Report] loadData error:', e)
    uni.showToast({ title: '加载失败', icon: 'none' })
  } finally {
    loading.value = false
  }
}

onMounted(() => loadData())
onShow(() => loadData())
onPullDownRefresh(async () => {
  await loadData()
  uni.stopPullDownRefresh()
})
</script>

<style scoped>
.report-page { padding: 24rpx; background: #f5f7fa; min-height: 100vh; }
.header { background: #fff; padding: 32rpx; border-radius: 16rpx; margin-bottom: 24rpx; }
.title { font-size: 36rpx; font-weight: bold; display: block; margin-bottom: 8rpx; }
.desc { font-size: 24rpx; color: #909399; }
.loading-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80rpx 0;
}
.loading-text { font-size: 26rpx; color: #999; margin-top: 16rpx; }
.empty-chart {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 48rpx 0;
}
.empty-chart-text { font-size: 24rpx; color: #bbb; }
.kpi-row { display: flex; gap: 16rpx; margin-bottom: 24rpx; }
.kpi-card { flex: 1; background: #fff; padding: 24rpx; border-radius: 16rpx; text-align: center; }
.kpi-value { font-size: 32rpx; font-weight: bold; color: #409eff; display: block; }
.kpi-label { font-size: 22rpx; color: #909399; }
.chart-section { background: #fff; padding: 24rpx; border-radius: 16rpx; margin-bottom: 24rpx; }
.section-title { font-size: 28rpx; font-weight: 600; margin-bottom: 16rpx; }
.bar-chart { display: flex; align-items: flex-end; justify-content: space-around; height: 200rpx; padding: 0 16rpx; }
.bar-item { display: flex; flex-direction: column; align-items: center; flex: 1; }
.bar { width: 40rpx; background: linear-gradient(to top, #409eff, #79bbff); border-radius: 8rpx 8rpx 0 0; position: relative; min-height: 20rpx; display: flex; align-items: flex-start; justify-content: center; }
.bar-value { font-size: 18rpx; color: #fff; margin-top: 4rpx; }
.bar-label { font-size: 20rpx; color: #909399; margin-top: 8rpx; }
.pie-legend { display: flex; flex-wrap: wrap; gap: 16rpx; margin-bottom: 16rpx; }
.legend-item { display: flex; align-items: center; gap: 8rpx; }
.legend-dot { width: 16rpx; height: 16rpx; border-radius: 50%; }
.legend-label { font-size: 22rpx; color: #606266; }
.legend-value { font-size: 22rpx; font-weight: 600; }
.pie-bars { display: flex; flex-direction: column; gap: 12rpx; }
.pie-bar-item { height: 24rpx; background: #f5f7fa; border-radius: 12rpx; overflow: hidden; }
.pie-bar-fill { height: 100%; border-radius: 12rpx; }
.table-section { background: #fff; padding: 24rpx; border-radius: 16rpx; margin-bottom: 24rpx; }
.store-item { display: flex; align-items: center; gap: 16rpx; padding: 16rpx 0; border-bottom: 1rpx solid #f0f0f0; }
.store-item:last-child { border-bottom: none; }
.store-name { width: 100rpx; font-size: 24rpx; }
.store-bar { flex: 1; height: 16rpx; background: #f5f7fa; border-radius: 8rpx; overflow: hidden; }
.store-fill { height: 100%; background: #409eff; border-radius: 8rpx; }
.store-value { width: 60rpx; text-align: right; font-size: 24rpx; font-weight: 600; }
</style>
