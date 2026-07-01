<template>
  <div class="permission-page">
    <h2>权限管理</h2>
    
    <el-tabs v-model="activeTab">
      <!-- 权限分配 -->
      <el-tab-pane label="权限分配" name="assign">
        <el-card>
          <el-form :model="assignForm" label-width="120px">
            <el-form-item label="目标角色">
              <el-select v-model="assignForm.toRole" :disabled="!isSuperAdmin" @change="onRoleChange">
                <el-option label="管理员" value="admin" v-if="isSuperAdmin" />
                <el-option label="店长" value="boss" v-if="isSuperAdmin" />
                <el-option label="门店管理员" value="shop_admin" v-if="isSuperAdmin" />
                <el-option label="店员" value="employee" />
                <el-option label="普通员工" value="staff" />
              </el-select>
            </el-form-item>
            
            <el-form-item label="功能权限">
              <el-checkbox-group v-model="assignForm.features">
                <el-checkbox label="material:read">素材查看</el-checkbox>
                <el-checkbox label="material:write">素材上传</el-checkbox>
                <el-checkbox label="material:review">素材审核</el-checkbox>
                <el-checkbox label="ai:generate">AI 生成</el-checkbox>
                <el-checkbox label="ai:custom_watermark" :disabled="!canAssignWatermark">
                  自定义 AI 标识
                  <el-tooltip content="仅当您的账号拥有此权限时，才可分配给下级" placement="top">
                    <el-icon><QuestionFilled /></el-icon>
                  </el-tooltip>
                </el-checkbox>
                <el-checkbox label="kanban:view">看板查看</el-checkbox>
                <el-checkbox label="quota:manage" v-if="isSuperAdmin">配额管理</el-checkbox>
                <el-checkbox label="quota:view" v-if="isSuperAdmin || isAdminRole">配额查看</el-checkbox>
              </el-checkbox-group>
            </el-form-item>
            
            <el-form-item v-if="assignForm.features.includes('ai:custom_watermark')">
              <el-form-item label="自定义标识文字">
                <el-input v-model="assignForm.watermarkText" placeholder="留空则使用默认标识" />
              </el-form-item>
            </el-form-item>
            
            <el-form-item>
              <el-button type="primary" @click="handleAssign">分配权限</el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-tab-pane>
      
      <!-- 权限委托链 -->
      <el-tab-pane label="权限委托链" name="chain">
        <el-card>
          <el-table :data="delegationChain">
            <el-table-column prop="fromRole" label="授权方" width="150">
              <template #default="{ row }">{{ roleLabel[row.fromRole] }}</template>
            </el-table-column>
            <el-table-column prop="toRole" label="被授权方" width="150">
              <template #default="{ row }">{{ roleLabel[row.toRole] }}</template>
            </el-table-column>
            <el-table-column prop="feature" label="功能" width="200">
              <template #default="{ row }">{{ featureLabel[row.feature] || row.feature }}</template>
            </el-table-column>
            <el-table-column prop="delegatedAt" label="授权时间" />
            <el-table-column prop="status" label="状态" width="100">
              <template #default="{ row }">
                <el-tag :type="row.status === 'active' ? 'success' : 'info'">
                  {{ row.status === 'active' ? '生效中' : '已撤销' }}
                </el-tag>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-tab-pane>
      
      <!-- 我的权限 -->
      <el-tab-pane label="我的权限" name="mine">
        <el-card>
          <p><strong>当前角色：</strong>{{ roleLabel[myRole] }}</p>
          <p><strong>功能权限：</strong></p>
          <el-tag v-for="f in myFeatures" :key="f" style="margin: 4px">{{ featureLabel[f] || f }}</el-tag>
          <el-divider />
          <el-alert v-if="!canCustomize" title="您暂无自定义 AI 标识权限，请联系上级开通" type="warning" :closable="false" />
          <el-alert v-else title="您已拥有自定义 AI 标识权限" type="success" :closable="false" />
        </el-card>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus'
import { ref, reactive, computed, onMounted } from 'vue'
import { QuestionFilled } from '@element-plus/icons-vue'
import type { UserRole } from '../../types'
import { hasFeature, canDelegate, canAssignFeature, canCustomizeWatermark } from '../../utils/permission'

const activeTab = ref('assign')
const myRole = ref<UserRole>('super_admin')
const isAdminRole = computed(() => ['admin', 'boss', 'shop_admin'].includes(myRole.value))
const isSuperAdmin = computed(() => myRole.value === 'super_admin')
const canAssignWatermark = computed(() => hasFeature(myRole.value, 'ai:custom_watermark'))
const canCustomize = computed(() => canCustomizeWatermark(myRole.value))

const roleLabel: Record<UserRole, string> = {
  super_admin: '超级管理员', admin: '管理员', boss: '店长',
  shop_admin: '门店管理员', employee: '店员', staff: '普通员工'
}
const featureLabel: Record<string, string> = {
  'material:read': '素材查看', 'material:write': '素材上传', 'material:review': '素材审核',
  'material:delete': '素材删除', 'ai:generate': 'AI 生成', 'ai:custom_watermark': '自定义 AI 标识',
  'user:manage': '用户管理', 'kanban:view': '看板查看', 'quota:manage': '配额管理', 'quota:view': '配额查看'
}

const assignForm = reactive({ toRole: 'employee' as UserRole, features: [] as string[], watermarkText: '' })
const myFeatures = computed(() => {
  const features = []
  for (const [key, label] of Object.entries(featureLabel)) {
    if (hasFeature(myRole.value, key)) features.push(key)
  }
  return features
})
const delegationChain = ref([
  { fromRole: 'super_admin' as UserRole, toRole: 'admin' as UserRole, feature: 'ai:custom_watermark', delegatedAt: '2026-05-01', status: 'active' },
  { fromRole: 'admin' as UserRole, toRole: 'employee' as UserRole, feature: 'ai:custom_watermark', delegatedAt: '2026-05-02', status: 'active' }
])

onMounted(() => {
  let userInfo = {}; try { userInfo = JSON.parse(localStorage.getItem('user-info') || '{}'); } catch { userInfo = {}; }
  myRole.value = userInfo.role || 'super_admin'
})

function onRoleChange() { assignForm.features = [] }

async function handleAssign() {
  if (!assignForm.toRole) { ElMessage.warning('请选择目标角色'); return }
  if (assignForm.features.length === 0) { ElMessage.warning('请至少选择一项功能'); return }
  
  // 检查权限委托链
  for (const feature of assignForm.features) {
    if (!canAssignFeature(myRole.value, feature, assignForm.toRole)) {
      ElMessage.error('您无权将「' + (featureLabel[feature] || feature) + '」分配给该角色')
      return
    }
  }
  
  console.log('分配权限:', assignForm)
  ElMessage.success('权限分配成功')
}
</script>

<style scoped>
.permission-page { padding: 20px; }
</style>
