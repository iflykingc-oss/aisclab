<template>
  <div class="data-analysis">
    <!-- 页面标题 -->
    <div class="page-header">
      <div>
        <h1 class="page-title">数据分析</h1>
        <p class="page-subtitle">多维数据洞察，驱动精细化运营</p>
      </div>
      <div class="header-actions">
        <el-button :icon="Download" size="default" @click="exportData">导出报表</el-button>
      </div>
    </div>

    <!-- 高级筛选栏 -->
    <el-card class="filter-card" shadow="never">
      <el-form :model="filters" inline class="filter-form">
        <el-form-item label="时间范围">
          <el-date-picker
            v-model="filters.dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            style="width: 240px"
            size="default"
            value-format="YYYY-MM-DD"
          />
        </el-form-item>
        <el-form-item label="门店维度">
          <el-select v-model="filters.store" placeholder="全部门店" style="width: 180px" clearable>
            <el-option label="全部门店" value="" />
            <el-option v-for="s in storeOptions" :key="s" :label="s" :value="s" />
          </el-select>
        </el-form-item>
        <el-form-item label="城市">
          <el-select v-model="filters.city" placeholder="全部城市" style="width: 140px" clearable>
            <el-option label="全部城市" value="" />
            <el-option v-for="c in cityOptions" :key="c" :label="c" :value="c" />
          </el-select>
        </el-form-item>
        <el-form-item label="指标类型">
          <el-select v-model="filters.metricType" placeholder="全部指标" style="width: 140px" clearable>
            <el-option label="全部指标" value="" />
            <el-option label="用户指标" value="user" />
            <el-option label="素材指标" value="material" />
            <el-option label="AI 指标" value="ai" />
            <el-option label="合规指标" value="compliance" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :icon="Search" @click="applyFilter">查询</el-button>
          <el-button :icon="Refresh" @click="resetFilter">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 核心指标卡片 -->
    <div class="metric-grid">
      <div v-for="(m, idx) in metrics" :key="idx" class="metric-card" :style="{ '--metric-color': m.color }">
        <div class="metric-icon" :style="{ background: m.bgColor }">
          <el-icon :size="20" :color="m.color"><component :is="m.icon" /></el-icon>
        </div>
        <div class="metric-info">
          <div class="metric-label">{{ m.label }}</div>
          <div class="metric-value">
            <span class="num">{{ m.formattedValue }}</span>
            <span class="unit">{{ m.unit }}</span>
          </div>
          <div class="metric-trend" :class="m.trend >= 0 ? 'up' : 'down'">
            <el-icon :size="14"><component :is="m.trend >= 0 ? 'CaretTop' : 'CaretBottom'" /></el-icon>
            <span>{{ Math.abs(m.trend) }}%</span>
            <span class="vs-label">vs 上期</span>
          </div>
        </div>
        <div class="metric-progress">
          <div class="progress-track">
            <div class="progress-fill" :style="{ width: m.progressPercent + '%', background: m.color }"></div>
          </div>
          <div class="progress-label">目标达成 {{ m.progressPercent }}%</div>
        </div>
      </div>
    </div>

    <!-- 图表区 -->
    <el-row :gutter="16" class="chart-row">
      <el-col :span="16">
        <el-card class="chart-card" shadow="never">
          <template #header>
            <div class="card-header">
              <div class="card-title">
                <span class="dot" style="background: #4F6EF7"></span>
                核心指标趋势
              </div>
              <el-radio-group v-model="chartMetric" size="small">
                <el-radio-button value="activeUsers">活跃用户</el-radio-button>
                <el-radio-button value="materialCreated">素材产出</el-radio-button>
                <el-radio-button value="aiCalls">AI 调用</el-radio-button>
              </el-radio-group>
            </div>
          </template>
          <div ref="lineChartRef" class="chart-container" style="height: 300px"></div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card class="chart-card" shadow="never">
          <template #header>
            <div class="card-title">
              <span class="dot" style="background: #10B981"></span>
              门店 TOP5 排行
            </div>
          </template>
          <div class="ranking-list">
            <div v-for="(store, idx) in topStores" :key="idx" class="ranking-item">
              <div class="rank-badge" :class="idx < 3 ? 'top3' : ''">{{ idx + 1 }}</div>
              <div class="rank-info">
                <div class="rank-name">{{ store.storeName }}</div>
                <div class="rank-city">{{ store.city }}</div>
              </div>
              <div class="rank-score">
                <div class="score-value">{{ store.score }}</div>
                <div class="score-trend" :class="store.trend >= 0 ? 'up' : 'down'">
                  {{ store.trend >= 0 ? '↑' : '↓' }}{{ Math.abs(store.trend) }}%
                </div>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 核心指标对比表 -->
    <el-card class="table-card" shadow="never">
      <template #header>
        <div class="card-title">
          <span class="dot" style="background: #8B5CF6"></span>
          核心指标对比
        </div>
      </template>
      <el-table :data="comparisonData" stripe style="width: 100%" size="default">
        <el-table-column prop="metric" label="指标" min-width="150" fixed>
          <template #default="{ row }">
            <span class="metric-name">{{ row.metric }}</span>
          </template>
        </el-table-column>
        <el-table-column label="当前值" min-width="120">
          <template #default="{ row }">
            <span class="val-current">{{ row.formattedCurrent }}</span>
            <span class="val-unit">{{ row.unit }}</span>
          </template>
        </el-table-column>
        <el-table-column label="上期" min-width="100">
          <template #default="{ row }">
            <span class="val-previous">{{ row.formattedPrevious }}</span>
          </template>
        </el-table-column>
        <el-table-column label="目标" min-width="100">
          <template #default="{ row }">
            <span class="val-target">{{ row.formattedTarget }}</span>
          </template>
        </el-table-column>
        <el-table-column label="环比" min-width="100">
          <template #default="{ row }">
            <span class="trend-badge" :class="getTrendClass(row.trend)">
              <el-icon :size="12"><component :is="row.trend >= 0 ? 'CaretTop' : 'CaretBottom'" /></el-icon>
              {{ row.trend >= 0 ? '+' : '' }}{{ row.trend }}%
            </span>
          </template>
        </el-table-column>
        <el-table-column label="目标达成" min-width="160">
          <template #default="{ row }">
            <div class="achievement">
              <el-progress
                :percentage="Math.min(Math.round((row.current / row.target) * 100), 100)"
                :color="getProgressColor(row.current / row.target)"
                :stroke-width="8"
                :show-text="false"
              />
              <span class="achievement-text">{{ Math.round((row.current / row.target) * 100) }}%</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="状态" min-width="90" align="center">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)" size="small" effect="light">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 门店维度对比表 -->
    <el-card class="table-card" shadow="never" style="margin-top: 16px">
      <template #header>
        <div class="card-header">
          <div class="card-title">
            <span class="dot" style="background: #F59E0B"></span>
            门店维度对比
          </div>
          <el-radio-group v-model="storeSortKey" size="small" @change="sortStores">
            <el-radio-button value="materialCount">素材数</el-radio-button>
            <el-radio-button value="aiCalls">AI 调用</el-radio-button>
            <el-radio-button value="activeUsers">活跃用户</el-radio-button>
          </el-radio-group>
        </div>
      </template>
      <el-table :data="sortedStoreData" stripe style="width: 100%">
        <el-table-column label="排名" width="70" align="center">
          <template #default="{ $index }">
            <span class="rank-cell" :class="$index < 3 ? 'top3' : ''">{{ $index + 1 }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="storeName" label="门店" min-width="160" />
        <el-table-column prop="city" label="城市" width="80" align="center" />
        <el-table-column label="素材数量" width="110" align="right">
          <template #default="{ row }">
            <span class="table-val">{{ row.materialCount.toLocaleString() }}</span>
          </template>
        </el-table-column>
        <el-table-column label="审核通过率" width="120" align="center">
          <template #default="{ row }">
            <span class="pass-rate" :style="{ color: row.auditPassRate >= 96 ? '#10B981' : row.auditPassRate >= 95 ? '#F59E0B' : '#EF4444' }">
              {{ row.auditPassRate }}%
            </span>
          </template>
        </el-table-column>
        <el-table-column label="AI 调用" width="110" align="right">
          <template #default="{ row }">
            <span class="table-val">{{ row.aiCalls.toLocaleString() }}</span>
          </template>
        </el-table-column>
        <el-table-column label="活跃用户" width="100" align="right">
          <template #default="{ row }">
            <span class="table-val">{{ row.activeUsers }}</span>
          </template>
        </el-table-column>
        <el-table-column label="共享数" width="90" align="right">
          <template #default="{ row }">
            <span class="table-val">{{ row.shareCount }}</span>
          </template>
        </el-table-column>
        <el-table-column label="趋势" width="100" align="center">
          <template #default="{ row }">
            <span class="store-trend" :class="row.trend >= 0 ? 'up' : 'down'">
              {{ row.trend >= 0 ? '↑' : '↓' }} {{ Math.abs(row.trend) }}%
            </span>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 周度对比 -->
    <el-card class="table-card" shadow="never" style="margin-top: 16px">
      <template #header>
        <div class="card-title">
          <span class="dot" style="background: #06B6D4"></span>
          周度数据对比
        </div>
      </template>
      <el-table :data="weeklyData" stripe>
        <el-table-column prop="week" label="周期" width="100" align="center" />
        <el-table-column label="时间范围" width="140" align="center">
          <template #default="{ row }">{{ row.startDate }} ~ {{ row.endDate }}</template>
        </el-table-column>
        <el-table-column label="活跃用户" width="120" align="right">
          <template #default="{ row }"><span class="table-val">{{ row.activeUsers.toLocaleString() }}</span></template>
        </el-table-column>
        <el-table-column label="素材创建" width="120" align="right">
          <template #default="{ row }"><span class="table-val">{{ row.materialCreated.toLocaleString() }}</span></template>
        </el-table-column>
        <el-table-column label="AI 调用" width="120" align="right">
          <template #default="{ row }"><span class="table-val">{{ row.aiCalls.toLocaleString() }}</span></template>
        </el-table-column>
        <el-table-column label="审核通过率" width="120" align="center">
          <template #default="{ row }"><span class="pass-rate" :style="{ color: row.auditPassRate >= 96 ? '#10B981' : '#F59E0B' }">{{ row.auditPassRate }}%</span></template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick, watch } from 'vue'
import * as echarts from 'echarts'
import {
  Search, Refresh, Download, CaretTop, CaretBottom,
  UserFilled, Document, Cpu, TrendCharts, Check, Collection
} from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import {
  metricComparisons, storeMetricsData, weeklyComparisons,
  timeSeriesData, type MetricComparison, type StoreMetrics,
  type WeeklyComparison, type TimeSeriesData
} from '../../data/mockData'

// Filters
const filters = ref({
  dateRange: null as [string, string] | null,
  store: '',
  city: '',
  metricType: ''
})

const storeOptions = computed(() => [...new Set(storeMetricsData.map(s => s.storeName))])
const cityOptions = computed(() => [...new Set(storeMetricsData.map(s => s.city))])

// Core metrics cards
interface MetricCard {
  label: string
  value: number
  formattedValue: string
  unit: string
  trend: number
  target: number
  progressPercent: number
  color: string
  bgColor: string
  icon: string
}

const metrics = ref<MetricCard[]>([
  { label: '活跃用户', value: 2846, formattedValue: '2,846', unit: '人', trend: 15.3, target: 3000, progressPercent: 95, color: '#4F6EF7', bgColor: '#EEF0FF', icon: 'UserFilled' },
  { label: '素材产出', value: 580, formattedValue: '580', unit: '个', trend: 12.8, target: 600, progressPercent: 97, color: '#10B981', bgColor: '#D1FAE5', icon: 'Document' },
  { label: 'AI 调用', value: 2700, formattedValue: '2,700', unit: '次', trend: 18.8, target: 3000, progressPercent: 90, color: '#8B5CF6', bgColor: '#EDE9FE', icon: 'Cpu' },
  { label: '审核通过率', value: 96.8, formattedValue: '96.8', unit: '%', trend: 1.7, target: 98, progressPercent: 99, color: '#F59E0B', bgColor: '#FEF3C7', icon: 'Check' },
  { label: '共享率', value: 32.5, formattedValue: '32.5', unit: '%', trend: 14.8, target: 40, progressPercent: 81, color: '#06B6D4', bgColor: '#CFFAFE', icon: 'Collection' },
  { label: '培训完成', value: 65.2, formattedValue: '65.2', unit: '%', trend: 11.1, target: 80, progressPercent: 82, color: '#EC4899', bgColor: '#FCE7F3', icon: 'TrendCharts' }
])

// Charts
const lineChartRef = ref<HTMLElement>()
let lineChart: echarts.ECharts | null = null
const chartMetric = ref('activeUsers')

const metricMap: Record<string, { key: keyof TimeSeriesData; label: string; color: string }> = {
  activeUsers: { key: 'activeUsers', label: '活跃用户', color: '#4F6EF7' },
  materialCreated: { key: 'materialCreated', label: '素材产出', color: '#10B981' },
  aiCalls: { key: 'aiCalls', label: 'AI 调用', color: '#8B5CF6' }
}

function initLineChart() {
  if (!lineChartRef.value) return
  if (lineChart) lineChart.dispose()
  lineChart = echarts.init(lineChartRef.value)
  updateLineChart()
}

function updateLineChart() {
  if (!lineChart) return
  const metric = metricMap[chartMetric.value]
  const option: echarts.EChartsOption = {
    tooltip: { trigger: 'axis', formatter: (p: any) => `${metric.label}: ${p[0].value.toLocaleString()}` },
    grid: { left: 60, right: 20, top: 20, bottom: 40 },
    xAxis: {
      type: 'category', data: timeSeriesData.map(d => d.date),
      axisLine: { lineStyle: { color: '#E2E8F0' } },
      axisLabel: { color: '#64748B', fontSize: 11 },
      axisTick: { show: false }
    },
    yAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: '#F1F5F9', type: 'dashed' } },
      axisLabel: { color: '#94A3B8', fontSize: 11 }
    },
    series: [{
      name: metric.label, type: 'line', smooth: true, showSymbol: true, symbolSize: 6,
      data: timeSeriesData.map(d => d[metric.key] as number),
      lineStyle: { width: 3, color: metric.color },
      itemStyle: { color: metric.color },
      areaStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: metric.color + '25' },
          { offset: 1, color: metric.color + '00' }
        ])
      }
    }],
    animationDuration: 1000
  }
  lineChart.setOption(option, true)
}

watch(chartMetric, () => updateLineChart())

// Comparison table data
const comparisonData = computed(() =>
  metricComparisons.map(m => ({
    ...m,
    formattedCurrent: typeof m.current === 'number' && m.current % 1 !== 0 ? m.current.toFixed(1) : m.current.toLocaleString(),
    formattedPrevious: typeof m.previous === 'number' && m.previous % 1 !== 0 ? m.previous.toFixed(1) : m.previous.toLocaleString(),
    formattedTarget: typeof m.target === 'number' && m.target % 1 !== 0 ? m.target.toFixed(1) : m.target.toLocaleString()
  }))
)

// Store data
const storeSortKey = ref('materialCount')
const sortedStoreData = computed(() =>
  [...storeMetricsData].sort((a, b) => (b as any)[storeSortKey.value] - (a as any)[storeSortKey.value])
)

function sortStores() {
  // computed handles it
}

// Top stores
const topStores = computed(() =>
  storeMetricsData
    .sort((a, b) => {
      const scoreA = a.materialCount * 0.3 + a.aiCalls * 0.001 + a.activeUsers * 0.5
      const scoreB = b.materialCount * 0.3 + b.aiCalls * 0.001 + b.activeUsers * 0.5
      return scoreB - scoreA
    })
    .slice(0, 5)
    .map(s => ({
      ...s,
      score: Math.round((s.materialCount * 0.3 + s.aiCalls * 0.001 + s.activeUsers * 0.5) * 10) / 10,
      trend: s.trend
    }))
)

// Weekly data
const weeklyData = ref<WeeklyComparison[]>(weeklyComparisons)

// Helpers
function getTrendClass(trend: number): string {
  if (trend >= 10) return 'trend-good'
  if (trend >= 0) return 'trend-warning'
  return 'trend-danger'
}

function getProgressColor(ratio: number): string {
  if (ratio >= 0.9) return '#10B981'
  if (ratio >= 0.7) return '#F59E0B'
  return '#EF4444'
}

function getStatusType(status: string): string {
  const map: Record<string, string> = { good: 'success', warning: 'warning', danger: 'danger' }
  return map[status] || 'info'
}

function getStatusText(status: string): string {
  const map: Record<string, string> = { good: '优秀', warning: '警告', danger: '危险' }
  return map[status] || '正常'
}

function applyFilter() {
  ElMessage.success('筛选条件已应用')
  // In production, this would fetch data from API
}

function resetFilter() {
  filters.value = { dateRange: null, store: '', city: '', metricType: '' }
  ElMessage.info('筛选条件已重置')
}

function exportData() {
  ElMessage.success('报表导出中，请稍后在「报表中心」查看')
}

function handleResize() {
  lineChart?.resize()
}

onMounted(() => {
  nextTick(() => {
    initLineChart()
  })
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  lineChart?.dispose()
})
</script>

<style scoped>
.data-analysis {
  padding: 20px 24px;
  background: #F1F5F9;
  min-height: 100vh;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  margin-bottom: 16px;
}

.page-title {
  margin: 0;
  font-size: 24px;
  font-weight: 700;
  color: #0F172A;
}

.page-subtitle {
  margin: 4px 0 0;
  font-size: 13px;
  color: #64748B;
}

.header-actions {
  display: flex;
  gap: 8px;
}

/* Filter card */
.filter-card {
  border: 1px solid #E2E8F0;
  border-radius: 12px;
  margin-bottom: 16px;
}

.filter-card :deep(.el-card__body) {
  padding: 16px 20px;
}

.filter-form {
  display: flex;
  flex-wrap: wrap;
  gap: 0;
}

.filter-form :deep(.el-form-item) {
  margin-right: 16px;
  margin-bottom: 0;
}

.filter-form :deep(.el-form-item__label) {
  font-size: 13px;
  color: #64748B;
  font-weight: 500;
}

/* Metric grid */
.metric-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 12px;
  margin-bottom: 16px;
}

.metric-card {
  background: #fff;
  border-radius: 12px;
  padding: 18px;
  border: 1px solid #E2E8F0;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  position: relative;
  overflow: hidden;
}

.metric-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: var(--metric-color);
}

.metric-icon {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 12px;
}

.metric-label {
  font-size: 12px;
  color: #64748B;
  margin-bottom: 6px;
}

.metric-value {
  display: flex;
  align-items: baseline;
  gap: 3px;
  margin-bottom: 8px;
}

.metric-value .num {
  font-size: 22px;
  font-weight: 700;
  color: #0F172A;
  font-variant-numeric: tabular-nums;
}

.metric-value .unit {
  font-size: 12px;
  color: #94A3B8;
}

.metric-trend {
  display: flex;
  align-items: center;
  gap: 2px;
  font-size: 12px;
  font-weight: 600;
  margin-bottom: 10px;
}

.metric-trend.up { color: #10B981; }
.metric-trend.down { color: #EF4444; }

.vs-label {
  font-size: 11px;
  font-weight: 400;
  opacity: 0.7;
  margin-left: 2px;
}

.metric-progress {
  margin-top: auto;
}

.progress-track {
  height: 4px;
  background: #F1F5F9;
  border-radius: 2px;
  overflow: hidden;
  margin-bottom: 4px;
}

.progress-fill {
  height: 100%;
  border-radius: 2px;
  transition: width 0.8s ease;
}

.progress-label {
  font-size: 10px;
  color: #94A3B8;
}

/* Charts */
.chart-row {
  margin-bottom: 16px;
}

.chart-card {
  border: 1px solid #E2E8F0;
  border-radius: 12px;
  overflow: hidden;
}

.chart-card :deep(.el-card__header) {
  padding: 14px 20px;
  border-bottom: 1px solid #F1F5F9;
}

.chart-card :deep(.el-card__body) {
  padding: 16px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 600;
  color: #1E293B;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  display: inline-block;
}

.chart-container {
  width: 100%;
}

/* Ranking list */
.ranking-list {
  padding: 8px 16px 16px;
}

.ranking-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px solid #F8FAFC;
}

.ranking-item:last-child {
  border-bottom: none;
}

.rank-badge {
  width: 24px;
  height: 24px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
  color: #64748B;
  background: #F1F5F9;
  flex-shrink: 0;
}

.rank-badge.top3 {
  background: linear-gradient(135deg, #4F6EF7, #8B5CF6);
  color: #fff;
}

.rank-info {
  flex: 1;
  min-width: 0;
}

.rank-name {
  font-size: 13px;
  font-weight: 600;
  color: #1E293B;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.rank-city {
  font-size: 11px;
  color: #94A3B8;
}

.rank-score {
  text-align: right;
}

.score-value {
  font-size: 16px;
  font-weight: 700;
  color: #1E293B;
}

.score-trend {
  font-size: 11px;
  font-weight: 500;
}

.score-trend.up { color: #10B981; }
.score-trend.down { color: #EF4444; }

/* Tables */
.table-card {
  border: 1px solid #E2E8F0;
  border-radius: 12px;
  overflow: hidden;
}

.table-card :deep(.el-card__header) {
  padding: 14px 20px;
  border-bottom: 1px solid #F1F5F9;
}

.table-card :deep(.el-table) {
  font-size: 13px;
}

.table-card :deep(.el-table th) {
  background: #F8FAFC;
  color: #475569;
  font-weight: 600;
  font-size: 12px;
}

.table-val {
  font-variant-numeric: tabular-nums;
  font-weight: 500;
  color: #1E293B;
}

.pass-rate {
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.rank-cell {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 700;
}

.rank-cell.top3 {
  background: linear-gradient(135deg, #4F6EF7, #8B5CF6);
  color: #fff;
}

.trend-badge {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
}

.trend-good { color: #10B981; background: rgba(16, 185, 129, 0.08); }
.trend-warning { color: #F59E0B; background: rgba(245, 158, 11, 0.08); }
.trend-danger { color: #EF4444; background: rgba(239, 68, 68, 0.08); }

.achievement {
  display: flex;
  align-items: center;
  gap: 8px;
}

.achievement-text {
  font-size: 12px;
  font-weight: 600;
  color: #475569;
  min-width: 36px;
}

.store-trend {
  font-weight: 600;
  font-size: 12px;
}

.store-trend.up { color: #10B981; }
.store-trend.down { color: #EF4444; }

/* Responsive */
@media (max-width: 1400px) {
  .metric-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

@media (max-width: 992px) {
  .metric-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
