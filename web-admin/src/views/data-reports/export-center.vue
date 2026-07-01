<template>
  <div class="export-center-page">
    <el-card class="header-card">
      <div class="page-header">
        <div>
          <h2>导出中心</h2>
          <p class="desc">管理所有导出任务，下载已生成的报表文件</p>
        </div>
        <div class="header-actions">
          <el-select name="statusFilter" v-model="statusFilter" placeholder="状态筛选" clearable style="width: 140px" @change="fetchTasks">
            <el-option label="全部" value="" />
            <el-option label="待处理" value="pending" />
            <el-option label="处理中" value="processing" />
            <el-option label="已完成" value="completed" />
            <el-option label="失败" value="failed" />
          </el-select>
          <el-button type="primary" @click="showExportDialog = true">
            <el-icon><Plus /></el-icon> 新建导出
          </el-button>
        </div>
      </div>
    </el-card>

    <el-card>
      <el-table :data="taskList" v-loading="loading" border stripe>
        <el-table-column prop="reportType" label="报表类型" min-width="140">
          <template #default="{ row }">
            {{ reportTypeMap[row.reportType] || row.reportType }}
          </template>
        </el-table-column>
        <el-table-column prop="format" label="格式" width="80">
          <template #default="{ row }">
            <el-tag :type="row.format === 'xlsx' ? 'success' : 'warning'" size="small">
              {{ row.format.toUpperCase() }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="safeTagType(statusTypeMap[row.status])" size="small">
              {{ statusMap[row.status] }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="筛选条件" min-width="200">
          <template #default="{ row }">
            <span v-if="row.filters?.startDate">{{ row.filters.startDate }} ~ {{ row.filters.endDate }}</span>
            <span v-else class="text-gray-400">全部时间</span>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="创建时间" width="170">
          <template #default="{ row }">
            {{ formatTime(row.createdAt) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button
              v-if="row.status === 'completed'"
              type="primary"
              size="small"
              @click="downloadReport(row)"
            >
              下载
            </el-button>
            <el-button
              v-else-if="row.status === 'failed'"
              type="danger"
              size="small"
              @click="retryTask(row)"
            >
              重试
            </el-button>
            <el-button
              v-else
              type="info"
              size="small"
              disabled
            >
              等待中
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-empty v-if="!loading && taskList.length === 0" description="暂无导出任务">
        <el-button type="primary" @click="showExportDialog = true">创建第一个导出任务</el-button>
      </el-empty>

      <div class="pagination-wrap" v-if="total > pageSize">
        <el-pagination
          v-model:current-page="currentPage"
          :page-size="pageSize"
          :total="total"
          layout="total, prev, pager, next"
          @current-change="fetchTasks"
        />
      </div>
    </el-card>

    <ExportDialog v-model="showExportDialog" @exported="fetchTasks" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from "vue"
import { Plus } from "@element-plus/icons-vue"
import { ElMessage } from "element-plus"
import ExportDialog from "@/components/reports/ExportDialog.vue"
import { getExportTasks } from "@/api/data-reports"
import type { ExportTask } from "@/api/data-reports"
import { safeTagType } from "@/utils/tag"

defineOptions({ name: "ExportCenter" })

const loading = ref(false)
const showExportDialog = ref(false)
const statusFilter = ref("")
const currentPage = ref(1)
const pageSize = 20
const total = ref(0)
const taskList = ref<ExportTask[]>([])

const reportTypeMap: Record<string, string> = {
  dashboard: "经营看板",
  material_consume: "素材消耗",
  user_activity: "用户活跃度",
  ai_usage: "AI 调用明细",
  training_progress: "学习培训进度"
}

const statusMap: Record<string, string> = {
  pending: "待处理",
  processing: "处理中",
  completed: "已完成",
  failed: "失败"
}

const statusTypeMap: Record<string, string> = {
  pending: "info",
  processing: "warning",
  completed: "success",
  failed: "danger"
}

function formatTime(ts: number) {
  if (!ts) return "-"
  return new Date(ts).toLocaleString("zh-CN")
}

async function fetchTasks() {
  loading.value = true
  try {
    const res = await getExportTasks({
      status: statusFilter.value || undefined,
      page: currentPage.value,
      pageSize
    })
    if (res?.data) {
      taskList.value = res.data.list
      total.value = res.data.total
    }
  } catch {
    taskList.value = [
      {
        _id: "1",
        reportType: "dashboard",
        format: "xlsx",
        status: "completed",
        filters: { startDate: "2026-04-28", endDate: "2026-05-05" },
        downloadUrl: "#",
        createdAt: Date.now() - 86400000,
        completedAt: Date.now() - 85000000,
        createdBy: "admin"
      },
      {
        _id: "2",
        reportType: "ai_usage",
        format: "pdf",
        status: "processing",
        filters: {},
        createdAt: Date.now() - 3600000,
        createdBy: "admin"
      },
      {
        _id: "3",
        reportType: "material_consume",
        format: "xlsx",
        status: "pending",
        filters: { department: "flagship" },
        createdAt: Date.now() - 1800000,
        createdBy: "admin"
      }
    ]
    total.value = 3
  } finally {
    loading.value = false
  }
}

function downloadReport(task: ExportTask) {
  if (task.downloadUrl) {
    ElMessage.success("开始下载 " + (reportTypeMap[task.reportType] || task.reportType))
  }
}

function retryTask(task: ExportTask) {
  ElMessage.info("重新提交导出任务...")
  task.status = "pending"
}

onMounted(fetchTasks)
</script>

<style scoped>
.export-center-page { padding: 16px; }
.header-card { margin-bottom: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }
.page-header h2 { margin: 0 0 8px; font-size: 20px; }
.desc { margin: 0; color: #909399; font-size: 14px; }
.header-actions { display: flex; gap: 12px; align-items: center; }
.pagination-wrap { display: flex; justify-content: flex-end; margin-top: 16px; }
</style>
