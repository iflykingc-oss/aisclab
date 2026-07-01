<template>
  <el-container class="layout-container">
    <el-aside width="220px" class="layout-aside">
      <div class="logo">
        <h2>AI 物料管理</h2>
      </div>
      <el-menu
        :default-active="activeMenu"
        router
        background-color="#304156"
        text-color="#bfcbd9"
        active-text-color="#409eff"
      >
        <!-- 公共页面：所有角色可见 -->
        <el-menu-item index="/dashboard/index">
          <el-icon><Monitor /></el-icon>
          <span>经营看板</span>
        </el-menu-item>
        <el-menu-item index="/welcome/index">
          <el-icon><HomeFilled /></el-icon>
          <span>欢迎页</span>
        </el-menu-item>

        <!-- 素材管理：admin/boss/shop_admin/employee 可见 -->
        <el-sub-menu v-if="hasRole(['admin', 'super_admin', 'boss', 'shop_admin', 'employee'])" index="material-group">
          <template #title>
            <el-icon><Folder /></el-icon>
            <span>素材管理</span>
          </template>
          <el-menu-item index="/material/index">素材列表</el-menu-item>
          <el-menu-item index="/material/upload">素材上传</el-menu-item>
          <el-menu-item index="/material/poster">海报生成</el-menu-item>
          <el-menu-item index="/material/templates">模板市场</el-menu-item>
          <el-menu-item index="/material/market">素材市场</el-menu-item>
          <el-menu-item index="/material/share-market">共享市场</el-menu-item>
          <!-- 以下仅 admin/boss/shop_admin 可见 -->
          <el-menu-item v-if="hasRole(['admin', 'super_admin', 'boss', 'shop_admin'])" index="/material/review-workflow">审核工作流</el-menu-item>
          <el-menu-item v-if="hasRole(['admin', 'super_admin', 'boss', 'shop_admin'])" index="/material/ai-copywriting">AI文案</el-menu-item>
          <el-menu-item v-if="hasRole(['admin', 'super_admin', 'boss', 'shop_admin'])" index="/material/photo-recognition">拍照识图</el-menu-item>
          <el-menu-item v-if="hasRole(['admin', 'super_admin', 'boss', 'shop_admin'])" index="/material/batch-campaign">批量营销</el-menu-item>
          <el-menu-item v-if="hasRole(['admin', 'super_admin', 'boss', 'shop_admin'])" index="/material/cross-store-share">跨店共享</el-menu-item>
          <el-menu-item v-if="hasRole(['admin', 'super_admin', 'boss', 'shop_admin'])" index="/material/tag-manage">标签管理</el-menu-item>
          <el-menu-item v-if="hasRole(['admin', 'super_admin', 'boss', 'shop_admin'])" index="/material/category">分类管理</el-menu-item>
        </el-sub-menu>

        <!-- 系统管理：按角色细分 -->
        <el-sub-menu v-if="hasRole(['admin', 'super_admin', 'boss', 'shop_admin', 'employee'])" index="system-group">
          <template #title>
            <el-icon><Setting /></el-icon>
            <span>系统管理</span>
          </template>
          <!-- 公共：employee 及以上 -->
          <el-menu-item index="/system/training">员工培训</el-menu-item>
          <el-menu-item index="/system/knowledge-base">知识库</el-menu-item>
          <el-menu-item index="/system/course-learn">课程学习</el-menu-item>
          <el-menu-item index="/system/knowledge-graph">知识图谱</el-menu-item>
          <el-menu-item index="/system/smart-learning-path">智能学习路径</el-menu-item>
          <el-menu-item index="/system/ai-practice">AI陪练</el-menu-item>
          <el-menu-item index="/system/report-center">报表中心</el-menu-item>
          <el-menu-item index="/system/my-training">我的学习</el-menu-item>
          <el-menu-item index="/system/my-records">学习记录</el-menu-item>
          <el-menu-item index="/system/course-design">微课程设计</el-menu-item>
          <el-menu-item index="/system/certification">认证中心</el-menu-item>
          <el-menu-item index="/system/theme-settings">主题设置</el-menu-item>
          <!-- 仅 admin/boss/shop_admin -->
          <el-menu-item v-if="hasRole(['admin', 'super_admin', 'boss', 'shop_admin'])" index="/system/data-analysis">数据分析</el-menu-item>
          <el-menu-item v-if="hasRole(['admin', 'super_admin', 'boss', 'shop_admin'])" index="/system/ab-testing">A/B测试</el-menu-item>
          <el-menu-item v-if="hasRole(['admin', 'super_admin', 'boss', 'shop_admin'])" index="/system/behavior-analytics">行为分析</el-menu-item>
          <el-menu-item v-if="hasRole(['admin', 'super_admin', 'boss', 'shop_admin'])" index="/system/attribution-analysis">效果归因</el-menu-item>
          <el-menu-item v-if="hasRole(['admin', 'super_admin', 'boss', 'shop_admin'])" index="/system/compliance-check">AI合规检测</el-menu-item>
          <!-- 仅 admin -->
          <el-menu-item v-if="hasRole(['admin', 'super_admin'])" index="/system/user">用户管理</el-menu-item>
          <el-menu-item v-if="hasRole(['admin', 'super_admin'])" index="/system/permission">权限管理</el-menu-item>
          <el-menu-item v-if="hasRole(['admin', 'super_admin'])" index="/system/quota-allocation">配额分配</el-menu-item>
          <el-menu-item v-if="hasRole(['admin', 'super_admin'])" index="/system/audit-logs">审计日志</el-menu-item>
          <el-menu-item v-if="hasRole(['admin', 'super_admin'])" index="/system/announcements">公告管理</el-menu-item>
          <el-menu-item v-if="hasRole(['admin', 'super_admin'])" index="/system/package-plan">套餐计划</el-menu-item>
          <el-menu-item v-if="hasRole(['admin', 'super_admin'])" index="/system/plan-manage">计划管理</el-menu-item>
          <el-menu-item v-if="hasRole(['admin', 'super_admin'])" index="/system/industry-prompts">行业提示词</el-menu-item>
          <el-menu-item v-if="hasRole(['admin', 'super_admin'])" index="/system/audit-manage">审核管理</el-menu-item>
        </el-sub-menu>

        <!-- AI功能：仅 admin/boss/shop_admin -->
        <el-sub-menu v-if="hasRole(['admin', 'super_admin', 'boss', 'shop_admin'])" index="ai-group">
          <template #title>
            <el-icon><ChatDotRound /></el-icon>
            <span>AI功能</span>
          </template>
          <el-menu-item index="/chatai/index">AI助手</el-menu-item>
          <el-menu-item index="/ai-manage/model">模型配置</el-menu-item>
        </el-sub-menu>

        <!-- 用户管理：仅 admin/boss/shop_admin -->
        <el-menu-item v-if="hasRole(['admin', 'super_admin', 'boss', 'shop_admin'])" index="/user-manage/index">
          <el-icon><Avatar /></el-icon>
          <span>用户管理</span>
        </el-menu-item>
      </el-menu>
    </el-aside>
    <el-container>
      <el-header class="layout-header">
        <div class="header-left">
          <span class="page-title">{{ route.meta.title || 'AI素材管家' }}</span>
        </div>
        <div class="header-right">
          <span class="username">{{ currentUser?.name || '用户' }}</span>
          <el-tag size="small" type="info">{{ formatRole }}</el-tag>
          <el-button link @click="handleLogout">退出</el-button>
        </div>
      </el-header>
      <el-main>
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { Monitor, HomeFilled, Folder, Setting, ChatDotRound, Avatar } from '@element-plus/icons-vue'
import { formatRoleName } from '@/types/permissions'

const route = useRoute()
const activeMenu = computed(() => route.path)

// 从 localStorage 获取当前用户角色
const getUserRoles = (): string[] => {
  const userInfoStr = localStorage.getItem('user-info')
  if (!userInfoStr) return []
  try {
    const userInfo = JSON.parse(userInfoStr)
    return userInfo.roles || (userInfo.role ? [userInfo.role] : [])
  } catch {
    return []
  }
}

const userRoles = ref<string[]>(getUserRoles())

const currentUser = computed(() => {
  const userInfoStr = localStorage.getItem('user-info')
  if (!userInfoStr) return { name: '用户', role: 'unknown', features: [] }
  try {
    return JSON.parse(userInfoStr)
  } catch {
    return { name: '用户', role: 'unknown', features: [] }
  }
})

const formatRole = computed(() => formatRoleName(currentUser.value.role || 'unknown'))

// 检查是否拥有指定角色之一
const hasRole = (roles: string[]): boolean => {
  const currentRoles = userRoles.value
  // admin 和 super_admin 拥有所有权限
  if (currentRoles.includes('admin') || currentRoles.includes('super_admin')) return true
  return roles.some(r => currentRoles.includes(r))
}

const handleLogout = async () => {
  try {
    const { logout } = await import('@/api/cloud')
    await logout()
  } catch (e) {
    // Logout error silently handled
  }
  localStorage.removeItem('user-info')
  window.location.href = '/login'
}
</script>

<style scoped>
.layout-container {
  height: 100vh;
}
.layout-aside {
  background-color: #304156;
  color: #fff;
  overflow-x: hidden;
  overflow-y: auto;
}
.logo {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #263445;
}
.logo h2 {
  color: #fff;
  font-size: 18px;
  margin: 0;
}
.el-menu {
  border-right: none;
}
.layout-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background-color: #fff;
  box-shadow: 0 1px 4px rgba(0, 21, 41, 0.08);
  padding: 0 20px;
}
.header-left .page-title {
  font-size: 16px;
  font-weight: 500;
  color: #303133;
}
.header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}
.username {
  font-size: 14px;
  color: #606266;
}
.el-main {
  background-color: #f5f7fa;
  padding: 20px;
}
</style>
