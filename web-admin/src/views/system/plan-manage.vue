<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="page-header">
          <h2>计划管理</h2>
          <el-button type="primary" @click="showCreatePlan">新建计划</el-button>
        </div>
      </template>

      <!-- 日历视图（模拟） -->
      <el-row :gutter="16">
        <el-col :span="24">
          <el-card shadow="never" class="calendar-card">
            <template #header>
              <div class="calendar-header">
                <el-button link @click="prevMonth">&lt;</el-button>
                <span class="calendar-title">{{ calendarTitle }}</span>
                <el-button link @click="nextMonth">&gt;</el-button>
                <el-button size="small" @click="goToday">今天</el-button>
              </div>
            </template>
            <div class="calendar-grid">
              <div class="calendar-weekday" v-for="day in weekdays" :key="day">{{ day }}</div>
              <div
                v-for="(cell, idx) in calendarCells"
                :key="idx"
                class="calendar-cell"
                :class="{
                  'other-month': !cell.isCurrentMonth,
                  'today': cell.isToday
                }"
              >
                <span class="cell-date">{{ cell.date }}</span>
                <div class="cell-events">
                  <div
                    v-for="evt in cell.events"
                    :key="evt.id"
                    class="event-dot"
                    :style="{ background: evt.color }"
                    :title="evt.title"
                  >{{ evt.title.length > 6 ? evt.title.slice(0, 6) + '…' : evt.title }}</div>
                </div>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>

      <!-- 计划列表 -->
      <el-card shadow="never" style="margin-top: 16px">
        <template #header>
          <div class="list-header">
            <span>计划列表</span>
            <el-radio-group v-model="planFilter" size="small">
              <el-radio-button value="all">全部</el-radio-button>
              <el-radio-button value="upcoming">即将开始</el-radio-button>
              <el-radio-button value="ongoing">进行中</el-radio-button>
              <el-radio-button value="completed">已完成</el-radio-button>
            </el-radio-group>
          </div>
        </template>
        <el-table :data="filteredPlans" stripe>
          <el-table-column prop="title" label="计划名称" min-width="180" />
          <el-table-column prop="type" label="类型" width="100">
            <template #default="{ row }">
              <el-tag :type="typeMap[row.type]" size="small">{{ row.type }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="startDate" label="开始时间" width="160" />
          <el-table-column prop="endDate" label="结束时间" width="160" />
          <el-table-column prop="creator" label="创建人" width="100" />
          <el-table-column prop="status" label="状态" width="90">
            <template #default="{ row }">
              <el-tag :type="statusMap[row.status]?.type" size="small">{{ statusMap[row.status]?.label }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="150">
            <template #default="{ row }">
              <el-button link type="primary" @click="viewPlan(row)">详情</el-button>
              <el-button link type="warning" @click="editPlan(row)">编辑</el-button>
              <el-button link type="danger" @click="deletePlan(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-card>
    </el-card>

    <!-- 新建计划弹窗 -->
    <el-dialog v-model="createVisible" title="新建计划" width="550px">
      <el-form :model="planForm" label-width="90px">
        <el-form-item label="计划名称">
          <el-input v-model="planForm.title" placeholder="请输入计划名称" />
        </el-form-item>
        <el-form-item label="计划类型">
          <el-select v-model="planForm.type" style="width: 100%">
            <el-option label="培训" value="培训" />
            <el-option label="会议" value="会议" />
            <el-option label="活动" value="活动" />
            <el-option label="任务" value="任务" />
          </el-select>
        </el-form-item>
        <el-form-item label="开始时间">
          <el-date-picker v-model="planForm.startDate" type="datetime" style="width: 100%" />
        </el-form-item>
        <el-form-item label="结束时间">
          <el-date-picker v-model="planForm.endDate" type="datetime" style="width: 100%" />
        </el-form-item>
        <el-form-item label="参与人">
          <el-select v-model="planForm.participants" multiple style="width: 100%">
            <el-option label="张三" value="张三" />
            <el-option label="李四" value="李四" />
            <el-option label="王五" value="王五" />
            <el-option label="赵六" value="赵六" />
          </el-select>
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="planForm.remark" type="textarea" :rows="3" placeholder="请输入备注" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createVisible = false">取消</el-button>
        <el-button type="primary" @click="submitPlan">创建</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'

const planFilter = ref('all')
const createVisible = ref(false)
const loading = ref(false)

const typeMap: Record<string, string> = { '培训': '', '会议': 'info', '活动': 'success', '任务': 'warning' }
const statusMap: Record<string, { label: string; type: string }> = {
  'upcoming': { label: '即将开始', type: 'info' },
  'ongoing': { label: '进行中', type: '' },
  'completed': { label: '已完成', type: 'success' }
}

const plans = ref([
  { id: 1, title: '新员工入职培训', type: '培训', startDate: '2026-05-10 09:00', endDate: '2026-05-12 17:00', creator: 'HR', status: 'upcoming', participants: ['张三', '李四'], remark: '' },
  { id: 2, title: 'Q2季度复盘会议', type: '会议', startDate: '2026-05-08 14:00', endDate: '2026-05-08 16:00', creator: '管理员', status: 'upcoming', participants: ['王五', '赵六'], remark: '' },
  { id: 3, title: 'AI工具技能竞赛', type: '活动', startDate: '2026-05-15 09:00', endDate: '2026-05-15 18:00', creator: '运营部', status: 'upcoming', participants: ['张三', '李四', '王五'], remark: '' },
  { id: 4, title: '产品知识更新任务', type: '任务', startDate: '2026-05-01 00:00', endDate: '2026-05-07 23:59', creator: '产品部', status: 'completed', participants: ['赵六'], remark: '' },
  { id: 5, title: '合规培训', type: '培训', startDate: '2026-05-06 09:00', endDate: '2026-05-06 12:00', creator: '法务部', status: 'ongoing', participants: ['张三', '王五'], remark: '' }
])

const planForm = reactive({ title: '', type: '培训', startDate: '', endDate: '', participants: [] as string[], remark: '' })

const filteredPlans = computed(() => {
  if (planFilter.value === 'all') return plans.value
  return plans.value.filter(p => p.status === planFilter.value)
})

// 日历相关
const weekdays = ['日', '一', '二', '三', '四', '五', '六']
const calendarDate = ref(new Date())
const calendarTitle = computed(() => {
  const d = calendarDate.value
  return `${d.getFullYear()}年${d.getMonth() + 1}月`
})

const calendarCells = computed(() => {
  const d = calendarDate.value
  const year = d.getFullYear(), month = d.getMonth()
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const today = new Date()
  const cells: any[] = []

  // 上月填充
  const prevMonthDays = new Date(year, month, 0).getDate()
  for (let i = firstDay - 1; i >= 0; i--) {
    cells.push({ date: prevMonthDays - i, isCurrentMonth: false, isToday: false, events: [] })
  }
  // 本月
  for (let i = 1; i <= daysInMonth; i++) {
    const isToday = today.getFullYear() === year && today.getMonth() === month && today.getDate() === i
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`
    const events = plans.value
      .filter(p => p.startDate?.startsWith(dateStr))
      .map((p, idx) => ({ id: p.id, title: p.title, color: ['#409eff', '#67c23a', '#e6a23c', '#f56c6c'][idx % 4] }))
    cells.push({ date: i, isCurrentMonth: true, isToday, events })
  }
  // 下月填充
  const remaining = 42 - cells.length
  for (let i = 1; i <= remaining; i++) {
    cells.push({ date: i, isCurrentMonth: false, isToday: false, events: [] })
  }
  return cells
})

onMounted(() => { ElMessage.info('计划数据已加载') })

function prevMonth() { calendarDate.value = new Date(calendarDate.value.getFullYear(), calendarDate.value.getMonth() - 1, 1) }
function nextMonth() { calendarDate.value = new Date(calendarDate.value.getFullYear(), calendarDate.value.getMonth() + 1, 1) }
function goToday() { calendarDate.value = new Date() }

function showCreatePlan() {
  Object.assign(planForm, { title: '', type: '培训', startDate: '', endDate: '', participants: [], remark: '' })
  createVisible.value = true
}

function submitPlan() {
  if (!planForm.title) { ElMessage.warning('请输入计划名称'); return }
  plans.value.unshift({
    id: Date.now(), title: planForm.title, type: planForm.type,
    startDate: planForm.startDate || '待定', endDate: planForm.endDate || '待定',
    creator: '当前用户', status: 'upcoming',
    participants: planForm.participants, remark: planForm.remark
  })
  createVisible.value = false
  ElMessage.success('计划创建成功')
}

function viewPlan(row: any) { ElMessage.info(`查看计划: ${row.title}`) }
function editPlan(row: any) { ElMessage.info(`编辑计划: ${row.title}`) }
function deletePlan(row: any) {
  ElMessageBox.confirm(`确定删除「${row.title}」？`, '确认').then(() => {
    const idx = plans.value.findIndex(p => p.id === row.id)
    if (idx !== -1) plans.value.splice(idx, 1)
    ElMessage.success('计划已删除')
  }).catch(() => {})
}
</script>

<style scoped>
.page-container { padding: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; }
.page-header h2 { margin: 0; font-size: 18px; color: #303133; }
.calendar-header { display: flex; align-items: center; justify-content: center; gap: 16px; }
.calendar-title { font-size: 16px; font-weight: bold; min-width: 120px; text-align: center; }
.calendar-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 1px; }
.calendar-weekday { text-align: center; padding: 8px; font-size: 13px; color: #909399; font-weight: bold; }
.calendar-cell { min-height: 80px; padding: 6px; border: 1px solid #ebeef5; background: #fff; }
.calendar-cell.other-month { background: #f5f7fa; color: #c0c4cc; }
.calendar-cell.today { background: #ecf5ff; border-color: #409eff; }
.cell-date { font-size: 14px; font-weight: bold; }
.cell-events { margin-top: 4px; }
.event-dot { font-size: 11px; color: #fff; padding: 1px 4px; border-radius: 3px; margin-bottom: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.list-header { display: flex; justify-content: space-between; align-items: center; }
</style>
