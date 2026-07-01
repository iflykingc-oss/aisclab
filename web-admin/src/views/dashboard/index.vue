<template>
  <div class="dashboard-container">
    <el-skeleton :loading="loading" animated :rows="10">
      <template #default>
        <!-- KPI Cards -->
        <el-row :gutter="20" style="margin-bottom: 20px;">
          <el-col :span="6" v-for="(card, index) in kpiCards" :key="index">
            <el-card shadow="hover" class="kpi-card" :body-style="{ padding: '20px' }">
              <div class="card-header">
                <span class="card-title">{{ card.title }}</span>
                <el-tag :type="card.trend >= 0 ? 'success' : 'danger'" size="small" effect="light">
                  {{ card.trend >= 0 ? '+' : '' }}{{ card.trend }}%
                </el-tag>
              </div>
              <div class="card-value">{{ card.value }}</div>
              <div class="card-desc">{{ card.desc }}</div>
            </el-card>
          </el-col>
        </el-row>

        <!-- Charts Row -->
        <el-row :gutter="20" style="margin-bottom: 20px;">
          <el-col :span="16">
            <el-card shadow="hover">
              <template #header>
                <div class="chart-header">
                  <span>流量趋势 (近 7 天)</span>
                  <el-radio-group v-model="chartPeriod" size="small" @change="updateTrafficChart">
                    <el-radio-button label="week">近一周</el-radio-button>
                    <el-radio-button label="month">近一月</el-radio-button>
                  </el-radio-group>
                </div>
              </template>
              <div ref="trafficChartRef" style="height: 300px;"></div>
            </el-card>
          </el-col>
          <el-col :span="8">
            <el-card shadow="hover">
              <template #header><span>素材类型分布</span></template>
              <div ref="pieChartRef" style="height: 300px;"></div>
            </el-card>
          </el-col>
        </el-row>

        <!-- Recent Activity -->
        <el-card shadow="hover">
          <template #header><span>最近活跃记录</span></template>
          <el-table :data="recentActivity" stripe style="width: 100%">
            <el-table-column label="用户" width="180">
              <template #default="{ row }">
                <div class="user-cell">
                  <el-avatar :size="28" :style="{ backgroundColor: row.color }">{{ row.name[0] }}</el-avatar>
                  <span style="margin-left: 8px">{{ row.name }}</span>
                </div>
              </template>
            </el-table-column>
            <el-table-column prop="action" label="操作" />
            <el-table-column prop="target" label="目标" />
            <el-table-column prop="time" label="时间" width="180" />
            <el-table-column label="状态" width="100">
              <template #default="{ row }">
                <el-tag :type="row.status === '成功' ? 'success' : 'warning'" size="small">{{ row.status }}</el-tag>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </template>
    </el-skeleton>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'

const loading = ref(true)
const trafficChartRef = ref<HTMLDivElement | null>(null)
const pieChartRef = ref<HTMLDivElement | null>(null)
const chartPeriod = ref('week')
let trafficChart: echarts.ECharts | null = null
let pieChart: echarts.ECharts | null = null

// Mock Data
const kpiCards = ref([
  { title: '素材总量', value: '12,543', trend: 12.5, desc: '较昨日新增 342' },
  { title: 'AI 调用次数', value: '8,921', trend: 24.8, desc: '较昨日增加 1,200' },
  { title: '待审核', value: '23', trend: -5.2, desc: '较昨日减少 2' },
  { title: '活跃门店', value: '156', trend: 8.1, desc: '较上周增加 12' },
])

const recentActivity = ref([
  { name: 'Admin', color: '#409EFF', action: '上传素材', target: '双 11 促销海报.psd', time: '2 分钟前', status: '成功' },
  { name: 'Boss', color: '#67C23A', action: '审核通过', target: '新品文案 V2', time: '15 分钟前', status: '成功' },
  { name: 'Shop A', color: '#E6A23C', action: 'AI 生成文案', target: '夏季清凉饮', time: '1 小时前', status: '成功' },
  { name: 'Shop B', color: '#F56C6C', action: '下载素材', target: '通用背景图.jpg', time: '2 小时前', status: '失败' },
  { name: 'Admin', color: '#409EFF', action: '修改权限', target: 'Shop C 角色', time: '3 小时前', status: '成功' },
])

const trafficData = {
  week: { x: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'], y: [120, 132, 101, 134, 90, 230, 210] },
  month: { x: Array.from({length: 30}, (_, i) => `${i+1}日`), y: Array.from({length: 30}, () => Math.floor(Math.random() * 200 + 100)) },
}

const updateTrafficChart = () => {
  if (!trafficChart) return
  const data = trafficData[chartPeriod.value as keyof typeof trafficData]
  trafficChart.setOption({
    xAxis: { data: data.x },
    series: [{ data: data.y }],
  })
}

const handleResize = () => {
  trafficChart?.resize()
  pieChart?.resize()
}

onMounted(() => {
  setTimeout(() => {
    loading.value = false
    // Init Traffic Chart
    if (trafficChartRef.value) {
      trafficChart = echarts.init(trafficChartRef.value)
      trafficChart.setOption({
        tooltip: { trigger: 'axis' },
        grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
        xAxis: { type: 'category', boundaryGap: false, data: trafficData.week.x },
        yAxis: { type: 'value' },
        series: [{
          name: '调用次数', type: 'line', smooth: true, showSymbol: false,
          areaStyle: { opacity: 0.3, color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: 'rgba(64,158,255,0.5)' }, { offset: 1, color: 'rgba(64,158,255,0.05)' }]) },
          itemStyle: { color: '#409EFF' }, data: trafficData.week.y
        }]
      })
    }
    // Init Pie Chart
    if (pieChartRef.value) {
      pieChart = echarts.init(pieChartRef.value)
      pieChart.setOption({
        tooltip: { trigger: 'item' },
        legend: { bottom: '5%', left: 'center' },
        series: [{
          name: '素材类型', type: 'pie', radius: ['40%', '70%'], avoidLabelOverlap: false,
          itemStyle: { borderRadius: 10, borderColor: '#fff', borderWidth: 2 },
          label: { show: false, position: 'center' },
          emphasis: { label: { show: true, fontSize: 20, fontWeight: 'bold' } },
          data: [
            { value: 1048, name: '海报' }, { value: 735, name: '文案' },
            { value: 580, name: '视频' }, { value: 484, name: 'H5' }, { value: 300, name: '其他' }
          ]
        }]
      })
    }
    window.addEventListener('resize', handleResize)
  }, 800)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  trafficChart?.dispose()
  pieChart?.dispose()
})
</script>

<style scoped>
.dashboard-container { padding: 20px; background: #f5f7fa; min-height: 100%; }
.kpi-card .card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
.kpi-card .card-title { color: #909399; font-size: 14px; }
.kpi-card .card-value { font-size: 28px; font-weight: bold; color: #303133; margin: 10px 0; }
.kpi-card .card-desc { color: #909399; font-size: 12px; }
.chart-header { display: flex; justify-content: space-between; align-items: center; }
.user-cell { display: flex; align-items: center; }
</style>
