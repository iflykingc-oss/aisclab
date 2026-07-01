<template>
  <div class="model-config-page">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>模型配置</span>
          <el-button type="primary" @click="handleAdd">添加模型</el-button>
        </div>
      </template>
      <el-table :data="modelList" v-loading="loading" style="width: 100%">
        <el-table-column prop="name" label="模型名称" />
        <el-table-column prop="provider" label="提供商" />
        <el-table-column prop="status" label="状态">
          <template #default="{ row }">
            <el-tag :type="row.status === 'active' ? 'success' : 'info'">
              {{ row.status === 'active' ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150">
          <template #default="{ row }">
            <el-button link type="primary" @click="handleEdit(row)">编辑</el-button>
            <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'

const loading = ref(false)
const modelList = ref<any[]>([])

onMounted(async () => {
  loading.value = true
  try {
    const { callFunction } = await import('@/api/cloud')
    const res = await callFunction('ai-service', { action: 'listModels' })
    modelList.value = res.data || []
  } catch (e) {
    console.error('Failed to load models:', e)
    modelList.value = []
  } finally {
    loading.value = false
  }
})

function handleAdd() {
  ElMessage.info('添加模型功能开发中')
}

function handleEdit(row: any) {
  ElMessage.info(`编辑模型: ${row.name}`)
}

function handleDelete(row: any) {
  ElMessage.info(`删除模型: ${row.name}`)
}
</script>

<style scoped>
.model-config-page { padding: 20px; }
.card-header { display: flex; justify-content: space-between; align-items: center; }
</style>
