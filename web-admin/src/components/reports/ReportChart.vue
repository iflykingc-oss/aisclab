<template>
  <div ref="chartRef" :style="{ width: '100%', height: height + 'px' }" v-loading="loading"></div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch, nextTick } from "vue"
import * as echarts from "echarts"

defineOptions({ name: "ReportChart" })

interface Dataset {
  name: string
  data: number[]
}

const props = withDefaults(
  defineProps<{
    type?: "line" | "bar" | "pie" | "radar"
    title?: string
    labels?: string[]
    datasets?: Dataset[]
    height?: number
    loading?: boolean
    pieData?: Array<{ value: number; name: string }>
  }>(),
  {
    type: "line",
    height: 300,
    loading: false
  }
)

const chartRef = ref<HTMLElement>()
let chart: echarts.ECharts | null = null

const colorPalette = ["#409eff", "#67c23a", "#e6a23c", "#f56c6c", "#909399", "#b37feb", "#36cfc9", "#ff85c0"]

function buildOption() {
  if (props.type === "pie" && props.pieData) {
    return {
      tooltip: { trigger: "item", formatter: "{b}: {c} ({d}%)" },
      legend: { bottom: "0%", type: "scroll" },
      color: colorPalette,
      series: [
        {
          type: "pie",
          radius: ["40%", "70%"],
          avoidLabelOverlap: true,
          itemStyle: { borderRadius: 6, borderColor: "#fff", borderWidth: 2 },
          label: { show: true, formatter: "{b}\n{d}%" },
          data: props.pieData
        }
      ]
    }
  }

  if (props.type === "radar" && props.datasets?.length) {
    const indicators = props.labels?.map((l, i) => ({
      name: l,
      max: Math.max(...(props.datasets?.[0]?.data || [100])) * 1.2
    })) || []
    return {
      tooltip: {},
      legend: { bottom: "0%", data: props.datasets.map(d => d.name) },
      color: colorPalette,
      radar: { indicator: indicators, radius: "65%" },
      series: [
        {
          type: "radar",
          data: props.datasets.map(d => ({
            name: d.name,
            value: d.data,
            areaStyle: { opacity: 0.15 }
          }))
        }
      ]
    }
  }

  // line / bar
  const series = props.datasets?.map((ds, i) => ({
    name: ds.name,
    type: props.type === "line" ? "line" : "bar",
    data: ds.data,
    smooth: props.type === "line",
    areaStyle: props.type === "line" ? { opacity: 0.08 } : undefined,
    itemStyle: { color: colorPalette[i % colorPalette.length] }
  })) || []

  return {
    tooltip: { trigger: "axis" },
    legend: { bottom: "0%", data: props.datasets?.map(d => d.name) },
    grid: { left: "3%", right: "4%", bottom: "12%", top: "8%", containLabel: true },
    xAxis: { type: "category", data: props.labels, boundaryGap: props.type === "bar" },
    yAxis: { type: "value" },
    color: colorPalette,
    series
  }
}

async function renderChart() {
  await nextTick()
  if (!chartRef.value) return
  if (!chart) {
    chart = echarts.init(chartRef.value)
  }
  chart.setOption(buildOption(), true)
}

function handleResize() {
  chart?.resize()
}

watch(() => [props.labels, props.datasets, props.pieData, props.type], renderChart, { deep: true })

onMounted(() => {
  renderChart()
  window.addEventListener("resize", handleResize)
})

onUnmounted(() => {
  chart?.dispose()
  chart = null
  window.removeEventListener("resize", handleResize)
})
</script>
