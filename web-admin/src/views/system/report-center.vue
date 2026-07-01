<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="page-header">
          <h2>报表中心</h2>
          <div>
            <el-select v-model="selectedStore" placeholder="选择门店" clearable style="width: 160px; margin-right: 8px">
              <el-option label="全部门店" value="" />
              <el-option label="旗舰店-A" value="store-a" />
              <el-option label="分店-B" value="store-b" />
              <el-option label="分店-C" value="store-c" />
              <el-option label="分店-D" value="store-d" />
            </el-select>
            <el-date-picker v-model="dateRange" type="daterange" range-separator="至" start-placeholder="开始" end-placeholder="结束" style="width: 260px; margin-right: 8px" />
            <el-button type="primary" @click="generateReport">生成报表</el-button>
            <el-button type="success" @click="exportReport">导出</el-button>
          </div>
        </div>
      </template>

      <!-- 关键指标卡片 -->
      <el-row :gutter="16" class="kpi-row">
        <el-col :span="6" v-for="kpi in kpis" :key="kpi.label">
          <el-card shadow="hover" class="kpi-card">
            <div class="kpi-value" :style="{ color: kpi.color }">{{ kpi.value }}</div>
            <div class="kpi-label">{{ kpi.label }}</div>
            <div class="kpi-trend" :class="kpi.trend >= 0 ? 'up' : 'down'">
              {{ kpi.trend >= 0 ? '↑' : '↓' }} {{ Math.abs(kpi.trend) }}% 较上期
            </div>
          </el-card>
        </el-col>
      </el-row>

      <!-- 图表区域 -->
      <el-row :gutter="16" style="margin-top: 20px">
        <el-col :span="12">
          <el-card shadow="never">
            <template #header><span>学习趋势（折线图）</span></template>
            <div class="chart-placeholder">
              <div class="chart-bars">
                <div v-for="(h, i) in lineData" :key="i" class="line-bar" :style="{ height: h + '%' }">
                  <span class="bar-label">{{ lineLabels[i] }}</span>
                </div>
              </div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="12">
          <el-card shadow="never">
            <template #header><span>课程分布（柱状图）</span></template>
            <div class="chart-placeholder">
              <div class="chart-bars">
                <div v-for="(h, i) in barData" :key="i" class="chart-bar" :style="{ height: h + '%', background: barColors[i] }">
                  <span class="bar-value">{{ h }}</span>
                  <span class="bar-label">{{ barLabels[i] }}</span>
                </div>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>

      <!-- 数据明细表 -->
      <el-card shadow="never" style="margin-top: 16px">
        <template #header><span>数据明细</span></template>
        <el-table :data="reportData" stripe>
          <el-table-column prop="date" label="日期" width="120" />
          <el-table-column prop="learners" label="学习人数" width="100" />
          <el-table-column prop="courses" label="课程数" width="100" />
          <el-table-column prop="hours" label="总学时" width="100" />
          <el-table-column prop="completion" label="完成率" width="100">
            <template #default="{ row }">
              <el-progress :percentage="row.completion" :stroke-width="12" />
            </template>
          </el-table-column>
          <el-table-column label="趋势" width="100">
            <template #default="{ row }">
              <span :style="{ color: row.trend >= 0 ? '#67c23a' : '#f56c6c' }">
                {{ row.trend >= 0 ? '↑' : '↓' }} {{ Math.abs(row.trend) }}%
              </span>
            </template>
          </el-table-column>
        </el-table>
      </el-card>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'

const dateRange = ref<[Date, Date] | null>(null)
const selectedStore = ref('')

const kpis = ref([
  { label: '总营收', value: '¥ 128.6 万', trend: 12.5, color: '#409eff' },
  { label: '客流总数', value: '3,286', trend: 8.3, color: '#67c23a' },
  { label: '客单价', value: '¥ 391', trend: -2.1, color: '#e6a23c' },
  { label: '转化率', value: '78.5%', trend: 5.7, color: '#f56c6c' }
])

const lineLabels = ['1月', '2月', '3月', '4月', '5月', '6月', '7月']
const lineData = [30, 45, 55, 40, 65, 75, 80]
const barLabels = ['产品知识', '销售技巧', '服务规范', '合规培训', 'AI工具', '管理技能']
const barData = [85, 72, 60, 45, 90, 55]
const barColors = ['#409eff', '#67c23a', '#e6a23c', '#f56c6c', '#909399', '#a0cfff']

const reportData = ref([
  { date: '2026-05-07', learners: 156, courses: 28, hours: 342, completion: 82, trend: 5.2 },
  { date: '2026-05-06', learners: 142, courses: 25, hours: 310, completion: 78, trend: -1.3 },
  { date: '2026-05-05', learners: 168, courses: 30, hours: 380, completion: 85, trend: 3.8 },
  { date: '2026-05-04', learners: 135, courses: 22, hours: 290, completion: 74, trend: -2.5 },
  { date: '2026-05-03', learners: 148, courses: 26, hours: 325, completion: 80, trend: 1.6 }
])

onMounted(() => { ElMessage.info('报表数据已加载') })

function generateReport() {
  const storeName = selectedStore.value || '全部门店'
  ElMessage.success(`已生成 ${storeName} 的报表数据`)
}

function exportReport() {
  ElMessage.success('报表导出成功（模拟）')
}
</script>

<style scoped>
.page-container { padding: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; }
.page-header h2 { margin: 0; font-size: 18px; color: #303133; }
.kpi-row { margin-bottom: 8px; }
.kpi-card { text-align: center; }
.kpi-value { font-size: 32px; font-weight: bold; margin-bottom: 4px; }
.kpi-label { font-size: 14px; color: #909399; }
.kpi-trend { font-size: 12px; margin-top: 4px; }
.kpi-trend.up { color: #67c23a; }
.kpi-trend.down { color: #f56c6c; }
.chart-placeholder { height: 240px; display: flex; align-items: flex-end; justify-content: center; padding: 0 20px; }
.chart-bars { display: flex; align-items: flex-end; gap: 16px; height: 100%; width: 100%; justify-content: space-around; }
.chart-bar { display: flex; flex-direction: column; align-items: center; justify-content: flex-end; min-width: 40px; height: 100%; border-radius: 4px 4px 0 0; transition: opacity 0.2s; position: relative; }
.chart-bar:hover { opacity: 0.8; }
.line-bar { display: flex; flex-direction: column; align-items: center; min-width: 30px; height: 100%; position: relative; background: linear-gradient(to top, #409eff, #a0cfff); border-radius: 4px 4px 0 0; }
.bar-value { position: absolute; top: -20px; font-size: 11px; font-weight: bold; }
.bar-label { font-size: 11px; color: #909399; margin-top: 8px; }
</style>
