<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="page-header">
          <h2>学习记录</h2>
          <el-button @click="exportRecords">导出记录</el-button>
        </div>
      </template>

      <!-- 筛选 -->
      <el-form :inline="true" :model="filterForm" class="search-form">
        <el-form-item label="课程名称"><el-input v-model="filterForm.keyword" placeholder="搜索" clearable style="width: 180px" /></el-form-item>
        <el-form-item label="状态">
          <el-select v-model="filterForm.status" placeholder="全部" clearable style="width: 120px">
            <el-option label="已完成" value="completed" />
            <el-option label="进行中" value="in_progress" />
          </el-select>
        </el-form-item>
        <el-form-item label="日期范围">
          <el-date-picker v-model="filterForm.dateRange" type="daterange" range-separator="至" start-placeholder="开始" end-placeholder="结束" style="width: 240px" />
        </el-form-item>
        <el-form-item><el-button type="primary" @click="loadRecords">搜索</el-button></el-form-item>
      </el-form>

      <!-- 记录列表 -->
      <el-table :data="records" v-loading="loading" stripe>
        <el-table-column prop="courseName" label="课程名称" min-width="200" />
        <el-table-column prop="category" label="分类" width="100">
          <template #default="{ row }"><el-tag size="small">{{ row.category }}</el-tag></template>
        </el-table-column>
        <el-table-column prop="duration" label="学习时长" width="100" />
        <el-table-column prop="progress" label="进度" width="150">
          <template #default="{ row }">
            <el-progress :percentage="row.progress" :status="row.progress === 100 ? 'success' : undefined" />
          </template>
        </el-table-column>
        <el-table-column prop="date" label="学习日期" width="120" />
        <el-table-column prop="score" label="得分" width="80">
          <template #default="{ row }">
            <el-tag v-if="row.score" :type="row.score >= 80 ? 'success' : 'warning'" size="small">{{ row.score }}</el-tag>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column prop="certificate" label="证书" width="80">
          <template #default="{ row }">
            <el-tag v-if="row.certificate" type="success" size="small">已获取</el-tag>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100">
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
        :page-sizes="[10, 20, 50]"
        :total="total"
        layout="total, sizes, prev, pager, next"
        @current-change="loadRecords"
        @size-change="loadRecords"
      />
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'

const loading = ref(false)
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)
const filterForm = reactive({ keyword: '', status: '', dateRange: null as any })

const records = ref<any[]>([])

onMounted(() => loadRecords())

function loadRecords() {
  loading.value = true
  setTimeout(() => {
    records.value = [
      { courseName: 'AI基础入门', category: 'AI基础', duration: '3h', progress: 100, date: '2026-05-05', score: 92, certificate: true },
      { courseName: '提示词工程', category: 'AI进阶', duration: '2h', progress: 75, date: '2026-05-07', score: null, certificate: false },
      { courseName: '产品知识培训', category: '产品', duration: '4h', progress: 100, date: '2026-05-01', score: 88, certificate: true },
      { courseName: '销售技巧提升', category: '销售', duration: '1h', progress: 20, date: '2026-05-03', score: null, certificate: false },
      { courseName: '图像生成实战', category: 'AI进阶', duration: '2.5h', progress: 40, date: '2026-05-06', score: null, certificate: false },
      { courseName: '客户服务标准', category: '服务', duration: '3h', progress: 100, date: '2026-04-28', score: 85, certificate: true },
      { courseName: '合规操作指南', category: '合规', duration: '1.5h', progress: 100, date: '2026-04-25', score: 95, certificate: true },
      { courseName: '管理技能培训', category: '管理', duration: '5h', progress: 60, date: '2026-05-04', score: null, certificate: false }
    ]
    total.value = 48
    loading.value = false
  }, 300)
}

function viewDetail(row: any) {
  ElMessage.info(`查看学习详情: ${row.courseName}`)
}

function exportRecords() {
  ElMessage.success('学习记录导出成功（模拟）')
}
</script>

<style scoped>
.page-container { padding: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; }
.page-header h2 { margin: 0; font-size: 18px; color: #303133; }
.search-form { margin-bottom: 16px; }
.pagination { margin-top: 16px; justify-content: flex-end; }
</style>
