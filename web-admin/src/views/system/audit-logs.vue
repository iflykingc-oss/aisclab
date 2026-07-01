<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="page-header">
          <h2>审计日志</h2>
          <el-button @click="exportLogs">导出日志</el-button>
        </div>
      </template>

      <!-- 高级筛选 -->
      <el-form :inline="true" :model="filterForm" class="search-form">
        <el-form-item label="操作人"><el-input v-model="filterForm.operator" placeholder="搜索操作人" clearable style="width: 150px" /></el-form-item>
        <el-form-item label="所属模块">
          <el-select v-model="filterForm.module" placeholder="全部" clearable style="width: 140px">
            <el-option label="用户管理" value="用户管理" />
            <el-option label="权限管理" value="权限管理" />
            <el-option label="课程管理" value="课程管理" />
            <el-option label="素材管理" value="素材管理" />
            <el-option label="报表中心" value="报表中心" />
            <el-option label="系统设置" value="系统设置" />
          </el-select>
        </el-form-item>
        <el-form-item label="操作类型">
          <el-select v-model="filterForm.action" placeholder="全部" clearable style="width: 140px">
            <el-option label="登录" value="login" />
            <el-option label="创建" value="create" />
            <el-option label="修改" value="update" />
            <el-option label="删除" value="delete" />
            <el-option label="导出" value="export" />
          </el-select>
        </el-form-item>
        <el-form-item label="IP地址"><el-input v-model="filterForm.ip" placeholder="IP地址" clearable style="width: 150px" /></el-form-item>
        <el-form-item label="时间范围">
          <el-date-picker v-model="filterForm.dateRange" type="datetimerange" range-separator="至" start-placeholder="开始" end-placeholder="结束" style="width: 340px" />
        </el-form-item>
        <el-form-item label="风险级别">
          <el-select v-model="filterForm.risk" placeholder="全部" clearable style="width: 120px">
            <el-option label="高" value="high" />
            <el-option label="中" value="medium" />
            <el-option label="低" value="low" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="loadLogs">搜索</el-button>
          <el-button @click="resetFilter">重置</el-button>
        </el-form-item>
      </el-form>

      <!-- 日志列表 -->
      <el-table :data="logs" v-loading="loading" stripe>
        <el-table-column prop="time" label="时间" width="170" sortable />
        <el-table-column prop="operator" label="操作人" width="100" />
        <el-table-column prop="action" label="操作类型" width="100">
          <template #default="{ row }">
            <el-tag :type="actionType[row.action]" size="small">{{ actionLabel[row.action] }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="module" label="模块" width="120" />
        <el-table-column prop="detail" label="操作详情" min-width="250" show-overflow-tooltip />
        <el-table-column prop="ip" label="IP地址" width="140" />
        <el-table-column prop="risk" label="风险" width="80">
          <template #default="{ row }">
            <el-tag :type="riskType[row.risk]" size="small">{{ riskLabel[row.risk] }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="80">
          <template #default="{ row }">
            <el-button link type="primary" @click="viewDetail(row)">详情</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <el-pagination
        class="pagination"
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :page-sizes="[20, 50, 100]"
        :total="total"
        layout="total, sizes, prev, pager, next"
        @current-change="loadLogs"
        @size-change="loadLogs"
      />
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'

const loading = ref(false)
const currentPage = ref(1)
const pageSize = ref(20)
const total = ref(0)

const filterForm = reactive({ operator: '', module: '', action: '', ip: '', dateRange: null as any, risk: '' })

const actionType: Record<string, string> = { login: 'info', create: 'success', update: 'warning', delete: 'danger', export: '' }
const actionLabel: Record<string, string> = { login: '登录', create: '创建', update: '修改', delete: '删除', export: '导出' }
const riskType: Record<string, string> = { high: 'danger', medium: 'warning', low: 'success' }
const riskLabel: Record<string, string> = { high: '高', medium: '中', low: '低' }

const logs = ref<any[]>([])

onMounted(() => loadLogs())

function loadLogs() {
  loading.value = true
  setTimeout(() => {
    logs.value = [
      { time: '2026-05-07 15:30:22', operator: '张三', action: 'create', module: '课程管理', detail: '创建新课程「AI进阶培训」', ip: '192.168.1.100', risk: 'low' },
      { time: '2026-05-07 14:20:11', operator: '李四', action: 'update', module: '用户管理', detail: '修改用户角色：员工 → 管理员', ip: '192.168.1.105', risk: 'high' },
      { time: '2026-05-07 13:15:45', operator: '管理员', action: 'delete', module: '素材管理', detail: '批量删除过期素材 15 条', ip: '192.168.1.1', risk: 'medium' },
      { time: '2026-05-07 11:42:33', operator: '王五', action: 'login', module: '系统', detail: '用户登录（新设备）', ip: '10.0.0.55', risk: 'medium' },
      { time: '2026-05-07 10:30:00', operator: '赵六', action: 'export', module: '报表中心', detail: '导出月度学习报表', ip: '192.168.2.30', risk: 'low' },
      { time: '2026-05-06 17:20:15', operator: '管理员', action: 'create', module: '权限管理', detail: '新增角色「审计员」', ip: '192.168.1.1', risk: 'high' },
      { time: '2026-05-06 16:05:28', operator: '张三', action: 'update', module: '主题设置', detail: '修改系统主题配色', ip: '192.168.1.100', risk: 'low' }
    ]
    total.value = 156
    loading.value = false
  }, 300)
}

function resetFilter() {
  Object.assign(filterForm, { operator: '', module: '', action: '', ip: '', dateRange: null, risk: '' })
  ElMessage.info('筛选条件已重置')
  loadLogs()
}

function viewDetail(row: any) {
  ElMessage.info(`日志详情: ${row.time} - ${row.operator} - ${actionLabel[row.action]}`)
}

function exportLogs() {
  ElMessage.success('日志导出成功（模拟）')
}
</script>

<style scoped>
.page-container { padding: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; }
.page-header h2 { margin: 0; font-size: 18px; color: #303133; }
.search-form { margin-bottom: 16px; }
.pagination { margin-top: 16px; justify-content: flex-end; }
</style>
