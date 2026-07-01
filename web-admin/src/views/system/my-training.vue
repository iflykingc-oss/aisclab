<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="page-header">
          <h2>我的学习</h2>
        </div>
      </template>

      <!-- 学习统计 -->
      <el-row :gutter="16" class="stats-row">
        <el-col :span="6" v-for="stat in stats" :key="stat.label">
          <el-card shadow="hover" class="stat-card">
            <div class="stat-icon" :style="{ background: stat.bgColor }">
              <el-icon :size="24"><component :is="stat.icon" /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stat.value }}</div>
              <div class="stat-label">{{ stat.label }}</div>
            </div>
          </el-card>
        </el-col>
      </el-row>

      <!-- 学习时长趋势 -->
      <el-card shadow="never" style="margin-top: 16px">
        <template #header><span>本周学习时长</span></template>
        <div class="hours-chart">
          <div v-for="(h, i) in weeklyHours" :key="i" class="hour-bar" :style="{ height: h * 3 + 'px' }">
            <span class="hour-value">{{ h }}h</span>
            <span class="hour-label">{{ weekDays[i] }}</span>
          </div>
        </div>
      </el-card>

      <!-- 我的课程 -->
      <el-card shadow="never" style="margin-top: 16px">
        <template #header>
          <div style="display: flex; justify-content: space-between; align-items: center">
            <span>我的课程</span>
            <el-radio-group v-model="courseFilter" size="small">
              <el-radio-button value="all">全部</el-radio-button>
              <el-radio-button value="progress">学习中</el-radio-button>
              <el-radio-button value="done">已完成</el-radio-button>
            </el-radio-group>
          </div>
        </template>
        <el-table :data="filteredCourses" stripe>
          <el-table-column prop="name" label="课程名称" min-width="200" />
          <el-table-column prop="category" label="分类" width="120">
            <template #default="{ row }"><el-tag size="small">{{ row.category }}</el-tag></template>
          </el-table-column>
          <el-table-column label="进度" width="200">
            <template #default="{ row }">
              <el-progress :percentage="row.progress" :status="row.progress === 100 ? 'success' : undefined" />
            </template>
          </el-table-column>
          <el-table-column prop="lastLearn" label="最近学习" width="120" />
          <el-table-column label="操作" width="100">
            <template #default="{ row }">
              <el-button link type="primary" @click="continueLearn(row)">
                {{ row.progress === 100 ? '复习' : '继续' }}
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-card>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Clock, Document, TrendCharts, Medal } from '@element-plus/icons-vue'

const courseFilter = ref('all')

const stats = ref([
  { label: '累计学时', value: '86h', icon: Clock, bgColor: '#ecf5ff' },
  { label: '完成课程', value: '12', icon: Document, bgColor: '#f0f9eb' },
  { label: '学习天数', value: '45', icon: TrendCharts, bgColor: '#fdf6ec' },
  { label: '获得证书', value: '3', icon: Medal, bgColor: '#fef0f0' }
])

const weekDays = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
const weeklyHours = ref([2.5, 1.8, 3.2, 0, 2.0, 4.5, 1.5])

const myCourses = ref([
  { id: 1, name: 'AI基础入门', category: 'AI基础', progress: 100, lastLearn: '05-05', status: 'done' },
  { id: 2, name: '提示词工程', category: 'AI进阶', progress: 75, lastLearn: '05-07', status: 'progress' },
  { id: 3, name: '图像生成实战', category: 'AI进阶', progress: 40, lastLearn: '05-06', status: 'progress' },
  { id: 4, name: '产品知识培训', category: '产品', progress: 100, lastLearn: '05-01', status: 'done' },
  { id: 5, name: '销售技巧提升', category: '销售', progress: 20, lastLearn: '05-03', status: 'progress' },
  { id: 6, name: '客户服务标准', category: '服务', progress: 100, lastLearn: '04-28', status: 'done' }
])

const filteredCourses = computed(() => {
  if (courseFilter.value === 'all') return myCourses.value
  return myCourses.value.filter(c => c.status === courseFilter.value)
})

onMounted(() => { ElMessage.success('学习数据已加载') })

function continueLearn(row: any) {
  ElMessage.info(`继续学习: ${row.name}`)
}
</script>

<style scoped>
.page-container { padding: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; }
.page-header h2 { margin: 0; font-size: 18px; color: #303133; }
.stats-row { margin-bottom: 8px; }
.stat-card { display: flex; align-items: center; gap: 16px; }
.stat-icon { width: 48px; height: 48px; border-radius: 12px; display: flex; align-items: center; justify-content: center; color: #409eff; }
.stat-info { flex: 1; }
.stat-value { font-size: 24px; font-weight: bold; color: #303133; }
.stat-label { font-size: 13px; color: #909399; }
.hours-chart { display: flex; align-items: flex-end; gap: 24px; height: 180px; padding: 20px 0; justify-content: center; }
.hour-bar { display: flex; flex-direction: column; align-items: center; justify-content: flex-end; width: 48px; background: linear-gradient(to top, #409eff, #a0cfff); border-radius: 4px 4px 0 0; min-height: 20px; transition: opacity 0.2s; }
.hour-bar:hover { opacity: 0.8; }
.hour-value { font-size: 11px; font-weight: bold; margin-bottom: 4px; }
.hour-label { font-size: 12px; color: #909399; margin-top: 8px; }
</style>
