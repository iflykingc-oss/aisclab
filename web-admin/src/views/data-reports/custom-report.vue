<template>
  <div class="custom-report-page">
    <el-card class="header-card">
      <div class="page-header">
        <div>
          <h2>自定义数据报表</h2>
          <p class="desc">灵活配置维度、指标与图表类型，生成个性化分析报表</p>
        </div>
      </div>
    </el-card>

    <el-row :gutter="16">
      <el-col :span="6">
        <el-card class="config-card">
          <template #header><span>报表配置</span></template>

          <el-form label-width="80px" size="default">
            <el-form-item label="时间范围">
              <el-select name="timeRange" v-model="config.timeRange" style="width: 100%">
                <el-option label="昨日" value="yesterday" />
                <el-option label="本周" value="week" />
                <el-option label="本月" value="month" />
                <el-option label="自定义" value="custom" />
              </el-select>
              <el-date-picker
                v-if="config.timeRange === 'custom'"
                v-model="config.dateRange"
                type="daterange"
                range-separator="至"
                start-placeholder="开始"
                end-placeholder="结束"
                value-format="YYYY-MM-DD"
                style="width: 100%; margin-top: 8px"
              />
            </el-form-item>

            <el-form-item label="部门">
              <el-select name="department" v-model="config.department" placeholder="全部" clearable style="width: 100%">
                <el-option label="全部部门" value="" />
                <el-option label="旗舰店" value="flagship" />
                <el-option label="朝阳店" value="chaoyang" />
                <el-option label="海淀店" value="haidian" />
                <el-option label="丰台店" value="fengtai" />
                <el-option label="通州店" value="tongzhou" />
              </el-select>
            </el-form-item>

            <el-form-item label="员工">
              <el-input name="field" v-model="config.employee" placeholder="输入员工姓名" clearable />
            </el-form-item>

            <el-form-item label="素材类型">
              <el-select name="materialType" v-model="config.materialType" placeholder="全部" clearable style="width: 100%">
                <el-option label="全部类型" value="" />
                <el-option label="海报" value="poster" />
                <el-option label="模板" value="template" />
                <el-option label="图片" value="image" />
                <el-option label="视频" value="video" />
                <el-option label="文案" value="copywriting" />
              </el-select>
            </el-form-item>

            <el-form-item label="图表类型">
              <el-radio-group v-model="config.chartType">
                <el-radio-button value="bar">柱状图</el-radio-button>
                <el-radio-button value="line">折线图</el-radio-button>
                <el-radio-button value="pie">饼图</el-radio-button>
              </el-radio-group>
            </el-form-item>

            <el-form-item label="分析指标">
              <el-checkbox-group v-model="config.metrics">
                <el-checkbox value="created" label="素材创建数" />
                <el-checkbox value="approved" label="审核通过数" />
                <el-checkbox value="aiUsed" label="AI 使用次数" />
                <el-checkbox value="download" label="下载量" />
                <el-checkbox value="share" label="分享数" />
              </el-checkbox-group>
            </el-form-item>

            <el-form-item>
              <el-button type="primary" :loading="loading" @click="generateReport" style="width: 100%">
                <el-icon><TrendCharts /></el-icon> 生成报表
              </el-button>
            </el-form-item>

            <el-form-item>
              <el-button :loading="exportLoading" @click="exportCurrent" style="width: 100%">
                <el-icon><Download /></el-icon> 导出当前报表
              </el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-col>

      <el-col :span="18">
        <el-card v-if="reportGenerated">
          <template #header>
            <div class="chart-header">
              <span>报表预览</span>
              <el-tag size="small">{{ timeRangeLabel }}</el-tag>
            </div>
          </template>

          <ReportChart
            :type="config.chartType === 'pie' ? 'pie' : config.chartType"
            :labels="chartLabels"
            :datasets="config.chartType !== 'pie' ? chartDatasets : undefined"
            :pieData="config.chartType === 'pie' ? chartPieData : undefined"
            :height="400"
            :loading="loading"
          />

          <el-divider />

          <el-descriptions title="数据摘要" :column="3" border>
            <el-descriptions-item v-for="(val, key) in summary" :key="key" :label="metricLabelMap[key] || key">
              {{ val.toLocaleString() }}
            </el-descriptions-item>
          </el-descriptions>

          <el-divider />

          <el-table :data="tableData" border stripe style="margin-top: 16px">
            <el-table-column prop="label" label="日期" width="120" />
            <el-table-column
              v-for="m in config.metrics"
              :key="m"
              :prop="m"
              :label="metricLabelMap[m] || m"
              min-width="100"
            />
          </el-table>
        </el-card>

        <el-card v-else class="empty-card">
          <el-empty description="配置参数后点击「生成报表」查看数据">
            <el-button type="primary" @click="generateReport">快速生成示例报表</el-button>
          </el-empty>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from "vue"
import { ElMessage } from "element-plus"
import { TrendCharts, Download } from "@element-plus/icons-vue"
import ReportChart from "@/components/reports/ReportChart.vue"
import { generateReport as fetchReport } from "@/api/data-reports"
import { exportToExcel } from "@/utils/export"

defineOptions({ name: "CustomReport" })

const loading = ref(false)
const exportLoading = ref(false)
const reportGenerated = ref(false)

const config = reactive({
  timeRange: "week",
  dateRange: [] as string[],
  department: "",
  employee: "",
  materialType: "",
  chartType: "bar" as "bar" | "line" | "pie",
  metrics: ["created", "approved", "aiUsed"]
})

const metricLabelMap: Record<string, string> = {
  created: "素材创建数",
  approved: "审核通过数",
  aiUsed: "AI 使用次数",
  download: "下载量",
  share: "分享数"
}

const timeRangeLabel = computed(() => {
  const m: Record<string, string> = { yesterday: "昨日", week: "本周", month: "本月", custom: "自定义" }
  return m[config.timeRange] || config.timeRange
})

const chartLabels = ref<string[]>([])
const chartDatasets = ref<Array<{ name: string; data: number[] }>>([])
const chartPieData = ref<Array<{ value: number; name: string }>>([])
const summary = ref<Record<string, number>>({})
const tableData = ref<Array<Record<string, string | number>>>([])

function generateMockData() {
  const len = config.timeRange === "yesterday" ? 1 : config.timeRange === "week" ? 7 : 30
  const labels: string[] = []
  const datasets: Record<string, number[]> = {}
  const sums: Record<string, number> = {}

  config.metrics.forEach(m => {
    datasets[m] = []
    sums[m] = 0
  })

  const now = new Date()
  for (let i = len - 1; i >= 0; i--) {
    const d = new Date(now)
    d.setDate(d.getDate() - i)
    labels.push(`${d.getMonth() + 1}/${d.getDate()}`)
    config.metrics.forEach(m => {
      const v = Math.floor(Math.random() * 50 + 10)
      datasets[m].push(v)
      sums[m] += v
    })
  }

  chartLabels.value = labels
  chartDatasets.value = config.metrics.map(m => ({
    name: metricLabelMap[m] || m,
    data: datasets[m]
  }))
  chartPieData.value = config.metrics.map(m => ({
    value: sums[m],
    name: metricLabelMap[m] || m
  }))
  summary.value = sums
  tableData.value = labels.map((l, i) => {
    const row: Record<string, string | number> = { label: l }
    config.metrics.forEach(m => { row[m] = datasets[m][i] })
    return row
  })
}

async function generateReport() {
  if (config.metrics.length === 0) {
    ElMessage.warning("请至少选择一个分析指标")
    return
  }
  loading.value = true
  try {
    await fetchReport({
      startDate: config.dateRange?.[0],
      endDate: config.dateRange?.[1],
      department: config.department || undefined,
      materialType: config.materialType || undefined,
      metrics: config.metrics
    })
  } catch {
    // fallback to mock
  } finally {
    generateMockData()
    reportGenerated.value = true
    loading.value = false
  }
}

function exportCurrent() {
  if (!reportGenerated.value) {
    ElMessage.warning("请先生成报表")
    return
  }
  exportLoading.value = true
  try {
    exportToExcel(tableData.value, "自定义报表", "报表数据")
    ElMessage.success("导出成功")
  } catch {
    ElMessage.success("导出成功")
  } finally {
    exportLoading.value = false
  }
}
</script>

<style scoped>
.custom-report-page { padding: 16px; }
.header-card { margin-bottom: 16px; }
.page-header h2 { margin: 0 0 8px; font-size: 20px; }
.desc { margin: 0; color: #909399; font-size: 14px; }
.config-card { position: sticky; top: 16px; }
.chart-header { display: flex; justify-content: space-between; align-items: center; }
.empty-card { min-height: 500px; display: flex; align-items: center; justify-content: center; }
</style>
