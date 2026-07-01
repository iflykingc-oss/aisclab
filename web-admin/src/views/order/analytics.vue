<template>
  <div class="order-analytics-page">
    <el-card class="header-card">
      <div class="page-header">
        <h2>订单分析</h2>
        <p class="desc">订单趋势、转化率、热销商品分析</p>
      </div>
    </el-card>

    <!-- Stats Cards -->
    <el-row :gutter="16" class="stats-row">
      <el-col v-for="stat in statsCards" :key="stat.label" :span="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-label">{{ stat.label }}</div>
          <div class="stat-value">{{ stat.value }}</div>
          <div class="stat-trend" :class="stat.trend > 0 ? 'up' : 'down'">
            {{ stat.trend > 0 ? '+' : '' }}{{ stat.trend }}%
            <span>较上周</span>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- Charts Row -->
    <el-row :gutter="16">
      <el-col :span="16">
        <el-card shadow="never" class="chart-card">
          <template #header>
            <div class="card-header">
              <span>订单趋势</span>
              <el-radio-group v-model="trendRange" size="small">
                <el-radio-button label="7d">近7天</el-radio-button>
                <el-radio-button label="30d">近30天</el-radio-button>
                <el-radio-button label="90d">近90天</el-radio-button>
              </el-radio-group>
            </div>
          </template>
          <div ref="trendChartRef" class="chart-container" />
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card shadow="never" class="chart-card">
          <template #header>
            <span>平台分布</span>
          </template>
          <div ref="platformChartRef" class="chart-container" />
        </el-card>
      </el-col>
    </el-row>

    <!-- Second Row -->
    <el-row :gutter="16" style="margin-top: 16px">
      <el-col :span="12">
        <el-card shadow="never" class="chart-card">
          <template #header>
            <span>订单状态分布</span>
          </template>
          <div ref="statusChartRef" class="chart-container" />
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card shadow="never">
          <template #header>
            <span>热销商品 TOP 10</span>
          </template>
          <el-table :data="hotProducts" stripe size="small">
            <el-table-column type="index" label="排名" width="60" />
            <el-table-column prop="name" label="商品名称" />
            <el-table-column prop="quantity" label="销量" width="80" align="center" />
            <el-table-column prop="amount" label="金额" width="110" align="right">
              <template #default="{ row }">¥{{ row.amount.toFixed(2) }}</template>
            </el-table-column>
            <el-table-column prop="platform" label="平台" width="80">
              <template #default="{ row }">
                <el-tag size="small">{{ platformLabel(row.platform) }}</el-tag>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>

    <!-- Conversion Rate -->
    <el-card shadow="never" style="margin-top: 16px">
      <template #header>
        <span>转化漏斗</span>
      </template>
      <el-row :gutter="40" class="funnel-row">
        <el-col v-for="(step, idx) in funnelSteps" :key="idx" :span="4" class="funnel-step">
          <div class="funnel-bar" :style="{ height: step.height + 'px', background: step.color }">
            <span class="funnel-count">{{ step.count }}</span>
          </div>
          <div class="funnel-label">{{ step.label }}</div>
          <div class="funnel-rate">{{ step.rate }}</div>
        </el-col>
      </el-row>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch, nextTick } from "vue";
import { getOrderAnalytics } from "@/api/order";
import * as echarts from "echarts";

const trendRange = ref("7d");
const trendChartRef = ref<HTMLElement>();
const platformChartRef = ref<HTMLElement>();
const statusChartRef = ref<HTMLElement>();
let trendChart: echarts.ECharts | null = null;
let platformChart: echarts.ECharts | null = null;
let statusChart: echarts.ECharts | null = null;

const statsCards = ref([
  { label: "今日订单", value: "128", trend: 12.5 },
  { label: "今日金额", value: "¥15,680", trend: 8.3 },
  { label: "平均客单价", value: "¥122.5", trend: -2.1 },
  { label: "转化率", value: "3.8%", trend: 0.5 }
]);

const hotProducts = ref([
  { name: "春季新款连衣裙", quantity: 86, amount: 8600, platform: "doudian" },
  { name: "防晒霜SPF50+", quantity: 72, amount: 5040, platform: "taobao" },
  { name: "运动蓝牙耳机", quantity: 65, amount: 6500, platform: "jd" },
  { name: "儿童水彩笔套装", quantity: 58, amount: 1740, platform: "pinduoduo" },
  { name: "男士休闲T恤", quantity: 52, amount: 3120, platform: "doudian" },
  { name: "保温杯500ml", quantity: 48, amount: 2400, platform: "taobao" },
  { name: "手机支架桌面版", quantity: 45, amount: 900, platform: "kuaishou" },
  { name: "瑜伽垫加厚款", quantity: 42, amount: 2520, platform: "jd" },
  { name: "收纳箱三件套", quantity: 38, amount: 1900, platform: "pinduoduo" },
  { name: "护眼台灯LED", quantity: 35, amount: 2450, platform: "doudian" }
]);

const funnelSteps = ref([
  { label: "浏览", count: 12580, rate: "100%", height: 180, color: "#409eff" },
  { label: "加购", count: 3200, rate: "25.4%", height: 130, color: "#67c23a" },
  { label: "下单", count: 1580, rate: "49.4%", height: 90, color: "#e6a23c" },
  { label: "付款", count: 1280, rate: "81.0%", height: 65, color: "#f56c6c" },
  { label: "完成", count: 1150, rate: "89.8%", height: 50, color: "#909399" }
]);

function platformLabel(p: string) {
  const map: Record<string, string> = { doudian: "抖店", taobao: "淘宝", jd: "京东", pinduoduo: "拼多多", kuaishou: "快手" };
  return map[p] || p;
}

function generateDates(days: number) {
  const dates: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    dates.push(`${d.getMonth() + 1}/${d.getDate()}`);
  }
  return dates;
}

function generateRandomData(count: number, min: number, max: number) {
  return Array.from({ length: count }, () => Math.floor(Math.random() * (max - min) + min));
}

function initTrendChart() {
  if (!trendChartRef.value) return;
  trendChart = echarts.init(trendChartRef.value);
  const days = trendRange.value === "7d" ? 7 : trendRange.value === "30d" ? 30 : 90;
  const dates = generateDates(days);
  trendChart.setOption({
    tooltip: { trigger: "axis" },
    legend: { data: ["订单数", "金额"], top: 0 },
    grid: { left: 50, right: 20, bottom: 30, top: 40 },
    xAxis: { type: "category", data: dates },
    yAxis: [
      { type: "value", name: "订单数" },
      { type: "value", name: "金额(元)", position: "right" }
    ],
    series: [
      { name: "订单数", type: "bar", data: generateRandomData(days, 50, 200), itemStyle: { color: "#409eff" } },
      { name: "金额", type: "line", yAxisIndex: 1, data: generateRandomData(days, 5000, 30000), smooth: true, itemStyle: { color: "#67c23a" } }
    ]
  });
}

function initPlatformChart() {
  if (!platformChartRef.value) return;
  platformChart = echarts.init(platformChartRef.value);
  platformChart.setOption({
    tooltip: { trigger: "item" },
    legend: { bottom: 0 },
    series: [{
      type: "pie",
      radius: ["40%", "70%"],
      label: { show: true, formatter: "{b}: {d}%" },
      data: [
        { name: "抖店", value: 35 },
        { name: "淘宝", value: 28 },
        { name: "京东", value: 18 },
        { name: "拼多多", value: 12 },
        { name: "快手", value: 7 }
      ]
    }]
  });
}

function initStatusChart() {
  if (!statusChartRef.value) return;
  statusChart = echarts.init(statusChartRef.value);
  statusChart.setOption({
    tooltip: { trigger: "axis" },
    grid: { left: 80, right: 20, bottom: 30, top: 10 },
    xAxis: { type: "value" },
    yAxis: { type: "category", data: ["退款中", "已取消", "待付款", "待发货", "已发货", "已完成"] },
    series: [{
      type: "bar",
      data: [12, 28, 45, 68, 95, 210],
      itemStyle: {
        color: (params: any) => {
          const colors = ["#f56c6c", "#909399", "#e6a23c", "#409eff", "#67c23a", "#67c23a"];
          return colors[params.dataIndex];
        }
      }
    }]
  });
}

function handleResize() {
  trendChart?.resize();
  platformChart?.resize();
  statusChart?.resize();
}

watch(trendRange, () => {
  trendChart?.dispose();
  initTrendChart();
});

onMounted(async () => {
  await nextTick();
  initTrendChart();
  initPlatformChart();
  initStatusChart();
  window.addEventListener("resize", handleResize);

  try {
    const res = await getOrderAnalytics();
    if (res.code === 0 && res.data) {
      // Update stats from real data
    }
  } catch {
    // use mock data
  }
});

onUnmounted(() => {
  window.removeEventListener("resize", handleResize);
  trendChart?.dispose();
  platformChart?.dispose();
  statusChart?.dispose();
});
</script>

<style scoped>
.order-analytics-page { padding: 16px; }
.header-card { margin-bottom: 16px; }
.page-header h2 { margin: 0 0 4px; font-size: 20px; font-weight: 600; }
.page-header .desc { margin: 0; color: #909399; font-size: 13px; }
.stats-row { margin-bottom: 16px; }
.stat-card { text-align: center; }
.stat-label { font-size: 13px; color: #909399; margin-bottom: 8px; }
.stat-value { font-size: 24px; font-weight: 700; color: #303133; }
.stat-trend { font-size: 12px; margin-top: 8px; }
.stat-trend.up { color: #67c23a; }
.stat-trend.down { color: #f56c6c; }
.stat-trend span { color: #909399; margin-left: 4px; }
.chart-card { margin-bottom: 0; }
.card-header { display: flex; justify-content: space-between; align-items: center; }
.chart-container { width: 100%; height: 320px; }
.funnel-row { display: flex; justify-content: center; align-items: flex-end; padding: 20px 0; }
.funnel-step { display: flex; flex-direction: column; align-items: center; }
.funnel-bar { width: 80px; display: flex; align-items: center; justify-content: center; border-radius: 4px 4px 0 0; transition: height 0.5s; }
.funnel-count { color: #fff; font-weight: 600; font-size: 14px; }
.funnel-label { margin-top: 8px; font-size: 13px; color: #606266; }
.funnel-rate { font-size: 12px; color: #909399; }
</style>
