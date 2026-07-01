<template>
  <div class="data-reports-page">
    <el-card class="header-card">
      <div class="page-header">
        <div>
          <h2>数据分析 & 报表中心</h2>
          <p class="desc">全维度报表导出、自定义数据报表、智能异常预警</p>
        </div>
        <el-button type="primary" @click="showExportDialog = true">
          <el-icon><Download /></el-icon> 一键导出
        </el-button>
      </div>
    </el-card>

    <el-row :gutter="16" class="kpi-row">
      <el-col :span="6">
        <el-card shadow="hover" class="kpi-card">
          <div class="kpi-content">
            <div class="kpi-icon" style="background: #409eff"><el-icon><Document /></el-icon></div>
            <div class="kpi-info">
              <div class="kpi-value">{{ overview.totalExports }}</div>
              <div class="kpi-label">累计导出</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="kpi-card">
          <div class="kpi-content">
            <div class="kpi-icon" style="background: #e6a23c"><el-icon><Loading /></el-icon></div>
            <div class="kpi-info">
              <div class="kpi-value">{{ overview.pendingExports }}</div>
              <div class="kpi-label">处理中</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="kpi-card">
          <div class="kpi-content">
            <div class="kpi-icon" style="background: #f56c6c"><el-icon><WarningFilled /></el-icon></div>
            <div class="kpi-info">
              <div class="kpi-value">{{ overview.anomalyCount }}</div>
              <div class="kpi-label">待处理预警</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="kpi-card">
          <div class="kpi-content">
            <div class="kpi-icon" style="background: #67c23a"><el-icon><DataAnalysis /></el-icon></div>
            <div class="kpi-info">
              <div class="kpi-value">{{ overview.recentReports.length }}</div>
              <div class="kpi-label">近期报表</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="16" class="quick-entry">
      <el-col :span="8">
        <el-card shadow="hover" class="entry-card" @click="router.push('/reports/export-center')">
          <div class="entry-icon" style="background: linear-gradient(135deg, #409eff, #53a8ff)">
            <el-icon :size="32"><Download /></el-icon>
          </div>
          <div class="entry-info">
            <h3>导出中心</h3>
            <p>管理导出任务，下载已生成报表文件</p>
          </div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card shadow="hover" class="entry-card" @click="router.push('/reports/custom-report')">
          <div class="entry-icon" style="background: linear-gradient(135deg, #67c23a, #85ce61)">
            <el-icon :size="32"><DataLine /></el-icon>
          </div>
          <div class="entry-info">
            <h3>自定义报表</h3>
            <p>灵活配置维度与指标，生成个性化报表</p>
          </div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card shadow="hover" class="entry-card" @click="router.push('/reports/anomaly-log')">
          <div class="entry-icon" style="background: linear-gradient(135deg, #f56c6c, #f89898)">
            <el-icon :size="32"><WarningFilled /></el-icon>
          </div>
          <div class="entry-info">
            <h3>异常预警</h3>
            <p>AI 智能检测数据异常，及时预警通知</p>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="16">
      <el-col :span="16">
        <el-card>
          <template #header><span>近 7 日数据趋势</span></template>
          <ReportChart
            type="line"
            :labels="trendLabels"
            :datasets="trendDatasets"
            :height="320"
            :loading="trendLoading"
          />
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card>
          <template #header><span>素材类型分布</span></template>
          <ReportChart
            type="pie"
            :pieData="pieData"
            :height="320"
            :loading="trendLoading"
          />
        </el-card>
      </el-col>
    </el-row>

    <el-card style="margin-top: 16px">
      <template #header><span>近期导出记录</span></template>
      <el-table :data="overview.recentReports" border stripe>
        <el-table-column prop="type" label="报表类型" />
        <el-table-column prop="date" label="导出时间" />
        <el-table-column prop="status" label="状态">
          <template #default="{ row }">
            <el-tag :type="row.status === 'completed' ? 'success' : row.status === 'processing' ? 'warning' : 'info'" size="small">
              {{ row.status === "completed" ? "已完成" : row.status === "processing" ? "处理中" : "待处理" }}
            </el-tag>
          </template>
        </el-table-column>
      </el-table>
      <el-empty v-if="overview.recentReports.length === 0" description="暂无导出记录" />
    </el-card>

    <ExportDialog v-model="showExportDialog" @exported="fetchOverview" />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from "vue"
import { useRouter } from "vue-router"
import { Download, Document, Loading, WarningFilled, DataAnalysis, DataLine } from "@element-plus/icons-vue"
import ReportChart from "@/components/reports/ReportChart.vue"
import ExportDialog from "@/components/reports/ExportDialog.vue"
import { getReportOverview } from "@/api/data-reports"

defineOptions({ name: "DataReportsIndex" })

const router = useRouter()
const showExportDialog = ref(false)
const trendLoading = ref(false)

const overview = reactive({
  totalExports: 0,
  pendingExports: 0,
  anomalyCount: 0,
  recentReports: [] as Array<{ type: string; date: string; status: string }>
})

const trendLabels = ref<string[]>([])
const trendDatasets = ref<Array<{ name: string; data: number[] }>>([])
const pieData = ref<Array<{ value: number; name: string }>>([])

function generateMockTrend() {
  const labels: string[] = []
  const created: number[] = []
  const approved: number[] = []
  const aiUsed: number[] = []
  const now = new Date()
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now)
    d.setDate(d.getDate() - i)
    labels.push(`${d.getMonth() + 1}/${d.getDate()}`)
    created.push(Math.floor(Math.random() * 30 + 25))
    approved.push(Math.floor(Math.random() * 25 + 20))
    aiUsed.push(Math.floor(Math.random() * 20 + 10))
  }
  trendLabels.value = labels
  trendDatasets.value = [
    { name: "素材创建", data: created },
    { name: "审核通过", data: approved },
    { name: "AI 调用", data: aiUsed }
  ]
  pieData.value = [
    { value: Math.floor(Math.random() * 100 + 280), name: "海报" },
    { value: Math.floor(Math.random() * 80 + 170), name: "模板" },
    { value: Math.floor(Math.random() * 60 + 150), name: "图片" },
    { value: Math.floor(Math.random() * 40 + 75), name: "视频" },
    { value: Math.floor(Math.random() * 30 + 50), name: "文案" }
  ]
}

async function fetchOverview() {
  try {
    const res = await getReportOverview()
    if (res?.data) {
      Object.assign(overview, res.data)
    }
  } catch {
    overview.totalExports = 42
    overview.pendingExports = 3
    overview.anomalyCount = 5
    overview.recentReports = [
      { type: "经营看板", date: "2026-05-05", status: "completed" },
      { type: "素材消耗", date: "2026-05-04", status: "completed" },
      { type: "AI 调用明细", date: "2026-05-03", status: "processing" }
    ]
  }
}

onMounted(() => {
  fetchOverview()
  generateMockTrend()
})
</script>

<style scoped>
.data-reports-page { padding: 16px; }
.header-card { margin-bottom: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }
.page-header h2 { margin: 0 0 8px; font-size: 20px; }
.desc { margin: 0; color: #909399; font-size: 14px; }
.kpi-row { margin-bottom: 16px; }
.kpi-card { border-radius: 8px; }
.kpi-content { display: flex; align-items: center; gap: 16px; }
.kpi-icon { width: 56px; height: 56px; border-radius: 12px; display: flex; align-items: center; justify-content: center; color: #fff; font-size: 24px; }
.kpi-value { font-size: 28px; font-weight: bold; }
.kpi-label { font-size: 14px; color: #909399; }
.quick-entry { margin-bottom: 16px; }
.entry-card { cursor: pointer; transition: transform 0.2s; display: flex; align-items: center; gap: 16px; padding: 8px; }
.entry-card:hover { transform: translateY(-2px); }
.entry-icon { width: 64px; height: 64px; border-radius: 12px; display: flex; align-items: center; justify-content: center; color: #fff; flex-shrink: 0; }
.entry-info h3 { margin: 0 0 4px; font-size: 16px; }
.entry-info p { margin: 0; color: #909399; font-size: 13px; }
</style>
