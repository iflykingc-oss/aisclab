<template>
  <div class="welcome-container">
    <el-row :gutter="20">
      <el-col :span="8">
        <el-card class="stat-card">
          <template #header>素材总数</template>
          <div class="stat-value">{{ stats.totalMaterials }}</div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card class="stat-card">
          <template #header>待审核</template>
          <div class="stat-value warning">{{ stats.pendingReviews }}</div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card class="stat-card">
          <template #header>AI生成</template>
          <div class="stat-value success">{{ stats.aiGenerated }}</div>
        </el-card>
      </el-col>
    </el-row>

    <el-card style="margin-top: 20px;">
      <template #header>快速导航</template>
      <el-space wrap :size="16">
        <el-button type="primary" @click="$router.push('/material/upload')">上传素材</el-button>
        <el-button @click="$router.push('/material/list')">素材列表</el-button>
        <el-button @click="$router.push('/material/review')">审核管理</el-button>
        <el-button @click="$router.push('/material/poster')">海报生成</el-button>
        <el-button @click="$router.push('/material/category-manage')">分类标签</el-button>
        <el-button @click="$router.push('/system/quota-allocation')">配额分配</el-button>
      </el-space>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const stats = ref({
  totalMaterials: 12543,
  pendingReviews: 23,
  aiGenerated: 8921
})
</script>

<style scoped>
.welcome-container { padding: 16px; }
.stat-card .stat-value { font-size: 32px; font-weight: bold; text-align: center; }
.stat-card .warning { color: #e6a23c; }
.stat-card .success { color: #67c23a; }
</style>
