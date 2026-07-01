<template>
  <view class="page-container">
    <scroll-view
      class="scroll-wrap"
      scroll-y
      refresher-enabled
      :refresher-triggered="isRefreshing"
      @refresherrefresh="onRefresh"
      @refresherrestore="isRefreshing = false"
    >
      <!-- 加载中 -->
      <view v-if="loading" class="loading-wrap">
        <u-loading-icon text="加载中..." />
      </view>

      <!-- 无数据 -->
      <view v-else-if="!loading && tableData.length === 0" class="empty-wrap">
        <u-empty
          mode="data"
          icon="http://cdn.uviewui.com/uview/empty/data.png"
          text="暂无数据"
        />
      </view>

      <!-- 表格 -->
      <view v-else class="table-wrap">
        <!-- 表头 -->
        <view class="table-row table-header">
          <view class="cell cell-date"><text class="header-text">日期</text></view>
          <view class="cell cell-category"><text class="header-text">类别</text></view>
          <view class="cell cell-revenue"><text class="header-text">收入</text></view>
          <view class="cell cell-cost"><text class="header-text">成本</text></view>
          <view class="cell cell-profit"><text class="header-text">利润</text></view>
        </view>

        <!-- 数据行 -->
        <view
          v-for="(row, index) in tableData"
          :key="index"
          class="table-row"
          :class="index % 2 === 0 ? 'row-even' : 'row-odd'"
        >
          <view class="cell cell-date">
            <text class="cell-text">{{ row.date }}</text>
          </view>
          <view class="cell cell-category">
            <text class="cell-text">{{ row.category }}</text>
          </view>
          <view class="cell cell-revenue">
            <text class="cell-text revenue-text">{{ formatAmount(row.revenue) }}</text>
          </view>
          <view class="cell cell-cost">
            <text class="cell-text cost-text">{{ formatAmount(row.cost) }}</text>
          </view>
          <view class="cell cell-profit">
            <text
              class="cell-text"
              :class="row.profit >= 0 ? 'profit-pos' : 'profit-neg'"
            >{{ formatAmount(row.profit) }}</text>
          </view>
        </view>

        <!-- 合计行 -->
        <view class="table-row table-footer">
          <view class="cell cell-date"><text class="footer-text">合计</text></view>
          <view class="cell cell-category"><text class="footer-text">—</text></view>
          <view class="cell cell-revenue"><text class="footer-text">{{ formatAmount(totalRevenue) }}</text></view>
          <view class="cell cell-cost"><text class="footer-text">{{ formatAmount(totalCost) }}</text></view>
          <view class="cell cell-profit">
            <text class="footer-text" :class="totalProfit >= 0 ? 'profit-pos' : 'profit-neg'">
              {{ formatAmount(totalProfit) }}
            </text>
          </view>
        </view>
      </view>

      <view class="bottom-spacer" />
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'

const loading = ref(false)
const isRefreshing = ref(false)
const tableData = ref([])

const totalRevenue = computed(() =>
  tableData.value.reduce((sum, row) => sum + (Number(row.revenue) || 0), 0)
)
const totalCost = computed(() =>
  tableData.value.reduce((sum, row) => sum + (Number(row.cost) || 0), 0)
)
const totalProfit = computed(() =>
  tableData.value.reduce((sum, row) => sum + (Number(row.profit) || 0), 0)
)

const formatAmount = (val) => {
  const num = Number(val) || 0
  return (num < 0 ? '-¥' : '¥') +
    Math.abs(num).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

const fetchData = async () => {
  try {
    const token = uni.getStorageSync('auth_token') || ''
    const res = await uni.cloud.callFunction({
      name: 'product-service',
      data: { action: 'getDashboardTrends', data: { days: 30 }, token }
    })
    const result = res.result || {}
    if (result.code === 0 && Array.isArray(result.data)) {
      tableData.value = result.data.map((item) => ({
        date: item.date || '',
        category: item.category || '素材',
        revenue: Number(item.revenue) || 0,
        cost: Number(item.cost) || 0,
        profit: Number(item.profit ?? ((item.revenue || 0) - (item.cost || 0))) || 0
      }))
    } else {
      tableData.value = []
      if (result.msg) uni.showToast({ title: result.msg, icon: 'none' })
    }
  } catch (err) {
    console.error('[dashboard-table] fetchData error:', err)
    uni.showToast({ title: '数据加载失败', icon: 'none' })
    tableData.value = []
  }
}

onMounted(async () => {
  loading.value = true
  await fetchData()
  loading.value = false
})

const onRefresh = async () => {
  isRefreshing.value = true
  await fetchData()
  isRefreshing.value = false
}
</script>

<style lang="scss" scoped>
.page-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background-color: #f5f6fa;
}

.scroll-wrap {
  flex: 1;
  height: 100%;
}

.loading-wrap,
.empty-wrap {
  display: flex;
  justify-content: center;
  align-items: center;
  padding-top: 120rpx;
}

.table-wrap {
  margin: 24rpx 20rpx;
  border-radius: 16rpx;
  overflow: hidden;
  box-shadow: 0 2rpx 16rpx rgba(0, 0, 0, 0.06);
  background-color: #ffffff;
}

.table-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  border-bottom: 1rpx solid #f0f0f0;

  &:last-child {
    border-bottom: none;
  }
}

.table-header {
  background-color: #1677ff;
  border-bottom: none;

  .header-text {
    font-size: 26rpx;
    font-weight: 600;
    color: #ffffff;
  }
}

.row-even {
  background-color: #ffffff;
}

.row-odd {
  background-color: #f8faff;
}

.table-footer {
  background-color: #eef4ff;

  .footer-text {
    font-size: 26rpx;
    font-weight: 700;
    color: #333333;
  }
}

.cell {
  padding: 22rpx 12rpx;
  display: flex;
  justify-content: center;
  align-items: center;
}

.cell-text {
  font-size: 24rpx;
  color: #333333;
  text-align: center;
}

.cell-date {
  width: 160rpx;
  flex-shrink: 0;
}

.cell-category {
  width: 120rpx;
  flex-shrink: 0;
}

.cell-revenue,
.cell-cost,
.cell-profit {
  flex: 1;
  min-width: 0;
}

.revenue-text {
  color: #1677ff;
}

.cost-text {
  color: #ff7d00;
}

.profit-pos {
  color: #07c160;
  font-weight: 600;
}

.profit-neg {
  color: #fa3534;
  font-weight: 600;
}

.bottom-spacer {
  height: 40rpx;
}
</style>
