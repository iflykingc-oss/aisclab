<template>
  <div class="review-page">
    <el-page-header @back="$router.back()" title="返回" content="审核管理" />
    
    <el-row :gutter="20" style="margin-top: 20px">
      <el-col :span="16">
        <el-card>
          <template #header>待审核素材</template>
          <el-table :data="pendingMaterials" v-loading="loading">
            <el-table-column prop="name" label="名称" />
            <el-table-column prop="category" label="分类" width="100" />
            <el-table-column prop="createdBy" label="提交人" width="120" />
            <el-table-column prop="createdAt" label="提交时间" width="160" />
            <el-table-column label="操作" width="200">
              <template #default="{ row }">
                <el-button link type="success" @click="approve(row)">通过</el-button>
                <el-button link type="danger" @click="reject(row)">拒绝</el-button>
              </template>
            </el-table-column>
          </el-table>
          <template #empty>
            <el-empty description="暂无待审核素材" />
          </template>
        </el-card>
      </el-col>
      
      <el-col :span="8">
        <el-card>
          <template #header>审核操作</template>
          <div v-if="selectedMaterial">
            <p><strong>素材：</strong>{{ selectedMaterial.name }}</p>
            <p><strong>提交人：</strong>{{ selectedMaterial.createdBy }}</p>
            <p><strong>提交时间：</strong>{{ selectedMaterial.createdAt }}</p>
            <el-divider />
            <el-input v-model="reviewComment" type="textarea" placeholder="审核备注（可选）" :rows="4" />
            <div style="margin-top: 16px; display: flex; gap: 12px">
              <el-button type="success" @click="submitReview('approved')" :loading="submitting">通过</el-button>
              <el-button type="danger" @click="submitReview('rejected')" :loading="submitting">拒绝</el-button>
            </div>
          </div>
          <el-empty v-else description="请选择素材进行审核" />
        </el-card>
        
        <el-card style="margin-top: 20px">
          <template #header>AI 标识合规检查</template>
          <div v-if="selectedMaterial?.aiGenerated">
            <el-alert title="此素材为 AI 生成" type="info" :closable="false" />
            <p style="margin-top: 12px">标识文字：{{ selectedMaterial.watermarkText || 'AI生成' }}</p>
            <p>生成时间：{{ selectedMaterial.generatedAt || '-' }}</p>
          </div>
          <el-empty v-else description="当前素材非 AI 生成" />
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus'
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import type { Material } from '../../types'
import { getPendingReviews, submitReview as submitReviewApi } from '@/api/review'
import { getMaterial } from '@/api/material'

const route = useRoute()
const loading = ref(false)
const submitting = ref(false)
const pendingMaterials = ref<Material[]>([])
const selectedMaterial = ref<Material | null>(null)
const reviewComment = ref('')

onMounted(() => { loadPending() })

async function loadPending() {
  loading.value = true
  try {
    const res = await getPendingReviews()
    if (res.success && res.data) {
      // Convert review records to material-like objects for display
      const items = res.data.items ?? []
      pendingMaterials.value = items.map((item: any) => ({
        id: item.materialId,
        name: item.materialName,
        type: 'image',
        category: '',
        status: 'pending',
        createdBy: item.creatorName || item.reviewerName || '',
        createdAt: item.createdAt || item.reviewedAt,
        tags: []
      }))
    } else {
      pendingMaterials.value = []
    }

    // If came from list with a specific ID, load that material
    const materialId = route.query.id as string
    if (materialId) {
      const matRes = await getMaterial(materialId)
      if (matRes.success && matRes.data) {
        selectedMaterial.value = matRes.data
      }
    }
  } finally { loading.value = false }
}

function selectMaterial(row: Material) { selectedMaterial.value = row }
function approve(row: Material) {
  selectMaterial(row)
  reviewComment.value = ''
  ElMessage.info(`已选中「${row.name}」，请填写审核意见后提交`)
}
function reject(row: Material) {
  selectMaterial(row)
  reviewComment.value = ''
  ElMessage.info(`已选中「${row.name}」，请填写拒绝原因后提交`)
}

async function submitReview(status: 'approved' | 'rejected') {
  if (!selectedMaterial.value) return
  submitting.value = true
  try {
    const action = status === 'approved' ? 'approve' : 'reject'
    const res = await submitReviewApi({
      materialId: selectedMaterial.value.id,
      action,
      comment: reviewComment.value
    })
    if (res.success) {
      ElMessage.success(status === 'approved' ? '审核通过' : '已拒绝')
      selectedMaterial.value = null
      reviewComment.value = ''
      loadPending()
    } else {
      ElMessage.error(res.message || '审核失败')
    }
  } catch (e: any) {
    ElMessage.error(e.message || '审核失败')
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.review-page { padding: 20px; }
</style>
