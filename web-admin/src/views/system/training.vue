<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="page-header">
          <h2>员工培训</h2>
          <el-button type="primary" @click="showAddCourse">新建课程</el-button>
        </div>
      </template>

      <!-- 搜索筛选 -->
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="课程名称"><el-input v-model="searchForm.keyword" placeholder="搜索课程" clearable style="width: 200px" /></el-form-item>
        <el-form-item label="状态">
          <el-select v-model="searchForm.status" placeholder="全部" clearable style="width: 120px">
            <el-option label="进行中" value="active" />
            <el-option label="已完成" value="completed" />
            <el-option label="未开始" value="pending" />
          </el-select>
        </el-form-item>
        <el-form-item><el-button type="primary" @click="loadCourses">搜索</el-button></el-form-item>
      </el-form>

      <!-- 课程列表 -->
      <el-table :data="courses" v-loading="loading" stripe>
        <el-table-column prop="name" label="课程名称" min-width="200" />
        <el-table-column prop="instructor" label="讲师" width="120" />
        <el-table-column prop="category" label="分类" width="120">
          <template #default="{ row }"><el-tag size="small">{{ row.category }}</el-tag></template>
        </el-table-column>
        <el-table-column label="学习进度" width="200">
          <template #default="{ row }">
            <el-progress :percentage="row.progress" :status="row.progress === 100 ? 'success' : undefined" />
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="statusType[row.status]">{{ statusLabel[row.status] }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150">
          <template #default="{ row }">
            <el-button link type="primary" @click="playCourse(row)">学习</el-button>
            <el-button link type="info" @click="viewDetail(row)">详情</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-pagination
        class="pagination"
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :total="total"
        layout="total, prev, pager, next"
      />
    </el-card>

    <!-- 视频播放器对话框 -->
    <el-dialog v-model="playerVisible" :title="currentCourse?.name" width="800px">
      <div class="video-player">
        <div class="video-placeholder">
          <el-icon :size="64" color="#909399"><VideoPlay /></el-icon>
          <p>视频播放区域 - {{ currentCourse?.name }}</p>
          <el-progress :percentage="currentCourse?.progress || 0" style="width: 300px; margin-top: 16px" />
        </div>
      </div>
      <template #footer>
        <el-button @click="playerVisible = false">关闭</el-button>
        <el-button type="primary" @click="markComplete">标记完成</el-button>
      </template>
    </el-dialog>

    <!-- 新建课程对话框 -->
    <el-dialog v-model="addVisible" title="新建课程" width="500px">
      <el-form :model="courseForm" label-width="80px">
        <el-form-item label="课程名称"><el-input v-model="courseForm.name" /></el-form-item>
        <el-form-item label="讲师"><el-input v-model="courseForm.instructor" /></el-form-item>
        <el-form-item label="分类">
          <el-select v-model="courseForm.category" style="width: 100%">
            <el-option label="产品知识" value="产品知识" />
            <el-option label="销售技巧" value="销售技巧" />
            <el-option label="服务规范" value="服务规范" />
            <el-option label="合规培训" value="合规培训" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="addVisible = false">取消</el-button>
        <el-button type="primary" @click="saveCourse">创建</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { VideoPlay } from '@element-plus/icons-vue'

const loading = ref(false)
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)
const searchForm = reactive({ keyword: '', status: '' })
const playerVisible = ref(false)
const addVisible = ref(false)
const currentCourse = ref<any>(null)
const courseForm = reactive({ name: '', instructor: '', category: '' })

const statusType: Record<string, string> = { active: 'warning', completed: 'success', pending: 'info' }
const statusLabel: Record<string, string> = { active: '进行中', completed: '已完成', pending: '未开始' }

const allCourses = ref<any[]>([])
const courses = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return allCourses.value.slice(start, start + pageSize.value)
})

onMounted(() => loadCourses())

function loadCourses() {
  loading.value = true
  setTimeout(() => {
    allCourses.value = [
      { id: 1, name: '新员工入职培训', instructor: '张老师', category: '产品知识', progress: 75, status: 'active' },
      { id: 2, name: '销售话术进阶', instructor: '李经理', category: '销售技巧', progress: 100, status: 'completed' },
      { id: 3, name: '客户服务标准', instructor: '王老师', category: '服务规范', progress: 30, status: 'active' },
      { id: 4, name: '合规操作指南', instructor: '赵法务', category: '合规培训', progress: 0, status: 'pending' },
      { id: 5, name: 'AI工具使用基础', instructor: '刘技术', category: '产品知识', progress: 50, status: 'active' }
    ]
    total.value = allCourses.value.length
    loading.value = false
  }, 300)
}

function playCourse(row: any) {
  currentCourse.value = row
  playerVisible.value = true
}

function viewDetail(row: any) {
  ElMessage.info(`查看课程详情: ${row.name}`)
}

function markComplete() {
  if (currentCourse.value) {
    currentCourse.value.progress = 100
    currentCourse.value.status = 'completed'
    ElMessage.success('已标记为完成')
    playerVisible.value = false
  }
}

function showAddCourse() {
  Object.assign(courseForm, { name: '', instructor: '', category: '' })
  addVisible.value = true
}

function saveCourse() {
  if (!courseForm.name) { ElMessage.warning('请填写课程名称'); return }
  allCourses.value.unshift({
    id: Date.now(), name: courseForm.name, instructor: courseForm.instructor,
    category: courseForm.category, progress: 0, status: 'pending'
  })
  total.value = allCourses.value.length
  addVisible.value = false
  ElMessage.success('课程创建成功')
}
</script>

<style scoped>
.page-container { padding: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; }
.page-header h2 { margin: 0; font-size: 18px; color: #303133; }
.search-form { margin-bottom: 16px; }
.pagination { margin-top: 16px; justify-content: flex-end; }
.video-player { min-height: 360px; display: flex; align-items: center; justify-content: center; background: #f5f7fa; border-radius: 8px; }
.video-placeholder { text-align: center; color: #909399; }
</style>
