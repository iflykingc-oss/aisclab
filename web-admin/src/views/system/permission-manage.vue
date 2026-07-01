<template>
  <div class="main-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>权限管理</span>
          <div>
            <el-tag>{{ currentRoleLabel }}</el-tag>
            <span class="role-tip">权限委托必须从上到下，不可跨级或反向</span>
          </div>
        </div>
      </template>

      <!-- 员工角色只能查看自身权限 -->
      <div v-if="isEmployeeOnly" class="employee-view">
        <el-alert title="您当前为店员角色，仅可查看权限状态" type="info" :closable="false" />
        <el-descriptions :column="1" border class="perm-desc">
          <el-descriptions-item label="角色">{{ currentRoleLabel }}</el-descriptions-item>
          <el-descriptions-item label="功能权限">
            <el-tag v-for="f in currentFeatures" :key="f" style="margin: 2px">{{ getFeatureName(f) }}</el-tag>
          </el-descriptions-item>
        </el-descriptions>
      </div>

      <!-- 管理员及以上可授权 -->
      <div v-else>
        <!-- 选择目标用户 -->
        <el-form :inline="true" class="select-form">
          <el-form-item label="选择用户">
            <el-select v-model="selectedUserId" placeholder="请选择要授权的用户" style="width: 250px" @change="handleUserChange">
              <el-option v-for="u in targetUsers" :key="u.userId" :label="u.name" :value="u.userId" />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="loadUserPermissions">加载权限</el-button>
          </el-form-item>
        </el-form>

        <!-- 当前用户权限状态 -->
        <div v-if="selectedUserPerm" class="perm-section">
          <h3>{{ selectedUserPerm.userName }} 的权限状态</h3>
          <div class="perm-tags">
            <el-tag v-for="f in selectedUserPerm.features" :key="f" closable @close="handleRevokeFeature(f)">
              {{ getFeatureName(f) }}
            </el-tag>
            <el-tag v-if="selectedUserPerm.features.length === 0" type="info">暂无特殊授权</el-tag>
          </div>
        </div>

        <!-- 授权表单 -->
        <el-card class="grant-card" shadow="never">
          <template #header>
            <span>功能权限分配</span>
          </template>

          <el-checkbox-group v-model="selectedFeatures">
            <el-row :gutter="12">
              <el-col :span="8" v-for="feature in availableFeatures" :key="feature.key">
                <el-checkbox :value="feature.key" :disabled="!canGrant(feature.key)" style="margin: 8px 0;">
                  {{ feature.name }}
                  <el-tooltip :content="feature.description" placement="top">
                    <el-icon><QuestionFilled /></el-icon>
                  </el-tooltip>
                </el-checkbox>
              </el-col>
            </el-row>
          </el-checkbox-group>

          <div class="grant-actions">
            <el-button type="primary" @click="handleGrant" :disabled="selectedFeatures.length === 0">
              确认授权
            </el-button>
            <el-button @click="selectedFeatures = []">重置</el-button>
          </div>
        </el-card>

        <!-- 权限委托规则说明 -->
        <el-card class="rule-card" shadow="never">
          <template #header><span>权限委托规则</span></template>
          <ul class="rule-list">
            <li>超级管理员可以给管理员开通所有功能权限（包括"自定义AI标识"）</li>
            <li>管理员可以给店员开通基础功能权限</li>
            <li>店员只能查看自己的权限状态，不能授权他人</li>
            <li>权限委托必须从上到下，不能跨级或反向授权</li>
            <li>自定义AI标识权限需要上级专门授权</li>
          </ul>
        </el-card>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus'
import { ref, computed, onMounted } from 'vue'
import { QuestionFilled } from '@element-plus/icons-vue'
import { getCurrentUserPermission, assignPermission, revokePermission } from '@/api/permission'
import { hasFeatureAccess, canDelegate, getUserFeatures } from '@/utils/permission'
import type { UserRole } from '@/types/permissions'

type FeatureKey = string

interface FeatureMeta { key: FeatureKey; name: string; description: string }

const allFeatures: FeatureMeta[] = [
  { key: 'material:read', name: '素材查看', description: '查看素材列表和详情' },
  { key: 'material:write', name: '素材编辑', description: '创建和编辑素材' },
  { key: 'material:review', name: '素材审核', description: '审核素材内容' },
  { key: 'material:delete', name: '素材删除', description: '删除素材' },
  { key: 'ai:generate', name: 'AI生成', description: '使用AI生成内容' },
  { key: 'ai:custom_watermark', name: '自定义水印', description: '自定义AI标识和水印' },
  { key: 'user:manage', name: '用户管理', description: '管理用户账号' },
  { key: 'kanban:view', name: '看板查看', description: '查看经营看板' },
  { key: 'quota:manage', name: '配额管理', description: '管理AI调用配额' },
  { key: 'quota:view', name: '配额查看', description: '查看配额使用情况' }
]

// P2-8: Get real user role from localStorage instead of hardcoding
const getUserRole = (): UserRole => {
  try {
    const info = localStorage.getItem('user-info')
    if (info) {
      let parsed = {}; try { parsed = JSON.parse(info); } catch { parsed = {}; }
      return (parsed.role || 'admin') as UserRole
    }
  } catch { /* ignore parse errors */ }
  return 'admin'
}
const currentRole = ref<UserRole>(getUserRole())
const currentRoleLabel = computed(() => {
  // P3-4: Unified role labels
  const map: Record<UserRole, string> = { super_admin: '超级管理员', admin: '管理员', boss: '店长', shop_admin: '门店管理员', employee: '店员', staff: '普通员工' }
  return map[currentRole.value]
})
const isEmployeeOnly = computed(() => currentRole.value === 'employee' || currentRole.value === 'staff')
const currentFeatures = computed(() => getUserFeatures(currentRole.value))

// Mock target users
const targetUsers = ref([
  { userId: 'u1', name: '张三', role: 'admin' as UserRole },
  { userId: 'u2', name: '李四', role: 'boss' as UserRole },
  { userId: 'u3', name: '王五', role: 'employee' as UserRole },
  { userId: 'u4', name: '赵六', role: 'staff' as UserRole }
])

const selectedUserId = ref('')
const selectedUserPerm = ref<{ userId: string; userName: string; features: FeatureKey[] } | null>(null)
const selectedFeatures = ref<FeatureKey[]>([])

const availableFeatures = computed(() => {
  const selected = targetUsers.value.find(u => u.userId === selectedUserId.value)
  if (!selected) return allFeatures
  return allFeatures.filter(f => {
    const canDel = canDelegate(currentRole.value, selected.role)
    return canDel || hasFeatureAccess(currentRole.value, f.key)
  })
})

const canGrant = (feature: FeatureKey) => {
  const selected = targetUsers.value.find(u => u.userId === selectedUserId.value)
  if (!selected) return false
  return canDelegate(currentRole.value, selected.role)
}

const getFeatureName = (key: FeatureKey) => allFeatures.find(f => f.key === key)?.name || key

const handleUserChange = () => { selectedUserPerm.value = null; selectedFeatures.value = [] }

const loadUserPermissions = async () => {
  if (!selectedUserId.value) return
  try {
    const res = await getCurrentUserPermission()
    const perm = res.data
    const user = targetUsers.value.find(u => u.userId === selectedUserId.value)
    selectedUserPerm.value = {
      userId: perm?.userId || selectedUserId.value,
      userName: user?.name || '未知用户',
      features: (perm?.features || []).map(f => f.feature)
    }
  } catch {
    ElMessage.warning('模拟数据：加载用户权限')
    selectedUserPerm.value = {
      userId: selectedUserId.value,
      userName: targetUsers.value.find(u => u.userId === selectedUserId.value)?.name || '',
      features: []
    }
  }
}

const handleRevokeFeature = async (feature: FeatureKey) => {
  if (!selectedUserPerm.value) return
  try {
    await revokePermission(selectedUserPerm.value.userId, feature)
    selectedUserPerm.value.features = selectedUserPerm.value.features.filter(f => f !== feature)
    ElMessage.success('已撤销权限')
  } catch (e: any) { ElMessage.error(e.message) }
}

const handleGrant = async () => {
  if (!selectedUserId.value || selectedFeatures.value.length === 0) return
  try {
    const targetUser = targetUsers.value.find(u => u.userId === selectedUserId.value)
    const targetRole: UserRole = targetUser?.role || 'employee'
    await assignPermission(targetRole, selectedFeatures.value)
    ElMessage.success('授权成功')
    if (selectedUserPerm.value) {
      selectedFeatures.value.forEach(f => {
        if (!selectedUserPerm.value!.features.includes(f)) {
          selectedUserPerm.value!.features.push(f)
        }
      })
    }
    selectedFeatures.value = []
  } catch (e: any) { ElMessage.error(e.message) }
}

onMounted(() => {
  // In real app, fetch current user info here
})
</script>

<style scoped>
.main-container { padding: 16px; }
.card-header { display: flex; justify-content: space-between; align-items: center; }
.role-tip { margin-left: 12px; font-size: 12px; color: #e6a23c; }
.employee-view { padding: 20px; }
.perm-desc { margin-top: 16px; }
.select-form { margin-bottom: 16px; }
.perm-section { margin-bottom: 20px; }
.perm-section h3 { margin: 0 0 12px; font-size: 16px; }
.perm-tags { display: flex; flex-wrap: wrap; gap: 4px; }
.grant-card { margin-bottom: 20px; }
.grant-actions { margin-top: 16px; }
.rule-card { background: #fafafa; }
.rule-list { margin: 0; padding-left: 20px; }
.rule-list li { margin: 6px 0; font-size: 13px; color: #606266; }
</style>
