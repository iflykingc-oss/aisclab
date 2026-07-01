<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="page-header">
          <h2>批量营销</h2>
          <el-breadcrumb separator="/">
            <el-breadcrumb-item :to="{ path: '/material' }">素材管理</el-breadcrumb-item>
            <el-breadcrumb-item>批量营销</el-breadcrumb-item>
          </el-breadcrumb>
        </div>
      </template>

      <!-- 筛选条件 -->
      <el-form :inline="true" :model="filterForm" class="filter-form">
        <el-form-item label="目标门店">
          <el-select v-model="filterForm.store" placeholder="选择门店" clearable style="width: 200px">
            <el-option v-for="s in storeList" :key="s.id" :label="s.name" :value="s.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="素材类型">
          <el-select v-model="filterForm.materialType" placeholder="选择类型" clearable>
            <el-option label="海报" value="poster" />
            <el-option label="文案" value="copy" />
            <el-option label="视频" value="video" />
          </el-select>
        </el-form-item>
        <el-form-item label="发布时间">
          <el-date-picker v-model="filterForm.dateRange" type="daterange" range-separator="至" start-placeholder="开始" end-placeholder="结束" style="width: 240px" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="resetFilter">重置</el-button>
        </el-form-item>
      </el-form>

      <!-- 批量操作栏 -->
      <div class="batch-bar" v-show="selectedRows.length > 0">
        <span class="selected-count">已选择 {{ selectedRows.length }} 项</span>
        <el-button type="primary" size="small" @click="handleBatchSend">
          <el-icon><Promotion /></el-icon> 批量发送
        </el-button>
        <el-button type="warning" size="small" @click="handleBatchSchedule">
          <el-icon><Clock /></el-icon> 定时发送
        </el-button>
        <el-button size="small" @click="clearSelection">取消选择</el-button>
      </div>

      <!-- 素材列表 -->
      <el-table
        :data="materialList"
        v-loading="loading"
        @selection-change="handleSelectionChange"
        stripe
        style="margin-top: 16px"
      >
        <el-table-column type="selection" width="55" />
        <el-table-column prop="name" label="素材名称" min-width="180" />
        <el-table-column prop="type" label="类型" width="80">
          <template #default="{ row }">
            <el-tag size="small">{{ typeLabel[row.type] || row.type }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="storeName" label="所属门店" width="120" />
        <el-table-column prop="targetStores" label="目标门店数" width="110" align="center" />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="statusMap[row.status]?.type" size="small">{{ statusMap[row.status]?.label }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="创建时间" width="160" />
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="handleSendSingle(row)">发送</el-button>
            <el-button link type="info" size="small" @click="viewLog(row)">日志</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 执行进度 -->
      <el-card v-if="taskProgress.visible" class="progress-card" shadow="never">
        <template #header>
          <div class="progress-header">
            <span>执行进度：{{ taskProgress.name }}</span>
            <el-button link @click="taskProgress.visible = false">收起</el-button>
          </div>
        </template>
        <el-progress :percentage="taskProgress.percent" :status="taskProgress.status" :stroke-width="20" />
        <div class="progress-detail">
          <span>已成功：{{ taskProgress.success }} / {{ taskProgress.total }}</span>
          <span v-if="taskProgress.failed > 0" class="fail-text">失败：{{ taskProgress.failed }}</span>
        </div>
      </el-card>

      <!-- 定时发送弹窗 -->
      <el-dialog v-model="scheduleDialogVisible" title="定时发送" width="450px">
        <el-form :model="scheduleForm" label-width="80px">
          <el-form-item label="发送时间">
            <el-date-picker v-model="scheduleForm.time" type="datetime" placeholder="选择发送时间" style="width: 100%" />
          </el-form-item>
          <el-form-item label="备注">
            <el-input v-model="scheduleForm.note" type="textarea" :rows="3" placeholder="可选备注" />
          </el-form-item>
        </el-form>
        <template #footer>
          <el-button @click="scheduleDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="confirmSchedule">确定</el-button>
        </template>
      </el-dialog>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { ElMessage } from 'element-plus'
import { Promotion, Clock } from '@element-plus/icons-vue'

const loading = ref(false)
const selectedRows = ref<any[]>([])

const filterForm = reactive({
  store: '',
  materialType: '',
  dateRange: null as any
})

const storeList = [
  { id: 'store1', name: '旗舰店-北京' },
  { id: 'store2', name: '旗舰店-上海' },
  { id: 'store3', name: '分店-深圳' },
  { id: 'store4', name: '分店-杭州' },
  { id: 'store5', name: '分店-成都' }
]

const typeLabel: Record<string, string> = { poster: '海报', copy: '文案', video: '视频' }
const statusMap: Record<string, { label: string; type: string }> = {
  pending: { label: '待发送', type: 'info' },
  sending: { label: '发送中', type: 'warning' },
  done: { label: '已完成', type: 'success' },
  failed: { label: '失败', type: 'danger' }
}

const materialList = ref([
  { id: 'm1', name: '春季促销海报V2', type: 'poster', storeName: '北京旗舰店', targetStores: 5, status: 'done', createdAt: '2026-05-01 10:00' },
  { id: 'm2', name: '新品上市文案', type: 'copy', storeName: '上海旗舰店', targetStores: 3, status: 'pending', createdAt: '2026-05-02 14:30' },
  { id: 'm3', name: '会员日宣传视频', type: 'video', storeName: '深圳分店', targetStores: 8, status: 'pending', createdAt: '2026-05-03 09:15' },
  { id: 'm4', name: '端午活动海报', type: 'poster', storeName: '杭州分店', targetStores: 4, status: 'done', createdAt: '2026-05-04 16:00' },
  { id: 'm5', name: '夏日清凉文案', type: 'copy', storeName: '成都分店', targetStores: 6, status: 'failed', createdAt: '2026-05-05 11:20' }
])

const taskProgress = reactive({
  visible: false,
  name: '',
  percent: 0,
  status: '' as 'success' | 'exception' | 'warning' | '',
  total: 0,
  success: 0,
  failed: 0
})

const scheduleDialogVisible = ref(false)
const scheduleForm = reactive({ time: '', note: '' })

function handleSelectionChange(rows: any[]) {
  selectedRows.value = rows
}

function clearSelection() {
  selectedRows.value = []
}

function handleSearch() {
  loading.value = true
  setTimeout(() => { loading.value = false }, 500)
  ElMessage.success('筛选完成')
}

function resetFilter() {
  filterForm.store = ''
  filterForm.materialType = ''
  filterForm.dateRange = null
  handleSearch()
}

function simulateProgress(name: string, total: number) {
  taskProgress.visible = true
  taskProgress.name = name
  taskProgress.total = total
  taskProgress.success = 0
  taskProgress.failed = 0
  taskProgress.percent = 0
  taskProgress.status = ''

  let current = 0
  const timer = setInterval(() => {
    current += Math.floor(Math.random() * 3) + 1
    if (current >= total) {
      current = total
      clearInterval(timer)
      taskProgress.status = 'success'
      ElMessage.success('批量发送完成')
    }
    taskProgress.success = current
    taskProgress.percent = Math.round((current / total) * 100)
  }, 300)
}

function handleBatchSend() {
  if (selectedRows.value.length === 0) return ElMessage.warning('请选择要发送的素材')
  simulateProgress('批量发送', selectedRows.value.length)
}

function handleBatchSchedule() {
  if (selectedRows.value.length === 0) return ElMessage.warning('请选择要发送的素材')
  scheduleDialogVisible.value = true
}

function handleSendSingle(row: any) {
  simulateProgress(`发送「${row.name}」`, row.targetStores)
}

function viewLog(row: any) {
  ElMessage.info(`查看「${row.name}」的发送日志（演示）`)
}

function confirmSchedule() {
  if (!scheduleForm.time) return ElMessage.warning('请选择发送时间')
  scheduleDialogVisible.value = false
  ElMessage.success(`已设置定时发送：${scheduleForm.time}`)
}
</script>

<style scoped>
.page-container { padding: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; }
.page-header h2 { margin: 0; font-size: 18px; color: #303133; }
.filter-form { margin-bottom: 8px; }
.batch-bar { display: flex; align-items: center; gap: 12px; padding: 12px 16px; background: #ecf5ff; border-radius: 4px; margin-top: 12px; }
.selected-count { font-weight: 600; color: #409eff; }
.progress-card { margin-top: 16px; }
.progress-header { display: flex; justify-content: space-between; align-items: center; }
.progress-detail { display: flex; justify-content: space-between; margin-top: 8px; font-size: 13px; color: #606266; }
.fail-text { color: #f56c6c; }
</style>
