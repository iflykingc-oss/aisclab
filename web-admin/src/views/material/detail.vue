<template>
  <div class="detail-page">
    <el-page-header @back="$router.back()" title="返回" content="素材详情" />
    <el-card v-if="material" style="margin-top: 20px">
      <el-descriptions title="基本信息" :column="2" border>
        <el-descriptions-item label="名称">{{ material.name }}</el-descriptions-item>
        <el-descriptions-item label="类型">{{ material.type }}</el-descriptions-item>
        <el-descriptions-item label="分类">{{ material.category }}</el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="statusMap[material.status]?.type">{{ statusMap[material.status]?.label }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="创建人">{{ material.createdBy }}</el-descriptions-item>
        <el-descriptions-item label="创建时间">{{ material.createdAt }}</el-descriptions-item>
        <el-descriptions-item label="AI 生成">
          <el-tag v-if="material.aiGenerated" type="success">是 ({{ material.watermarkText }})</el-tag>
          <span v-else>否</span>
        </el-descriptions-item>
        <el-descriptions-item label="描述" :span="2">{{ material.description || '-' }}</el-descriptions-item>
        <el-descriptions-item label="标签" :span="2">
          <el-tag v-for="t in material.tags" :key="t" class="tag">{{ t }}</el-tag>
        </el-descriptions-item>
      </el-descriptions>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import type { Material } from '../../types'

const route = useRoute()
const material = ref<Material | null>(null)
const statusMap: Record<string, { label: string, type: string }> = {
  pending: { label: '待审核', type: 'warning' }, approved: { label: '已通过', type: 'success' }, rejected: { label: '已拒绝', type: 'danger' }
}

onMounted(() => {
  // 模拟详情加载
  material.value = {
    id: String(route.query.id || '1'), name: '春季促销海报', type: 'image', category: 'poster', status: 'approved',
    createdBy: 'admin', createdAt: '2026-05-01', aiGenerated: true, watermarkText: 'AI生成', tags: ['促销', '春季'], description: '这是春季促销海报'
  }
})
</script>

<style scoped>.tag { margin-right: 8px; }</style>
