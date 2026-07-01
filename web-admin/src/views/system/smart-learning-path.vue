<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="page-header">
          <h2>智能学习路径</h2>
          <el-button type="primary" @click="generatePath">重新生成路径</el-button>
        </div>
      </template>

      <!-- 学习路径步骤条 -->
      <el-card shadow="never" class="path-card">
        <template #header><span>推荐学习路径</span></template>
        <el-steps :active="activeStep" finish-status="success" align-center>
          <el-step v-for="(step, i) in learningPath" :key="i" :title="step.title" :description="step.desc" />
        </el-steps>
      </el-card>

      <!-- 每个阶段推荐课程 -->
      <el-row :gutter="16" style="margin-top: 20px">
        <el-col :span="8" v-for="(stage, index) in learningPath" :key="index">
          <el-card shadow="hover" class="stage-card" :class="{ 'active-stage': index === activeStep }">
            <template #header>
              <div class="stage-header">
                <el-tag :type="index < activeStep ? 'success' : (index === activeStep ? '' : 'info')" size="small">
                  阶段 {{ index + 1 }}
                </el-tag>
                <span>{{ stage.title }}</span>
              </div>
            </template>
            <div v-for="course in stage.courses" :key="course.id" class="course-card" @click="selectCourse(course)">
              <div class="course-info">
                <h4>{{ course.name }}</h4>
                <p>{{ course.desc }}</p>
              </div>
              <div class="course-meta">
                <el-tag size="small" type="warning">{{ course.duration }}</el-tag>
                <el-tag size="small" :type="course.completed ? 'success' : 'info'">
                  {{ course.completed ? '已完成' : '未学习' }}
                </el-tag>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'

const activeStep = ref(1)

const learningPath = ref([
  {
    title: '基础入门',
    desc: '掌握AI基础概念',
    courses: [
      { id: 1, name: 'AI概念入门', desc: '了解人工智能基本概念', duration: '2h', completed: true },
      { id: 2, name: '工具操作基础', desc: '学习平台基本操作', duration: '1.5h', completed: true }
    ]
  },
  {
    title: '进阶提升',
    desc: '深化技能应用',
    courses: [
      { id: 3, name: '提示词工程', desc: '高效编写AI提示词', duration: '3h', completed: false },
      { id: 4, name: '图像生成进阶', desc: '掌握Stable Diffusion', duration: '4h', completed: false },
      { id: 5, name: '文案创作技巧', desc: 'AI辅助文案写作', duration: '2.5h', completed: false }
    ]
  },
  {
    title: '实战精通',
    desc: '项目实战应用',
    courses: [
      { id: 6, name: '营销素材实战', desc: '完整营销素材制作', duration: '5h', completed: false },
      { id: 7, name: '品牌视觉体系', desc: '构建品牌AI视觉', duration: '4h', completed: false }
    ]
  }
])

onMounted(() => { ElMessage.success('学习路径已生成') })

function generatePath() {
  activeStep.value = 0
  ElMessage.info('正在重新分析并生成学习路径...')
  setTimeout(() => {
    activeStep.value = 1
    ElMessage.success('学习路径已更新')
  }, 1000)
}

function selectCourse(course: any) {
  ElMessage.info(`开始学习: ${course.name}`)
}
</script>

<style scoped>
.page-container { padding: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; }
.page-header h2 { margin: 0; font-size: 18px; color: #303133; }
.path-card { margin-bottom: 8px; }
.stage-card { transition: box-shadow 0.3s; }
.stage-card.active-stage { box-shadow: 0 2px 12px rgba(64, 158, 255, 0.3); }
.stage-header { display: flex; gap: 8px; align-items: center; }
.course-card { padding: 10px; margin-bottom: 8px; border: 1px solid #ebeef5; border-radius: 6px; cursor: pointer; transition: background 0.2s; }
.course-card:hover { background: #f5f7fa; }
.course-info h4 { margin: 0 0 4px; font-size: 14px; }
.course-info p { margin: 0; font-size: 12px; color: #909399; }
.course-meta { display: flex; gap: 6px; margin-top: 8px; }
</style>
