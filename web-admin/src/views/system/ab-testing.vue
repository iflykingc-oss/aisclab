<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="page-header">
          <h2>A/B 测试</h2>
          <el-button type="primary" @click="showCreateExperiment">新建实验</el-button>
        </div>
      </template>

      <!-- 实验概览 -->
      <el-row :gutter="16" class="overview-row">
        <el-col :span="6" v-for="stat in expStats" :key="stat.label">
          <el-card shadow="hover" class="stat-card">
            <div class="stat-value" :style="{ color: stat.color }">{{ stat.value }}</div>
            <div class="stat-label">{{ stat.label }}</div>
          </el-card>
        </el-col>
      </el-row>

      <!-- 实验列表 -->
      <el-card shadow="never" style="margin-top: 16px">
        <template #header>
          <div class="list-header">
            <span>实验列表</span>
            <el-select v-model="statusFilter" placeholder="实验状态" clearable style="width: 120px">
              <el-option label="运行中" value="running" />
              <el-option label="已完成" value="completed" />
              <el-option label="草稿" value="draft" />
              <el-option label="已终止" value="stopped" />
            </el-select>
          </div>
        </template>
        <el-empty v-if="filteredExperiments.length === 0" description="暂无实验数据" />
        <el-table v-else :data="filteredExperiments" v-loading="loading" stripe>
          <el-table-column prop="name" label="实验名称" min-width="180" />
          <el-table-column prop="status" label="状态" width="90">
            <template #default="{ row }">
              <el-tag :type="statusMap[row.status]?.type" size="small">{{ statusMap[row.status]?.label }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="版本A" width="140">
            <template #default="{ row }">
              <span class="version-label">{{ row.variantA.name }}</span>
              <span class="version-rate">{{ row.variantA.conversionRate }}%</span>
            </template>
          </el-table-column>
          <el-table-column label="版本B" width="140">
            <template #default="{ row }">
              <span class="version-label">{{ row.variantB.name }}</span>
              <span class="version-rate">{{ row.variantB.conversionRate }}%</span>
            </template>
          </el-table-column>
          <el-table-column label="转化率差异" width="120">
            <template #default="{ row }">
              <span :style="{ color: row.diff >= 0 ? '#67c23a' : '#f56c6c', fontWeight: 'bold' }">
                {{ row.diff >= 0 ? '+' : '' }}{{ row.diff }}%
              </span>
            </template>
          </el-table-column>
          <el-table-column prop="confidence" label="置信度" width="100">
            <template #default="{ row }">
              <span>{{ row.confidence }}%</span>
            </template>
          </el-table-column>
          <el-table-column prop="participants" label="参与人数" width="100" />
          <el-table-column prop="startDate" label="开始时间" width="160" />
          <el-table-column label="操作" width="180">
            <template #default="{ row }">
              <el-button link type="primary" @click="viewExperiment(row)">详情</el-button>
              <el-button link v-if="row.status === 'running'" type="warning" @click="stopExperiment(row)">停止</el-button>
              <el-button link v-if="row.status === 'draft'" type="success" @click="startExperiment(row)">启动</el-button>
              <el-button link type="danger" @click="deleteExperiment(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-card>
    </el-card>

    <!-- 新建实验弹窗 -->
    <el-dialog v-model="createVisible" title="新建A/B测试实验" width="600px">
      <el-form :model="expForm" label-width="110px">
        <el-form-item label="实验名称">
          <el-input v-model="expForm.name" placeholder="请输入实验名称" />
        </el-form-item>
        <el-form-item label="测试目标">
          <el-select v-model="expForm.goal" style="width: 100%">
            <el-option label="提升注册转化率" value="registration" />
            <el-option label="提升付费转化" value="purchase" />
            <el-option label="提升功能使用率" value="usage" />
            <el-option label="提升留存率" value="retention" />
          </el-select>
        </el-form-item>
        <el-form-item label="版本A名称">
          <el-input v-model="expForm.variantAName" placeholder="对照组名称" />
        </el-form-item>
        <el-form-item label="版本B名称">
          <el-input v-model="expForm.variantBName" placeholder="实验组名称" />
        </el-form-item>
        <el-form-item label="流量分配">
          <el-slider v-model="expForm.trafficA" :marks="{ 50: '50/50' }" :min="10" :max="90" show-input style="width: 300px" />
          <span style="margin-left: 8px; color: #909399">A:{{ expForm.trafficA }}% / B:{{ 100 - expForm.trafficA }}%</span>
        </el-form-item>
        <el-form-item label="实验周期">
          <el-date-picker v-model="expForm.duration" type="daterange" range-separator="至" start-placeholder="开始" end-placeholder="结束" style="width: 100%" />
        </el-form-item>
        <el-form-item label="假设描述">
          <el-input v-model="expForm.hypothesis" type="textarea" :rows="3" placeholder="描述你期望的结果和假设" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createVisible = false">取消</el-button>
        <el-button @click="saveDraft">保存草稿</el-button>
        <el-button type="primary" @click="startExp">创建并启动</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'

const loading = ref(true)
const statusFilter = ref('')
const createVisible = ref(false)

const statusMap: Record<string, { label: string; type: string }> = {
  running: { label: '运行中', type: '' },
  completed: { label: '已完成', type: 'success' },
  draft: { label: '草稿', type: 'info' },
  stopped: { label: '已终止', type: 'danger' }
}

const expStats = ref([
  { label: '总实验数', value: '12', color: '#409eff' },
  { label: '运行中', value: '3', color: '#67c23a' },
  { label: '显著结果', value: '5', color: '#e6a23c' },
  { label: '平均提升', value: '+8.2%', color: '#f56c6c' }
])

const experiments = ref([
  {
    id: 1, name: '首页改版 - 按钮颜色对比', status: 'running',
    variantA: { name: '蓝色按钮', conversionRate: 12.5 },
    variantB: { name: '橙色按钮', conversionRate: 14.8 },
    diff: 2.3, confidence: 92, participants: 4520, startDate: '2026-04-20 00:00'
  },
  {
    id: 2, name: '注册流程 - 表单简化测试', status: 'running',
    variantA: { name: '原始表单', conversionRate: 8.2 },
    variantB: { name: '简化表单', conversionRate: 11.6 },
    diff: 3.4, confidence: 85, participants: 3200, startDate: '2026-04-25 00:00'
  },
  {
    id: 3, name: '定价页面 - 年付折扣展示', status: 'completed',
    variantA: { name: '月付优先', conversionRate: 6.8 },
    variantB: { name: '年付优先', conversionRate: 9.4 },
    diff: 2.6, confidence: 98, participants: 8600, startDate: '2026-04-01 00:00'
  },
  {
    id: 4, name: '通知文案 - 语气对比', status: 'completed',
    variantA: { name: '正式语气', conversionRate: 15.2 },
    variantB: { name: '轻松语气', conversionRate: 14.1 },
    diff: -1.1, confidence: 45, participants: 5400, startDate: '2026-03-15 00:00'
  },
  {
    id: 5, name: 'AI助手头像选择', status: 'draft',
    variantA: { name: '机器人形象', conversionRate: 0 },
    variantB: { name: '人物形象', conversionRate: 0 },
    diff: 0, confidence: 0, participants: 0, startDate: ''
  }
])

const expForm = reactive({
  name: '', goal: 'registration', variantAName: '对照组', variantBName: '实验组',
  trafficA: 50, duration: null as any, hypothesis: ''
})

const filteredExperiments = computed(() => {
  if (!statusFilter.value) return experiments.value
  return experiments.value.filter(e => e.status === statusFilter.value)
})

onMounted(() => {
  // 模拟加载延迟
  setTimeout(() => {
    loading.value = false
    ElMessage.info('实验数据已加载')
  }, 600)
})

function showCreateExperiment() {
  Object.assign(expForm, { name: '', goal: 'registration', variantAName: '对照组', variantBName: '实验组', trafficA: 50, duration: null, hypothesis: '' })
  createVisible.value = true
}

function saveDraft() {
  if (!expForm.name) { ElMessage.warning('请输入实验名称'); return }
  experiments.value.unshift({
    id: Date.now(), name: expForm.name, status: 'draft',
    variantA: { name: expForm.variantAName, conversionRate: 0 },
    variantB: { name: expForm.variantBName, conversionRate: 0 },
    diff: 0, confidence: 0, participants: 0, startDate: ''
  })
  createVisible.value = false
  ElMessage.success('实验已保存为草稿')
}

function startExp() {
  if (!expForm.name) { ElMessage.warning('请输入实验名称'); return }
  experiments.value.unshift({
    id: Date.now(), name: expForm.name, status: 'running',
    variantA: { name: expForm.variantAName, conversionRate: 0 },
    variantB: { name: expForm.variantBName, conversionRate: 0 },
    diff: 0, confidence: 0, participants: 0,
    startDate: new Date().toLocaleString('zh-CN')
  })
  createVisible.value = false
  ElMessage.success('实验已创建并启动')
}

function viewExperiment(row: any) { ElMessage.info(`查看实验详情: ${row.name}`) }

function stopExperiment(row: any) {
  ElMessageBox.confirm(`确定停止实验「${row.name}」？`, '确认').then(() => {
    row.status = 'stopped'
    ElMessage.info('实验已停止')
  }).catch(() => {})
}

function startExperiment(row: any) {
  row.status = 'running'
  row.startDate = new Date().toLocaleString('zh-CN')
  ElMessage.success('实验已启动')
}

function deleteExperiment(row: any) {
  ElMessageBox.confirm(`确定删除实验「${row.name}」？`, '确认').then(() => {
    const idx = experiments.value.findIndex(e => e.id === row.id)
    if (idx !== -1) experiments.value.splice(idx, 1)
    ElMessage.success('实验已删除')
  }).catch(() => {})
}
</script>

<style scoped>
.page-container { padding: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; }
.page-header h2 { margin: 0; font-size: 18px; color: #303133; }
.overview-row { margin-bottom: 8px; }
.stat-card { text-align: center; padding: 20px; }
.stat-value { font-size: 32px; font-weight: bold; }
.stat-label { font-size: 14px; color: #909399; margin-top: 4px; }
.list-header { display: flex; justify-content: space-between; align-items: center; }
.version-label { display: block; font-size: 13px; color: #606266; }
.version-rate { font-size: 18px; font-weight: bold; color: #409eff; }
</style>
