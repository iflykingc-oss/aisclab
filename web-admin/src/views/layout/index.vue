<template>
  <el-container class="layout">
    <el-aside width="220px">
      <div class="logo">AI 素材管家</div>
      <el-menu :default-active="$route.path" router background-color="#001529" text-color="#fff" active-text-color="#409eff">
        <el-menu-item index="/dashboard"><el-icon><DataAnalysis /></el-icon><span>经营看板</span></el-menu-item>
        <el-sub-menu index="material" v-if="hasMaterialPermission">
          <template #title><el-icon><Folder /></el-icon><span>素材管理</span></template>
          <el-menu-item index="/material/list">素材列表</el-menu-item>
          <el-menu-item index="/material/upload">上传素材</el-menu-item>
          <el-menu-item index="/material/poster">海报生成</el-menu-item>
          <el-menu-item index="/material/smart-table">智能建表</el-menu-item>
          <el-menu-item index="/material/review" v-if="hasReviewPermission">审核管理</el-menu-item>
        </el-sub-menu>
        <el-menu-item index="/system/user" v-if="isSuperAdmin"><el-icon><User /></el-icon><span>用户管理</span></el-menu-item>
      </el-menu>
    </el-aside>
    <el-container>
      <el-header class="header">
        <span>欢迎，{{ userInfo.username }}</span>
        <el-tag size="small">{{ roleLabel }}</el-tag>
        <el-button link @click="handleLogout">退出</el-button>
      </el-header>
      <el-main><router-view /></el-main>
    </el-container>
  </el-container>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { DataAnalysis, Folder, Lock, User } from '@element-plus/icons-vue'
import { hasFeature } from '../../utils/permission'

const route = useRoute()
const userInfo = computed(() => {
  try { return JSON.parse(localStorage.getItem('user-info') || '{}'); } catch { return {}; }
})
const isSuperAdmin = computed(() => userInfo.value.role === 'super_admin')
const hasMaterialPermission = computed(() => hasFeature(userInfo.value.role, 'material:read'))
const hasReviewPermission = computed(() => hasFeature(userInfo.value.role, 'material:review'))
const hasPermissionPermission = computed(() => hasFeature(userInfo.value.role, 'user:manage') || isSuperAdmin.value)

const roleLabel = computed(() => {
  const map: Record<string, string> = { super_admin: '超级管理员', admin: '管理员', boss: '店长', shop_admin: '门店管理员', employee: '店员', staff: '员工' }
  return map[userInfo.value.role] || '用户'
})

function handleLogout() { localStorage.removeItem('user-info'); window.location.href = '/login' }
</script>

<style scoped>
.layout { min-height: 100vh; }
.el-aside { background: #001529; }
.logo { height: 60px; display: flex; align-items: center; justify-content: center; color: #fff; font-size: 20px; font-weight: bold; background: #002140; }
.header { display: flex; align-items: center; gap: 12px; justify-content: flex-end; background: #fff; border-bottom: 1px solid #f0f0f0; }
</style>
