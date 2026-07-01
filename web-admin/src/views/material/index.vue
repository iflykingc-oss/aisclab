<template>
  <div class="page-container">
    <el-empty description="此页面已迁移至素材列表" />
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
onMounted(() => {
  router.replace('/material/list')
})
</script>

<style scoped>
.page-container { padding: 16px; }
</style>
