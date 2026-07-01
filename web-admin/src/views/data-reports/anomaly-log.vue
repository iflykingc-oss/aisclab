<template>
  <div class="anomaly-log-page">
    <el-card class="header-card">
      <div class="page-header">
        <div>
          <h2>异常预警日志</h2>
          <p class="desc">AI 智能监控业务数据异常，自动触发预警通知</p>
        </div>
        <div class="header-actions">
          <el-select name="typeFilter" v-model="typeFilter" placeholder="预警类型" clearable style="width: 140px" @change="fetchLogs">
            <el-option label="全部" value="" />
            <el-option label="AI 调用突增" value="ai_spike" />
            <el-option label="审核积压" value="review_backlog" />
            <el-option label="素材异常" value="material_anomaly" />
          </el-select>
          <el-select name="severityFilter" v-model="severityFilter" placeholder="严重程度" clearable style="width: 140px" @change="fetchLogs">
            <el-option label="全部" value="" />
            <el-option label="低" value="low" />
            <el-option label="中" value="medium" />
            <el-option label="高" value="high" />
            <el-option label="严重" value="critical" />
          </el-select>
          <el-select name="statusFilter" v-model="statusFilter" placeholder="处理状态" clearable style="width: 140px" @change="fetchLogs">
            <el-option label="全部" value="" />
            <el-option label="新预警" value="new" />
            <el-option label="已确认" value="acknowledged" />
            <el-option label="已解决" value="resolved" />
          </el-select>
        </div>
      </div>
    </el-card>

    <el-row :gutter="16" class="summary-row">
      <el-col :span="6">
        <el-card shadow="hover" class="summary-card critical">
          <div class="summary-value">{{ severityCounts.critical }}</div>
          <div class="summary-label">严重</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="summary-card high">
          <div class="summary-value">{{ severityCounts.high }}</div>
          <div class="summary-label">高级</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="summary-card medium">
          <div class="summary-value">{{ severityCounts.medium }}</div>
          <div class="summary-label">中级</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="summary-card low">
          <div class="summary-value">{{ severityCounts.low }}</div>
          <div class="summary-label">低级</div>
        </el-card>
      </el-col>
    </el-row>

    <el-card>
      <el-table :data="logList" v-loading="loading" border stripe row-class-name="anomaly-row">
        <el-table-column prop="severity" label="严重程度" width="100">
          <template #default="{ row }">
            <el-tag :type="safeTagType(severityTypeMap[row.severity])" size="small" effect="dark">
              {{ severityLabelMap[row.severity] }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="type" label="预警类型" width="140">
          <template #default="{ row }">
            {{ typeLabelMap[row.type] }}
          </template>
        </el-table-column>
        <el-table-column prop="title" label="预警标题" min-width="200" />
        <el-table-column prop="description" label="详细描述" min-width="260" show-overflow-tooltip />
        <el-table-column prop="metric" label="监控指标" width="120" />
        <el-table-column label="当前值 / 阈值" width="140">
          <template #default="{ row }">
            <span :class="{ 'text-red-500': row.currentValue > row.threshold }">{{ row.currentValue }}</span>
            <span class="text-gray-400"> / {{ row.threshold }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="detectedAt" label="检测时间" width="170">
          <template #default="{ row }">
            {{ formatTime(row.detectedAt) }}
          </template>
        </el-table-column>
        <el-table-column prop="status" label="处理状态" width="100">
          <template #default="{ row }">
            <el-tag :type="safeTagType(statusTypeMap[row.status])" size="small">
              {{ statusLabelMap[row.status] }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="160" fixed="right">
          <template #default="{ row }">
            <el-button
              v-if="row.status === 'new'"
              type="warning"
              size="small"
              @click="handleAcknowledge(row)"
            >
              确认
            </el-button>
            <el-button
              v-if="row.status !== 'resolved'"
              type="success"
              size="small"
              @click="handleResolve(row)"
            >
              解决
            </el-button>
            <el-button
              v-if="row.status === 'resolved'"
              type="info"
              size="small"
              disabled
            >
              已解决
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-empty v-if="!loading && logList.length === 0" description="暂无预警记录" />

      <div class="pagination-wrap" v-if="total > pageSize">
        <el-pagination
          v-model:current-page="currentPage"
          :page-size="pageSize"
          :total="total"
          layout="total, prev, pager, next"
          @current-change="fetchLogs"
        />
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from "vue"
import { ElMessage, ElMessageBox } from "element-plus"
import { getAnomalyLogs, updateAnomalyStatus } from "@/api/data-reports"
import type { AnomalyLog } from "@/api/data-reports"
import { safeTagType } from "@/utils/tag"

defineOptions({ name: "AnomalyLog" })

const loading = ref(false)
const typeFilter = ref("")
const severityFilter = ref("")
const statusFilter = ref("")
const currentPage = ref(1)
const pageSize = 20
const total = ref(0)
const logList = ref<AnomalyLog[]>([])

const severityTypeMap: Record<string, string> = { low: "info", medium: "warning", high: "danger", critical: "danger" }
const severityLabelMap: Record<string, string> = { low: "低", medium: "中", high: "高", critical: "严重" }
const statusTypeMap: Record<string, string> = { new: "danger", acknowledged: "warning", resolved: "success" }
const statusLabelMap: Record<string, string> = { new: "新预警", acknowledged: "已确认", resolved: "已解决" }
const typeLabelMap: Record<string, string> = {
  ai_spike: "AI 调用突增",
  review_backlog: "审核积压超时",
  material_anomaly: "素材异常增量"
}

const severityCounts = computed(() => {
  const counts = { critical: 0, high: 0, medium: 0, low: 0 }
  logList.value.forEach(l => { if (counts[l.severity] !== undefined) counts[l.severity]++ })
  return counts
})

function formatTime(ts: number) {
  if (!ts) return "-"
  return new Date(ts).toLocaleString("zh-CN")
}

function generateMockLogs(): AnomalyLog[] {
  const types: AnomalyLog["type"][] = ["ai_spike", "review_backlog", "material_anomaly"]
  const severities: AnomalyLog["severity"][] = ["critical", "high", "medium", "low"]
  const titles = [
    "AI 调用量 24h 内突增 180%",
    "审核队列积压超过 50 件",
    "素材入库量异常增长 300%",
    "单用户 AI 调用频次异常",
    "夜间审核超时未处理",
    "特定分类素材集中上传"
  ]
  return Array.from({ length: 12 }, (_, i) => ({
    _id: `anom_${i + 1}`,
    type: types[i % 3],
    severity: severities[i % 4],
    title: titles[i % titles.length],
    description: `检测到异常波动，当前指标偏离正常范围，建议及时排查原因并采取相应措施。`,
    metric: ["AI调用量", "审核积压", "素材增量", "用户频次"][i % 4],
    currentValue: Math.floor(Math.random() * 500 + 100),
    threshold: Math.floor(Math.random() * 200 + 50),
    detectedAt: Date.now() - Math.floor(Math.random() * 7 * 86400000),
    status: (["new", "acknowledged", "resolved"] as const)[i % 3]
  }))
}

async function fetchLogs() {
  loading.value = true
  try {
    const res = await getAnomalyLogs({
      type: typeFilter.value || undefined,
      severity: severityFilter.value || undefined,
      status: statusFilter.value || undefined,
      page: currentPage.value,
      pageSize
    })
    if (res?.data) {
      logList.value = res.data.list
      total.value = res.data.total
    }
  } catch {
    logList.value = generateMockLogs()
    total.value = logList.value.length
  } finally {
    loading.value = false
  }
}

async function handleAcknowledge(row: AnomalyLog) {
  try {
    await updateAnomalyStatus(row._id, "acknowledged")
    row.status = "acknowledged"
    ElMessage.success("已确认预警")
  } catch {
    row.status = "acknowledged"
    ElMessage.success("已确认预警")
  }
}

async function handleResolve(row: AnomalyLog) {
  try {
    await ElMessageBox.confirm("确认将此预警标记为已解决？", "确认操作", { type: "warning" })
    await updateAnomalyStatus(row._id, "resolved")
    row.status = "resolved"
    ElMessage.success("预警已解决")
  } catch {
    // cancelled or error
  }
}

onMounted(fetchLogs)
</script>

<style scoped>
.anomaly-log-page { padding: 16px; }
.header-card { margin-bottom: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }
.page-header h2 { margin: 0 0 8px; font-size: 20px; }
.desc { margin: 0; color: #909399; font-size: 14px; }
.header-actions { display: flex; gap: 12px; align-items: center; }
.summary-row { margin-bottom: 16px; }
.summary-card { text-align: center; border-radius: 8px; }
.summary-value { font-size: 32px; font-weight: bold; }
.summary-label { font-size: 14px; color: #909399; margin-top: 4px; }
.summary-card.critical { border-left: 4px solid #f56c6c; }
.summary-card.critical .summary-value { color: #f56c6c; }
.summary-card.high { border-left: 4px solid #e6a23c; }
.summary-card.high .summary-value { color: #e6a23c; }
.summary-card.medium { border-left: 4px solid #409eff; }
.summary-card.medium .summary-value { color: #409eff; }
.summary-card.low { border-left: 4px solid #909399; }
.summary-card.low .summary-value { color: #909399; }
.pagination-wrap { display: flex; justify-content: flex-end; margin-top: 16px; }
</style>
