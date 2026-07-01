<template>
  <view class="page">
  <!-- 当素材无状态时展示 -->
    <view v-if="!loading && materials.length === 0" class="empty-state">
      <text class="empty-icon">📦</text>
      <text class="empty-title">暂无素材</text>
      <text class="empty-sub">去首页，数据将在此显示</text>
      <view class="native-btn" @click="uni.switchTab({ url: '/pages/index/index' })">
      <text class="native-btn-text">去添加商品</text>
      </view>
    </view>

    <!-- 数据卡片中数据显示 -->
    <view v-if="materials.length > 0" class="cards-row">
      <view class="kpi-card kpi-card--blue">
        <text class="kpi-num">{{ stats.total }}</text>
        <text class="kpi-label">看板</text>
      </view>
      <view class="kpi-card kpi-card--green">
      <text class="kpi-num">¥{{ totalValue }}</text>
        <text class="kpi-label">总金额</text>
      </view>
      <view class="kpi-card kpi-card--orange">
        <text class="kpi-num">{{ stats.expiring }}</text>
      <text class="kpi-label">即将过期</text>
      </view>
      <view class="kpi-card kpi-card--red">
        <text class="kpi-num">{{ stats.expired }}</text>
        <text class="kpi-label">即将过期</text>
      </view>
      <view class="kpi-card kpi-card--purple" v-if="stats.lowStock > 0">
        <text class="kpi-num">{{ stats.lowStock }}</text>
    <text class="kpi-label">库存预警</text>
      </view>
    </view>

    <!-- 状态统计 -->
    <view class="stats-grid">
      <view class="stat-card stat-card--blue" @click="filterBy('')">
        <text class="stat-num">{{ stats.total }}</text>
        <text class="stat-label">素材</text>
      </view>
      <view class="stat-card stat-card--green" @click="filterBy('active')">
        <text class="stat-num">{{ stats.active }}</text>
    <text class="stat-label">已上架</text>
      </view>
      <view class="stat-card stat-card--gray" @click="filterBy('pending')">
        <text class="stat-num">{{ stats.pending }}</text>
    <text class="stat-label">待审核</text>
      </view>
      <view class="stat-card stat-card--orange" @click="filterBy('expiring')">
        <text class="stat-num">{{ stats.expiring }}</text>
    <text class="stat-label">即将过期</text>
      </view>
      <view class="stat-card stat-card--red" @click="filterBy('expired')">
        <text class="stat-num">{{ stats.expired }}</text>
    <text class="stat-label">已过期</text>
      </view>
      <view class="stat-card stat-card--purple" @click="filterBy('lowStock')">
        <text class="stat-num">{{ stats.lowStock }}</text>
    <text class="stat-label">库存预警</text>
      </view>
    </view>

    <!-- 占比饼图 -->
    <view class="chart-section">
      <view class="chart-header">
    <text class="chart-title">📊 占比</text>
      </view>
      <!-- empty state -->
      <view v-if="!pieData.length" class="empty-chart">
        <text class="empty-chart-icon">?</text>
    <text class="empty-chart-text">无法获取数据，请为素材添加标签</text>
      </view>
      <view v-else class="pie-wrap">
        <canvas
          type="2d"
          id="pieChart"
          class="chart-canvas"
          @ready="onPieReady"
        />
        <view class="pie-legend">
          <view
            v-for="(item, idx) in pieData"
            :key="idx"
            class="legend-item"
          >
            <view class="legend-dot" :style="{ background: PIE_COLORS[idx % PIE_COLORS.length] }" />
            <text class="legend-text">{{ item.label }} ({{ item.pct }}%)</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 效期预测图表 -->
    <view class="chart-section">
      <view class="chart-header">
    <text class="chart-title">📈 效期预测分布</text>
      </view>
      <view v-if="stats.total === 0" class="empty-chart">
        <text class="empty-chart-icon">?</text>
    <text class="empty-chart-text">暂无效期数据</text>
      </view>
      <template v-else>
        <canvas
          type="2d"
          id="barChart"
          class="chart-canvas chart-canvas--bar"
          @ready="onBarReady"
        />
        <view class="bar-legend-row">
          <view class="bar-legend-item">
            <view class="bar-legend-dot" style="background:#52c41a;" />
      <text class="bar-legend-text">正常</text>
          </view>
          <view class="bar-legend-item">
            <view class="bar-legend-dot" style="background:#faad14;" />
      <text class="bar-legend-text">即将过期</text>
          </view>
          <view class="bar-legend-item">
            <view class="bar-legend-dot" style="background:#ff4d4f;" />
            <text class="bar-legend-text">已过期</text>
          </view>
        </view>
      </template>
    </view>

    <!-- 近7天趋势图 -->
    <view class="chart-section">
      <view class="chart-header">
    <text class="chart-title">📈 近7天新增</text>
      </view>
      <view v-if="lineTotal === 0" class="empty-chart">
        <text class="empty-chart-icon">?</text>
    <text class="empty-chart-text">近7天无新增登记</text>
      </view>
      <canvas
        v-else
        type="2d"
        id="lineChart"
        class="chart-canvas chart-canvas--line"
        @ready="onLineReady"
      />
    </view>

    <!-- 利润/成本 -->
    <view class="profit-card">
      <view class="profit-header">
    <text class="profit-title">💰 利润/成本</text>
        <view class="cost-rate-wrap">
        <text class="cost-rate-label">成本率</text>
          <input class="cost-rate-input" v-model="costRatePct" type="digit" @change="calcProfit" />
          <text class="cost-rate-unit">%</text>
        </view>
      </view>
      <view class="profit-row-group">
        <view class="profit-row">
          <text class="profit-key">商品累计</text>
          <text class="profit-val">? {{ totalRevenue.toFixed(0) }}</text>
        </view>
        <view class="profit-row">
          <text class="profit-key">预测总成本</text>
          <text class="profit-val profit-val--cost">? {{ totalCost.toFixed(0) }}</text>
        </view>
        <view class="profit-row">
          <text class="profit-key">预测毛利</text>
          <text class="profit-val profit-val--profit">? {{ totalProfit.toFixed(0) }}</text>
        </view>
        <view class="profit-row">
    <text class="profit-key">毛利率</text>
          <text class="profit-val profit-val--profit">{{ grossMarginPct }}%</text>
        </view>
      </view>
    </view>

  <!-- 预警预测列表和数据 -->
    <view v-if="warningList.length > 0" class="list-section">
      <view class="list-header">
    <text class="list-title">⚠️ 预警提醒</text>
        <view class="warning-actions">
          <view class="action-pill" @click="exportWarnings">
        <text class="action-pill-text">📄 导出</text>
          </view>
          <view class="action-pill action-pill--blue" @click="viewWarningDetails">
        <text class="action-pill-text action-pill-text--blue">🔍 详情</text>
          </view>
        </view>
      </view>
    <!-- 快捷数据操作 -->
      <view class="quick-action-row">
        <view
          v-if="stats.expiring > 0"
          class="quick-action-btn quick-action-btn--orange"
          @click="quickArchiveExpiring"
        >
      <text class="qa-icon">⏳</text>
      <text class="qa-text">效期登记 ({{ stats.expiring }})</text>
        </view>
        <view
          v-if="stats.expired > 0"
          class="quick-action-btn quick-action-btn--red"
          @click="quickArchiveExpired"
        >
      <text class="qa-icon">📦</text>
          <text class="qa-text">归档商品 ({{ stats.expired }})</text>
        </view>
        <view
          v-if="stats.pending > 0"
          class="quick-action-btn quick-action-btn--gray"
          @click="() => uni.switchTab({ url: '/pages/kanban/index' })"
        >
      <text class="qa-icon">📋</text>
      <text class="qa-text">待处理 ({{ stats.pending }})</text>
        </view>
      </view>
      <view
        v-for="item in warningList"
        :key="item._id || item.id"
        class="warning-item"
        :class="warningItemClass(item)"
        @click="onWarningItemTap(item)"
      >
        <view class="warning-left">
          <text class="warning-badge" :class="warningBadgeClass(item)">{{ warningLabel(item) }}</text>
          <view class="warning-info">
            <text class="alert-name">{{ item.name }}</text>
            <text class="alert-price">?{{ Number(item.price || 0).toFixed(0) }}</text>
          </view>
        </view>
        <view class="warning-right">
          <text
            v-if="item._warnType === 'expiring'"
            class="alert-days"
    >剩余 {{ item._daysLeft }} 天</text>
          <text
            v-else-if="item._warnType === 'expired'"
            class="alert-days expired"
    >已过期 {{ Math.abs(item._daysLeft) }} 天</text>
          <text
            v-else-if="item._warnType === 'pending'"
            class="alert-days pending"
    >待审核</text>
          <view class="warning-quick" @click.stop="goToLibrary(item)">
      <text class="warning-quick-text">查看</text>
          </view>
        </view>
      </view>
    </view>

<!-- 商品列表 -->
    <view v-if="expiringList.length > 0" class="list-section">
      <view class="list-header">
    <text class="list-title">⚠️ 效期预警(1-14天)</text>
        <text class="list-count">{{ expiringList.length }} </text>
      </view>
      <view v-for="item in expiringList" :key="item._id || item.id" class="alert-item alert-item--orange">
        <view class="alert-info">
          <text class="alert-name">{{ item.name }}</text>
          <text class="alert-price">?{{ Number(item.price || 0).toFixed(0) }}</text>
        </view>
        <view class="alert-right">
      <text class="alert-days">剩余 {{ item._daysLeft }} 天</text>
          <text class="alert-date">{{ item._expireDate }}</text>
        </view>
      </view>
    </view>

<!-- 已过期商品列表 -->
    <view v-if="expiredList.length > 0" class="list-section">
      <view class="list-header">
    <text class="list-title">❌ 已过期商品</text>
        <text class="list-count">{{ expiredList.length }} </text>
      </view>
      <view v-for="item in expiredList" :key="item._id || item.id" class="alert-item alert-item--red">
        <view class="alert-info">
          <text class="alert-name">{{ item.name }}</text>
          <text class="alert-price">?{{ Number(item.price || 0).toFixed(0) }}</text>
        </view>
        <view class="alert-right">
      <text class="alert-days expired">已过期 {{ Math.abs(item._daysLeft) }} 天</text>
          <text class="alert-date">{{ item._expireDate }}</text>
        </view>
      </view>
    </view>

    <!-- 库存预测列表 -->
    <view v-if="lowStockList.length > 0" class="list-section">
      <view class="list-header">
    <text class="list-title">📩 库存预警(低于{{ LOW_STOCK_THRESHOLD }})</text>
        <text class="list-count">{{ lowStockList.length }} </text>
      </view>
      <view
        v-for="item in lowStockList"
        :key="item._id || item.id"
        class="alert-item alert-item--purple"
        @click="onWarningItemTap(item)"
      >
        <view class="alert-info">
          <text class="alert-name">{{ item.name }}</text>
          <text class="alert-price">?{{ Number(item.price || 0).toFixed(0) }}</text>
        </view>
        <view class="alert-right">
      <text class="alert-days low-stock">库存 {{ item._stockValue }}</text>
          <view class="warning-quick" @click.stop="goToLibrary(item)">
      <text class="warning-quick-text">查看</text>
          </view>
        </view>
      </view>
    </view>

<!-- 标签/热力图实时数据 -->
    <view class="heatmap-section">
      <view class="list-header" style="margin-bottom: 16rpx;">
        <text class="list-title">? 标签热度图</text>
        <view class="tab-pills">
          <view
    v-for="t in ['标签', '库存']"
            :key="t"
            class="tab-pill"
            :class="{ 'tab-pill--active': heatmapMode === t }"
            @click="heatmapMode = t; buildHeatmapData()"
          >{{ t }}</view>
        </view>
      </view>
      <!-- empty state -->
      <template v-if="heatmapCells.length === 0">
        <text class="empty-chart-icon">📊</text>
        <text class="empty-chart-icon">??</text>
        <text class="empty-chart-text">无标签数据，为素材添加标签</text>
      </template>
      <template v-else>
        <scroll-view scroll-x class="heatmap-scroll">
          <view class="heatmap-grid">
            <view
              v-for="(cell, idx) in heatmapCells"
              :key="idx"
              class="heatmap-cell"
              :style="{ background: heatColor(cell.heat) }"
              @click="showCellDetail(cell)"
            >
              <text class="heatmap-label">{{ cell.label }}</text>
              <text class="heatmap-count">{{ cell.count }}</text>
            </view>
          </view>
        </scroll-view>
        <view class="heatmap-legend">
      <text class="legend-text-sm">少</text>
          <view class="legend-bar" />
      <text class="legend-text-sm">多</text>
        </view>
      </template>
    </view>

    <view v-if="loading" class="loading-wrap">
  <text class="loading-text">加载中...</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { onShow, onPullDownRefresh } from '@dcloudio/uni-app'
import { getMaterials, updateMaterial } from '@/utils/cloud.js'

const loading = ref(false)
const materials = ref([])
const costRatePct = ref('40')
const heatmapMode = ref('标签')
const heatmapCells = ref([])

// Low-stock threshold (items with stock  this value are flagged)
const LOW_STOCK_THRESHOLD = 5

const PIE_COLORS = ['#1677ff','#52c41a','#faad14','#ff4d4f','#722ed1','#13c2c2','#eb2f96','#fa8c16']

const stats = reactive({ total: 0, active: 0, pending: 0, archived: 0, expiring: 0, expired: 0, lowStock: 0 })
const totalRevenue = ref(0)
const totalCost = ref(0)
const totalProfit = ref(0)
const grossMarginPct = ref(0)
const expiringList = ref([])
const expiredList  = ref([])
const warningList  = ref([])
const lowStockList = ref([])
const pieData = ref([])
const totalValue = ref(0)
const lineTotal = ref(0) // sum of 7-day counts, 0 = empty state

// Canvas context refs
let _pieCtx = null, _barCtx = null, _lineCtx = null
let _pieReady = false, _barReady = false, _lineReady = false
let _dataReady = false

//  Data loading 

async function loadData() {
  loading.value = true
  try {
    const list = await getMaterials()
    materials.value = list
    computeStats(list)
    calcProfit()
    buildHeatmapData()
    _dataReady = true
    if (_pieReady)  drawPieChart()
    if (_barReady)  drawBarChart()
    if (_lineReady) drawLineChart()
  } catch (e) {
    console.error('[Dashboard] loadData error:', e)
  } finally {
    loading.value = false
  }
}

function computeStats(list) {
  stats.total    = list.length
  stats.active   = list.filter(m => m.status === 'active').length
  stats.pending  = list.filter(m => m.status === 'pending' || !m.status).length
  stats.archived = list.filter(m => m.status === 'archived').length

  const tv = list.filter(m => m.status === 'active').reduce((s, m) => s + Number(m.price || 0), 0)
  totalValue.value = tv.toFixed(0)

  const now = Date.now()
  const expiringItems = [], expiredItems = []

  for (const item of list) {
    const expireField = (item.custom_fields || []).find(f =>
    ['expiry_date','expire_date','stock','效期','效期','库存'].includes(f.key)
    )
    if (expireField?.value) {
      const d = _parseDate(expireField.value)
      if (d) {
        const daysLeft = Math.ceil((d - now) / 86400000)
        const enriched = { ...item, _daysLeft: daysLeft, _expireDate: _formatDate(d) }
        if (daysLeft < 0) expiredItems.push(enriched)
        else if (daysLeft <= 14) expiringItems.push(enriched)
      }
    }
  }

  expiringItems.sort((a, b) => a._daysLeft - b._daysLeft)
  expiredItems.sort((a, b) => a._daysLeft - b._daysLeft)
  expiringList.value = expiringItems
  expiredList.value  = expiredItems
  stats.expiring = expiringItems.length
  stats.expired  = expiredItems.length

  _buildPieData(list)
  _buildWarningList(list, expiringItems, expiredItems)
  _buildLowStockList(list)
}

function _buildPieData(list) {
  const catCount = {}
  for (const item of list) {
    const cats = (item.tags || [])
    if (cats.length === 0) {
    catCount['未分类'] = (catCount['未分类'] || 0) + 1
    } else {
      catCount[cats[0]] = (catCount[cats[0]] || 0) + 1
    }
  }
  const total = list.length || 1
  pieData.value = Object.entries(catCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 7)
    .map(([label, cnt]) => ({ label, count: cnt, pct: ((cnt / total) * 100).toFixed(1) }))
}

//  Warning list: pending + expiring + expired 

function _buildWarningList(list, expiring, expired) {
  const pendingItems = list
    .filter(m => m.status === 'pending' || !m.status)
    .slice(0, 5)
    .map(m => ({ ...m, _warnType: 'pending' }))

  const expiringMapped = expiring.slice(0, 5).map(m => ({ ...m, _warnType: 'expiring' }))
  const expiredMapped  = expired.slice(0, 5).map(m => ({ ...m, _warnType: 'expired' }))

  // merge: expired first, then expiring, then pending
  warningList.value = [...expiredMapped, ...expiringMapped, ...pendingItems].slice(0, 12)
}

//  Low-stock list builder 

/**
 * Extract numeric stock value from a material.
 * Looks at item.stock first, then custom_fields for common stock-related keys.
 */
function _getStock(item) {
  if (item.stock !== undefined && item.stock !== null && item.stock !== '') {
    const n = Number(item.stock)
    if (!isNaN(n)) return n
  }
    const STOCK_KEYS = ['stock', '库存', '数量', '余量', 'qty', 'quantity', '剩余量']
  const field = (item.custom_fields || []).find(f => STOCK_KEYS.includes((f.key || '').toLowerCase()))
  if (field?.value !== undefined && field.value !== '') {
    const n = Number(field.value)
    if (!isNaN(n)) return n
  }
  return null  // no stock info available
}

function _buildLowStockList(list) {
  const lowItems = []
  for (const item of list) {
    if (item.status === 'archived' || item.status === 'deleted') continue
    const stock = _getStock(item)
    if (stock !== null && stock <= LOW_STOCK_THRESHOLD) {
      lowItems.push({ ...item, _stockValue: stock })
    }
  }
  lowItems.sort((a, b) => a._stockValue - b._stockValue)
  lowStockList.value = lowItems
  stats.lowStock = lowItems.length
}

function warningLabel(item) {
    if (item._warnType === 'expired')  return '已过期'
    if (item._warnType === 'expiring') return '即将过期'
    return '待审核'
}
function warningItemClass(item) {
  if (item._warnType === 'expired')  return 'warning-item--red'
  if (item._warnType === 'expiring') return 'warning-item--orange'
  return 'warning-item--gray'
}
function warningBadgeClass(item) {
  if (item._warnType === 'expired')  return 'badge--red'
  if (item._warnType === 'expiring') return 'badge--orange'
  return 'badge--gray'
}

//  Inventory warning quick actions 

async function quickArchiveExpiring() {
  if (expiringList.value.length === 0) return
  uni.showModal({
    title: '效期登记商品',
    content: `共 ${expiringList.value.length} 件商品状态为即将过期，确认归档吗？`,
    confirmText: '确认登记',
    cancelText: '取消',
    success: async (res) => {
      if (!res.confirm) return
    uni.showLoading({ title: '归档中...' })
      let done = 0
      for (const item of expiringList.value) {
        try {
          await updateMaterial(item._id || item.id, { status: 'archived' })
          done++
        } catch (e) {
          console.error('[Dashboard] quickArchiveExpiring error:', e)
        }
      }
      uni.hideLoading()
      uni.$emit('material_updated')
    uni.showToast({ title: `登记 ${done} 件商品`, icon: 'success' })
      loadData()
    }
  })
}

async function quickArchiveExpired() {
  if (expiredList.value.length === 0) return
  uni.showModal({
    title: '归档商品',
    content: `共 ${expiredList.value.length} 件商品状态为已过期，确认归档吗？`,
    confirmText: '确认归档',
    cancelText: '取消',
    success: async (res) => {
      if (!res.confirm) return
      uni.showLoading({ title: '归档...' })
      let done = 0
      for (const item of expiredList.value) {
        try {
          await updateMaterial(item._id || item.id, { status: 'archived' })
          done++
        } catch (e) {
          console.error('[Dashboard] quickArchiveExpired error:', e)
        }
      }
      uni.hideLoading()
      uni.$emit('material_updated')
    uni.showToast({ title: `已过期归档 ${done} 件商品`, icon: 'success' })
      loadData()
    }
  })
}

function exportWarnings() {
  if (!warningList.value.length) {
    uni.showToast({ title: '刷新预警', icon: 'none' })
    return
  }
  const rows = warningList.value.map(m =>
    `${m.name}\t\u00a5${Number(m.price || 0).toFixed(0)}\t${warningLabel(m)}`
  ).join('\n')
    const header = '商品\t价格\t状态\n'
  uni.setClipboardData({
    data: header + rows,
    success: () => uni.showToast({ title: '已复制到剪贴板', icon: 'success' })
  })
}

function viewWarningDetails() {
  uni.navigateTo({ url: '/pages/library/index' })
}

function onWarningItemTap(item) {
  uni.showModal({
    title: `${warningLabel(item)}: ${item.name}`,
    content: `价格：¥${Number(item.price || 0).toFixed(0)}\n状态》${item.status || 'pending'}\n标签：${(item.tags || []).join(', ') || ''}`,
    confirmText: '去素材库',
    cancelText: '关闭',
    success: (res) => {
      if (res.confirm) uni.navigateTo({ url: '/pages/library/index' })
    }
  })
}

function goToLibrary() {
  uni.navigateTo({ url: '/pages/library/index' })
}

function calcProfit() {
  const rate = Math.min(Math.max(parseFloat(costRatePct.value) || 40, 0), 100) / 100
  const activeItems = materials.value.filter(m => m.status === 'active')
  const rev = activeItems.reduce((s, m) => s + Number(m.price || 0), 0)
  totalRevenue.value = rev
  totalCost.value    = rev * rate
  totalProfit.value  = rev - rev * rate
  grossMarginPct.value = rev > 0 ? ((1 - rate) * 100).toFixed(1) : '0.0'
}

function filterBy(type) {
  if (type === '') {
    uni.switchTab({ url: '/pages/library/index' })
  } else if (type === 'expiring' || type === 'expired') {
    // These are computed states, not DB status values  open library for now
    uni.switchTab({ url: '/pages/library/index' })
  } else {
    // Pass status filter via query param to library page
    uni.switchTab({ url: '/pages/library/index' })
    // Emit event so library can react (switchTab doesn't allow query params)
    setTimeout(() => {
      uni.$emit('library_filter', { status: type })
    }, 100)
  }
    uni.showToast({ title: `跳转素材库`, icon: 'none', duration: 800 })
}

//  Pull-down refresh 

onPullDownRefresh(async () => {
  await loadData()
  uni.stopPullDownRefresh()
})

//  Canvas charts 

function onPieReady() {
  const query = uni.createSelectorQuery()
  query.select('#pieChart').fields({ node: true, size: true }).exec(res => {
    const canvas = res[0]?.node
    if (!canvas) return
    const dpr = uni.getSystemInfoSync().pixelRatio || 2
    canvas.width  = res[0].width  * dpr
    canvas.height = res[0].height * dpr
    _pieCtx = canvas.getContext('2d')
    _pieCtx.scale(dpr, dpr)
    _pieReady = true
    if (_dataReady) drawPieChart()
  })
}

function onBarReady() {
  const query = uni.createSelectorQuery()
  query.select('#barChart').fields({ node: true, size: true }).exec(res => {
    const canvas = res[0]?.node
    if (!canvas) return
    const dpr = uni.getSystemInfoSync().pixelRatio || 2
    canvas.width  = res[0].width  * dpr
    canvas.height = res[0].height * dpr
    _barCtx = canvas.getContext('2d')
    _barCtx.scale(dpr, dpr)
    _barReady = true
    if (_dataReady) drawBarChart()
  })
}

function onLineReady() {
  const query = uni.createSelectorQuery()
  query.select('#lineChart').fields({ node: true, size: true }).exec(res => {
    const canvas = res[0]?.node
    if (!canvas) return
    const dpr = uni.getSystemInfoSync().pixelRatio || 2
    canvas.width  = res[0].width  * dpr
    canvas.height = res[0].height * dpr
    _lineCtx = canvas.getContext('2d')
    _lineCtx.scale(dpr, dpr)
    _lineReady = true
    if (_dataReady) drawLineChart()
  })
}

// Pie chart: category distribution
function drawPieChart() {
  const ctx = _pieCtx
  if (!ctx) return
  const W = 280, H = 280
  ctx.clearRect(0, 0, W, H)
  if (!pieData.value.length) return

  const total = pieData.value.reduce((s, d) => s + d.count, 0) || 1
  const cx = W / 2, cy = H / 2, r = Math.min(cx, cy) - 20
  let angle = -Math.PI / 2

  for (let i = 0; i < pieData.value.length; i++) {
    const slice = (pieData.value[i].count / total) * 2 * Math.PI
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.arc(cx, cy, r, angle, angle + slice)
    ctx.closePath()
    ctx.fillStyle = PIE_COLORS[i % PIE_COLORS.length]
    ctx.fill()
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 2
    ctx.stroke()
    angle += slice
  }

  ctx.beginPath()
  ctx.arc(cx, cy, r * 0.5, 0, 2 * Math.PI)
  ctx.fillStyle = '#fff'
  ctx.fill()

  ctx.fillStyle = '#1a1a1a'
  ctx.font = 'bold 18px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(String(total), cx, cy - 10)
  ctx.font = '12px sans-serif'
  ctx.fillStyle = '#888'
  ctx.fillText('总计', cx, cy + 12)
}

// Bar chart: expiry status
function drawBarChart() {
  const ctx = _barCtx
  if (!ctx) return
  const W = 340, H = 180
  ctx.clearRect(0, 0, W, H)

  const normalCount   = stats.total - stats.expiring - stats.expired
  const data = [
    { label: '正常',     value: normalCount,   color: '#52c41a' },
    { label: '即将过期', value: stats.expiring, color: '#faad14' },
    { label: '已过期',   value: stats.expired,  color: '#ff4d4f' },
  ]
  const maxVal = Math.max(...data.map(d => d.value), 1)
  const padL = 40, padB = 30, padT = 10, padR = 10
  const chartW = W - padL - padR
  const chartH = H - padB - padT
  const barW   = chartW / data.length * 0.5
  const gap    = chartW / data.length

  ctx.strokeStyle = '#ddd'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(padL, padT)
  ctx.lineTo(padL, H - padB)
  ctx.lineTo(W - padR, H - padB)
  ctx.stroke()

  for (let i = 0; i < data.length; i++) {
    const bh = (data[i].value / maxVal) * chartH
    const x  = padL + i * gap + (gap - barW) / 2
    const y  = padT + chartH - bh

    ctx.fillStyle = data[i].color
    ctx.fillRect(x, y, barW, bh)

    ctx.fillStyle = '#333'
    ctx.font = '11px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(String(data[i].value), x + barW / 2, y - 4)

    ctx.fillStyle = '#666'
    ctx.font = '10px sans-serif'
    ctx.fillText(data[i].label, x + barW / 2, H - padB + 14)
  }
}

// Line chart: real 7-day intake trend from materials.createdAt
function drawLineChart() {
  const ctx = _lineCtx
  if (!ctx) return
  const W = 340, H = 160
  ctx.clearRect(0, 0, W, H)

  const now  = Date.now()
  const DAYS = 7
  const labels = []
  const counts = new Array(DAYS).fill(0)

  for (let i = DAYS - 1; i >= 0; i--) {
    const d = new Date(now - i * 86400000)
    labels.push(`${d.getMonth() + 1}/${d.getDate()}`)
  }

  for (const item of materials.value) {
    const ts = item.createdAt
    if (!ts) continue
    // createdAt may be ISO string or timestamp number
    const t = typeof ts === 'number' ? ts : new Date(ts).getTime()
    if (isNaN(t)) continue
    const daysAgo = Math.floor((now - t) / 86400000)
    if (daysAgo >= 0 && daysAgo < DAYS) {
      counts[DAYS - 1 - daysAgo]++
    }
  }

  lineTotal.value = counts.reduce((a, b) => a + b, 0)
  if (lineTotal.value === 0) return  // empty state handled by v-if in template

  const maxVal = Math.max(...counts, 1)
  const padL = 30, padB = 28, padT = 10, padR = 10
  const chartW = W - padL - padR
  const chartH = H - padB - padT

  // Grid lines
  ctx.strokeStyle = '#f0f0f0'
  ctx.lineWidth = 1
  for (let i = 0; i <= 4; i++) {
    const y = padT + chartH - (i / 4) * chartH
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke()
    if (i > 0) {
      ctx.fillStyle = '#bbb'; ctx.font = '9px sans-serif'; ctx.textAlign = 'right'
      ctx.fillText(String(Math.round(maxVal * i / 4)), padL - 3, y + 3)
    }
  }

  ctx.strokeStyle = '#ddd'; ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(padL, padT); ctx.lineTo(padL, H - padB)
  ctx.lineTo(W - padR, H - padB)
  ctx.stroke()

  const step = chartW / (DAYS - 1)
  const pts = counts.map((v, i) => ({
    x: padL + i * step,
    y: padT + chartH - (v / maxVal) * chartH,
  }))

  // Fill area
  ctx.beginPath()
  ctx.moveTo(pts[0].x, H - padB)
  pts.forEach(p => ctx.lineTo(p.x, p.y))
  ctx.lineTo(pts[pts.length - 1].x, H - padB)
  ctx.closePath()
  ctx.fillStyle = 'rgba(22,119,255,0.10)'
  ctx.fill()

  // Line
  ctx.beginPath()
  ctx.strokeStyle = '#1677ff'
  ctx.lineWidth = 2.5
  ctx.lineJoin = 'round'
  ctx.lineCap  = 'round'
  pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y))
  ctx.stroke()

  // Dots + value labels
  pts.forEach((p, i) => {
    ctx.beginPath()
    ctx.arc(p.x, p.y, 3.5, 0, 2 * Math.PI)
    ctx.fillStyle = '#1677ff'; ctx.fill()
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke()
    if (counts[i] > 0) {
      ctx.fillStyle = '#1677ff'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'
      ctx.fillText(String(counts[i]), p.x, p.y - 7)
    }
  })

  // X labels
  ctx.fillStyle = '#999'; ctx.font = '9px sans-serif'; ctx.textAlign = 'center'
  labels.forEach((l, i) => ctx.fillText(l, pts[i].x, H - padB + 14))
}

//  Real heatmap: tag/category frequency 

function buildHeatmapData() {
  const list = materials.value
  if (!list.length) { heatmapCells.value = []; return }

  const freq = {}

  if (heatmapMode.value === '标签') {
    // Count individual tags across all materials
    for (const item of list) {
      for (const tag of (item.tags || [])) {
        if (tag) freq[tag] = (freq[tag] || 0) + 1
      }
    }
  } else {
    // Category = first tag (or 'δ')
    for (const item of list) {
    const cat = (item.tags && item.tags[0]) ? item.tags[0] : '未分类'
      freq[cat] = (freq[cat] || 0) + 1
    }
  }

  const entries = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 20)
  if (!entries.length) { heatmapCells.value = []; return }

  const maxCount = entries[0][1] || 1
  heatmapCells.value = entries.map(([label, count]) => ({
    label: label.slice(0, 4),
    fullLabel: label,
    count,
    heat: Math.round((count / maxCount) * 100),
  }))
}

function heatColor(heat) {
  const h = Math.min(100, Math.max(0, heat)) / 100
  const r = Math.round(232 + (255 - 232) * h)
  const g = Math.round(244 - (244 -  77) * h)
  const b = Math.round(255 - (255 -  79) * h)
  return `rgb(${r},${g},${b})`
}

function showCellDetail(cell) {
  uni.showModal({
    title: `📊 ${cell.fullLabel}`,
    content: `素材数量：${cell.count}\n热度：${cell.heat}/100\n来自素材实时标签统计`,
    showCancel: false,
    confirmText: '知道了',
  })
}

//  Helpers 
function _parseDate(str) {
  if (!str) return null
  const d = new Date(str.replace(/\//g, '-'))
  return isNaN(d.getTime()) ? null : d
}
function _formatDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
}

onMounted(() => { loadData() })
onShow(() => { loadData() })
</script>

<style scoped>
/* 替代原生按钮 u-button */
.native-btn {
  margin-top: 24rpx;
  width: 280rpx;
  padding: 16rpx 0;
  background: #1677ff;
  border-radius: 12rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.native-btn:active { opacity: 0.85; }
.native-btn-text { color: #fff; font-size: 28rpx; font-weight: 600; }

/* 加载中 */
.loading-text { font-size: 26rpx; color: #888; }

.page {
  min-height: 100vh;
  background: #f5f7fa;
  padding-bottom: 40px;
}

/* Empty state (no materials) */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 120rpx 48rpx 60rpx;
  min-height: 60vh;
}
.empty-icon  { font-size: 100rpx; margin-bottom: 24rpx; }
.empty-title { font-size: 34rpx; font-weight: 700; color: #1a1a1a; margin-bottom: 12rpx; }
.empty-sub   { font-size: 26rpx; color: #999; text-align: center; line-height: 1.6; }

/* Warning quick action row */
.quick-action-row {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 10rpx;
  margin-bottom: 16rpx;
}
.quick-action-btn {
  flex: 1;
  min-width: 200rpx;
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  gap: 8rpx;
  padding: 16rpx 12rpx;
  border-radius: 12rpx;
  border: 1rpx solid transparent;
}
.quick-action-btn:active { opacity: 0.75; }
.quick-action-btn--orange { background: #fff7e6; border-color: #ffd591; }
.quick-action-btn--red    { background: #fff1f0; border-color: #ffb8b8; }
.quick-action-btn--gray   { background: #f5f5f5; border-color: #d9d9d9; }
.qa-icon { font-size: 28rpx; }
.qa-text { font-size: 22rpx; font-weight: 600; color: #333; }

/* KPI cards */
.cards-row {
  display: flex;
  flex-direction: row;
  gap: 12rpx;
  padding: 20rpx 24rpx 0;
}
.kpi-card {
  flex: 1;
  border-radius: 16rpx;
  padding: 20rpx 8rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6rpx;
}
.kpi-card--blue   { background: #e6f0ff; }
.kpi-card--green  { background: #f6ffed; }
.kpi-card--orange { background: #fff7e6; }
.kpi-card--red    { background: #fff1f0; }
.kpi-card--purple { background: #f9f0ff; }
.kpi-num {
  font-size: 32rpx;
  font-weight: 800;
  color: #1a1a1a;
  line-height: 1.1;
}
.kpi-label { font-size: 20rpx; color: #666; }

/* Stats grid */
.stats-grid {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 12rpx;
  padding: 16rpx 24rpx 0;
}
.stat-card {
  flex: 1;
  min-width: 110rpx;
  border-radius: 16rpx;
  padding: 20rpx 12rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6rpx;
}
.stat-card:active { opacity: 0.8; }
.stat-card--blue   { background: #e6f0ff; }
.stat-card--green  { background: #f6ffed; }
.stat-card--gray   { background: #f5f5f5; }
.stat-card--orange { background: #fff7e6; }
.stat-card--red    { background: #fff1f0; }
.stat-card--purple { background: #f9f0ff; }
.stat-num   { font-size: 40rpx; font-weight: 800; color: #1a1a1a; line-height: 1.1; }
.stat-label { font-size: 22rpx; color: #666; }

/* Chart sections */
.chart-section {
  background: #fff;
  border-radius: 16rpx;
  margin: 16rpx 24rpx 0;
  padding: 20rpx 24rpx 24rpx;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.06);
}
.chart-header { margin-bottom: 16rpx; }
.chart-title {
  font-size: 28rpx;
  font-weight: 700;
  color: #1a1a1a;
}
.chart-canvas {
  width: 280px;
  height: 280px;
  display: block;
  margin: 0 auto;
}
.chart-canvas--bar  { width: 100%; height: 180px; }
.chart-canvas--line { width: 100%; height: 160px; }

/* Empty chart state */
.empty-chart {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 48rpx 24rpx;
  gap: 12rpx;
}
.empty-chart-icon { font-size: 56rpx; }
.empty-chart-text { font-size: 24rpx; color: #aaa; text-align: center; }

/* Pie legend */
.pie-wrap {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 16rpx;
  flex-wrap: wrap;
  justify-content: center;
}
.pie-legend {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
  flex-shrink: 0;
}
.legend-item {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 8rpx;
}
.legend-dot {
  width: 20rpx;
  height: 20rpx;
  border-radius: 50%;
  flex-shrink: 0;
}
.legend-text { font-size: 20rpx; color: #555; }

/* Bar legend */
.bar-legend-row {
  display: flex;
  flex-direction: row;
  justify-content: center;
  gap: 24rpx;
  margin-top: 8rpx;
}
.bar-legend-item {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 6rpx;
}
.bar-legend-dot { width: 18rpx; height: 18rpx; border-radius: 4rpx; }
.bar-legend-text { font-size: 20rpx; color: #666; }

/* Profit card */
.profit-card {
  background: #fff;
  border-radius: 16rpx;
  margin: 16rpx 24rpx 0;
  padding: 24rpx;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.06);
}
.profit-header {
  display: flex; flex-direction: row; align-items: center;
  justify-content: space-between; margin-bottom: 16rpx;
}
.profit-title { font-size: 28rpx; font-weight: 700; color: #1a1a1a; }
.cost-rate-wrap {
  display: flex; flex-direction: row; align-items: center; gap: 6rpx;
  background: #f5f7fa; border-radius: 8rpx; padding: 6rpx 12rpx;
}
.cost-rate-label { font-size: 22rpx; color: #888; }
.cost-rate-input { width: 64rpx; font-size: 26rpx; font-weight: 700; color: #1677ff; text-align: center; border: none; }
.cost-rate-unit  { font-size: 22rpx; color: #888; }
.profit-row-group { display: flex; flex-direction: column; gap: 0; }
.profit-row {
  display: flex; flex-direction: row; justify-content: space-between; align-items: center;
  padding: 14rpx 0; border-bottom: 1rpx solid #f0f0f0;
}
.profit-row:last-child { border-bottom: none; }
.profit-key  { font-size: 26rpx; color: #555; }
.profit-val  { font-size: 28rpx; font-weight: 700; color: #1a1a1a; }
.profit-val--cost   { color: #ff4d4f; }
.profit-val--profit { color: #52c41a; }

/* Warning list */
.list-section {
  background: #fff; border-radius: 16rpx;
  margin: 16rpx 24rpx 0; padding: 20rpx 24rpx;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.06);
}
.list-header {
  display: flex; flex-direction: row; justify-content: space-between; align-items: center;
  margin-bottom: 12rpx;
}
.list-title { font-size: 28rpx; font-weight: 700; color: #1a1a1a; }
.list-count {
  font-size: 24rpx; color: #888;
  background: #f5f7fa; padding: 4rpx 12rpx; border-radius: 999rpx;
}

/* Warning quick actions */
.warning-actions { display: flex; flex-direction: row; gap: 12rpx; align-items: center; }
.action-pill {
  padding: 6rpx 16rpx; border-radius: 999rpx; background: #f5f5f5;
  border: 1rpx solid #e0e6f0;
}
.action-pill:active { opacity: 0.7; }
.action-pill--blue { background: #e6f0ff; border-color: #91caff; }
.action-pill-text { font-size: 22rpx; color: #555; }
.action-pill-text--blue { color: #1677ff; }

/* Warning items */
.warning-item {
  display: flex; flex-direction: row; justify-content: space-between; align-items: center;
  padding: 14rpx 16rpx; border-radius: 10rpx; margin-bottom: 8rpx;
}
.warning-item:active { opacity: 0.8; }
.warning-item--red    { background: #fff1f0; border: 1rpx solid #ffb8b8; }
.warning-item--orange { background: #fff7e6; border: 1rpx solid #ffd591; }
.warning-item--gray   { background: #f5f5f5; border: 1rpx solid #e0e6f0; }
.warning-left  { display: flex; flex-direction: row; align-items: center; gap: 12rpx; }
.warning-badge {
  font-size: 20rpx; font-weight: 700; padding: 4rpx 12rpx;
  border-radius: 999rpx; flex-shrink: 0;
}
.badge--red    { background: #ff4d4f; color: #fff; }
.badge--orange { background: #faad14; color: #fff; }
.badge--gray   { background: #8c8c8c; color: #fff; }
.warning-info  { display: flex; flex-direction: column; gap: 2rpx; }
.warning-right { display: flex; flex-direction: column; align-items: flex-end; gap: 6rpx; }
.warning-quick {
  background: #fff; border: 1rpx solid #d9d9d9; border-radius: 999rpx;
  padding: 4rpx 16rpx;
}
.warning-quick:active { background: #f0f5ff; }
.warning-quick-text { font-size: 22rpx; color: #1677ff; }

/* Alert items (expiry lists) */
.alert-item {
  display: flex; flex-direction: row; justify-content: space-between; align-items: center;
  padding: 14rpx 16rpx; border-radius: 10rpx; margin-bottom: 8rpx;
}
.alert-item--orange { background: #fff7e6; border: 1rpx solid #ffd591; }
.alert-item--red    { background: #fff1f0; border: 1rpx solid #ffb8b8; }
.alert-item--purple { background: #f9f0ff; border: 1rpx solid #d3adf7; }
.alert-info  { display: flex; flex-direction: column; gap: 4rpx; }
.alert-name  { font-size: 26rpx; font-weight: 600; color: #1a1a1a; }
.alert-price { font-size: 22rpx; color: #e4393c; }
.alert-right { display: flex; flex-direction: column; align-items: flex-end; gap: 4rpx; }
.alert-days  { font-size: 24rpx; font-weight: 700; color: #d46b08; }
.alert-days.expired   { color: #f5222d; }
.alert-days.pending   { color: #8c8c8c; }
.alert-days.low-stock { color: #722ed1; }
.alert-date  { font-size: 20rpx; color: #aaa; }

/* Heatmap */
.heatmap-section {
  background: #fff; border-radius: 16rpx;
  margin: 16rpx 24rpx 24rpx; padding: 20rpx 24rpx;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.06);
}
.tab-pills { display: flex; flex-direction: row; gap: 8rpx; }
.tab-pill {
  padding: 6rpx 20rpx; border-radius: 999rpx; font-size: 22rpx; color: #888;
  background: #f5f7fa; border: 1rpx solid #e0e6f0;
}
.tab-pill--active { background: #1677ff; color: #fff; border-color: #1677ff; }
.heatmap-scroll { width: 100%; margin-bottom: 12rpx; }
.heatmap-grid { display: flex; flex-direction: row; flex-wrap: nowrap; gap: 8rpx; padding-bottom: 4rpx; }
.heatmap-cell {
  flex-shrink: 0; width: 100rpx; height: 100rpx; border-radius: 10rpx;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4rpx;
}
.heatmap-cell:active { opacity: 0.8; }
.heatmap-label { font-size: 20rpx; color: #333; font-weight: 600; text-align: center; padding: 0 4rpx; }
.heatmap-count { font-size: 18rpx; color: #555; }
.heatmap-legend { display: flex; flex-direction: row; align-items: center; gap: 12rpx; justify-content: center; }
.legend-text-sm { font-size: 20rpx; color: #888; }
.legend-bar { width: 160rpx; height: 12rpx; border-radius: 6rpx; background: linear-gradient(to right, #e8f4ff, #ff4d4f); }

/* Loading */
.loading-wrap { display: flex; justify-content: center; padding: 60rpx; }
</style>
