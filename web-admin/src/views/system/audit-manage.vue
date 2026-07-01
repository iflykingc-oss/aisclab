<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="page-header">
          <h2>审核管理</h2>
          <el-button type="primary" @click="loadData">
            <el-icon><Refresh /></el-icon> 刷新
          </el-button>
        </div>
      </template>

      <!-- 筛选 -->
      <el-form :inline="true" :model="filterForm" class="search-form">
        <el-form-item label="状态">
          <el-select v-model="filterForm.status" placeholder="全部" clearable style="width: 140px">
            <el-option label="待审核" value="pending" />
            <el-option label="已通过" value="approved" />
            <el-option label="已拒绝" value="rejected" />
          </el-select>
        </el-form-item>
        <el-form-item label="审核人">
          <el-input v-model="filterForm.reviewer" placeholder="搜索审核人" clearable style="width: 150px" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="loadData">搜索</el-button>
          <el-button @click="resetFilter">重置</el-button>
        </el-form-item>
      </el-form>

      <!-- 审核记录列表 -->
      <el-table :data="auditList" v-loading="loading" stripe>
        <el-table-column prop="time" label="审核时间" width="170" sortable />
        <el-table-column prop="materialName" label="素材名称" min-width="180" />
        <el-table-column prop="submitter" label="提交人" width="100" />
        <el-table-column prop="reviewer" label="审核人" width="100" />
        <el-table-column prop="status" label="审核结果" width="100">
          <template #default="{ row }">
            <el-tag :type="statusMap[row.status]?.type">{{ statusMap[row.status]?.label }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="comment" label="审核备注" min-width="200" show-overflow-tooltip />
        <el-table-column label="操作" width="80">
          <template #default="{ row }">
            <el-button link type="primary" @click="viewDetail(row)">详情</el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无审核记录">
            <el-skeleton :rows="5" animated />
          </el-empty>
        </template>
      </el-table>

      <!-- 分页 -->
      <el-pagination
        class="pagination"
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :page-sizes="[10, 20, 50]"
        :total="total"
        layout="total, sizes, prev, pager, next"
        @current-change="loadData"
        @size-change="loadData"
      />
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Refresh } from '@element-plus/icons-vue'
import { getReviewHistory } from '@/api/review'

const loading = ref(false)
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)

const filterForm = reactive({ status: '', reviewer: '' })

const statusMap: Record<string, { label: string; type: string }> = {
  pending: { label: '待审核', type: 'warning' },
  approved: { label: '已通过', type: 'success' },
  rejected: { label: '已拒绝', type: 'danger' }
}

const auditList = ref<any[]>([])

onMounted(() => loadData())

async function loadData() {
  loading.value = true
  try {
    const res = await getReviewHistory()
    if (res.success && res.data) {
      auditList.value = res.data.items.map((item: any) => ({
        time: item.reviewedAt,
        materialName: item.materialName,
        submitter: item.reviewerName,
        reviewer: item.reviewerName,
        status: item.status,
        comment: item.comment || '-'
      }))
      total.value = res.data.total
    }
  } catch (e: any) {
    ElMessage.error('加载审核记录失败')
  } finally {
    loading.value = false
  }
}

function resetFilter() {
  Object.assign(filterForm, { status: '', reviewer: '' })
  loadData()
}

function viewDetail(row: any) {
  ElMessage.info(`审核详情: ${row.materialName} - ${statusMap[row.status]?.label}`)
}
</script>

<style scoped>
.page-container { padding: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; }
.page-header h2 { margin: 0; font-size: 18px; color: #303133; }
.search-form { margin-bottom: 16px; }
.pagination { margin-top: 16px; justify-content: flex-end; }
</style>
