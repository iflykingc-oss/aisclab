<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="page-header">
          <h2>角色管理</h2>
          <el-button type="primary" @click="showCreateRole">新建角色</el-button>
        </div>
      </template>

      <!-- 角色列表 -->
      <el-table :data="roles" v-loading="loading" stripe>
        <el-table-column prop="name" label="角色名称" min-width="150">
          <template #default="{ row }">
            <el-tag :type="roleTagMap[row.code]?.type || ''" effect="dark">{{ row.name }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="code" label="角色编码" width="160" />
        <el-table-column prop="permCount" label="权限数" width="100" sortable>
          <template #default="{ row }">
            <span class="perm-count">{{ row.permCount }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="userCount" label="用户数" width="100" />
        <el-table-column prop="description" label="描述" min-width="200" show-overflow-tooltip />
        <el-table-column prop="status" label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="row.status === 'enabled' ? 'success' : 'info'" size="small">
              {{ row.status === 'enabled' ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="创建时间" width="160" />
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="editRole(row)">编辑</el-button>
            <el-button link type="warning" @click="showPermDialog(row)">权限分配</el-button>
            <el-button link :type="row.status === 'enabled' ? 'danger' : 'success'" @click="toggleStatus(row)">
              {{ row.status === 'enabled' ? '禁用' : '启用' }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 新建/编辑角色弹窗 -->
    <el-dialog v-model="roleDialogVisible" :title="roleDialogTitle" width="520px">
      <el-form :model="roleForm" label-width="90px">
        <el-form-item label="角色名称">
          <el-input v-model="roleForm.name" placeholder="请输入角色名称" />
        </el-form-item>
        <el-form-item label="角色编码">
          <el-input v-model="roleForm.code" placeholder="例如：admin, editor" :disabled="!!roleForm.id" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="roleForm.description" type="textarea" :rows="3" placeholder="请输入角色描述" />
        </el-form-item>
        <el-form-item label="状态">
          <el-switch v-model="roleForm.enabled" active-text="启用" inactive-text="禁用" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="roleDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitRole">保存</el-button>
      </template>
    </el-dialog>

    <!-- 权限分配弹窗（树形选择器模拟） -->
    <el-dialog v-model="permDialogVisible" :title="`权限分配 - ${currentRoleName}`" width="600px">
      <el-alert
        :title="`当前角色拥有 ${currentPermCount} 项权限`"
        type="info"
        :closable="false"
        show-icon
        style="margin-bottom: 16px"
      />
      <div class="perm-tree-wrapper">
        <el-tree
          ref="permTreeRef"
          :data="permissionTree"
          show-checkbox
          node-key="id"
          :default-checked-keys="checkedPermIds"
          :props="{ label: 'label', children: 'children' }"
          :default-expand-all="true"
          @check="handlePermCheck"
        />
      </div>
      <div class="perm-summary">
        已选 <strong>{{ selectedPermIds.length }}</strong> 项权限
      </div>
      <template #footer>
        <el-button @click="permDialogVisible = false">取消</el-button>
        <el-button @click="selectAllPerms">全选</el-button>
        <el-button type="primary" @click="submitPermissions">确认分配</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { ElTree } from 'element-plus'

// ================== 角色列表 ==================
const loading = ref(false)
const roles = ref<any[]>([])

const roleTagMap: Record<string, { type: string }> = {
  super_admin: { type: 'danger' },
  admin: { type: 'warning' },
  editor: { type: '' },
  viewer: { type: 'info' }
}

const mockRoles = [
  { id: 1, name: '超级管理员', code: 'super_admin', permCount: 48, userCount: 2, description: '拥有系统全部权限，可管理所有模块和用户', status: 'enabled', createdAt: '2026-01-01 00:00' },
  { id: 2, name: '系统管理员', code: 'admin', permCount: 36, userCount: 5, description: '管理用户、角色、权限及系统配置', status: 'enabled', createdAt: '2026-01-15 10:00' },
  { id: 3, name: '运营专员', code: 'operator', permCount: 24, userCount: 12, description: '负责套餐计划、运营活动、内容管理等运营相关功能', status: 'enabled', createdAt: '2026-02-10 09:00' },
  { id: 4, name: '编辑', code: 'editor', permCount: 16, userCount: 8, description: '内容创建、编辑、发布，行业提示词管理', status: 'enabled', createdAt: '2026-03-05 14:00' },
  { id: 5, name: '只读用户', code: 'viewer', permCount: 6, userCount: 20, description: '仅可查看数据报表和学习记录，无编辑权限', status: 'enabled', createdAt: '2026-03-20 11:00' },
  { id: 6, name: '审计员', code: 'auditor', permCount: 10, userCount: 3, description: '查看审计日志、合规检查、行为分析等审计功能', status: 'disabled', createdAt: '2026-04-01 08:00' }
]

// ================== 权限树 ==================
const permissionTree = ref([
  {
    id: 'user', label: '用户管理',
    children: [
      { id: 'user:view', label: '查看用户' },
      { id: 'user:create', label: '创建用户' },
      { id: 'user:edit', label: '编辑用户' },
      { id: 'user:delete', label: '删除用户' }
    ]
  },
  {
    id: 'role', label: '角色权限',
    children: [
      { id: 'role:view', label: '查看角色' },
      { id: 'role:edit', label: '编辑角色' },
      { id: 'role:assign', label: '权限分配' }
    ]
  },
  {
    id: 'plan', label: '运营与计划',
    children: [
      { id: 'plan:view', label: '查看计划' },
      { id: 'plan:create', label: '新建计划' },
      { id: 'plan:edit', label: '编辑计划' },
      { id: 'plan:delete', label: '删除计划' },
      { id: 'package:view', label: '查看套餐' },
      { id: 'package:edit', label: '编辑套餐' }
    ]
  },
  {
    id: 'content', label: '内容管理',
    children: [
      { id: 'content:view', label: '查看内容' },
      { id: 'content:create', label: '创建内容' },
      { id: 'content:edit', label: '编辑内容' },
      { id: 'content:publish', label: '发布内容' },
      { id: 'prompt:manage', label: '提示词管理' }
    ]
  },
  {
    id: 'report', label: '数据报表',
    children: [
      { id: 'report:view', label: '查看报表' },
      { id: 'report:export', label: '导出报表' },
      { id: 'report:analysis', label: '数据分析' }
    ]
  },
  {
    id: 'system', label: '系统设置',
    children: [
      { id: 'system:config', label: '系统配置' },
      { id: 'system:audit', label: '审计日志' },
      { id: 'system:theme', label: '主题设置' },
      { id: 'system:backup', label: '数据备份' }
    ]
  }
])

function getAllPermIds(tree: any[]): string[] {
  const ids: string[] = []
  function walk(nodes: any[]) {
    for (const n of nodes) {
      ids.push(n.id)
      if (n.children) walk(n.children)
    }
  }
  walk(tree)
  return ids
}

// ================== 角色编辑 ==================
const roleDialogVisible = ref(false)
const roleDialogTitle = ref('新建角色')
const roleForm = reactive({ id: 0, name: '', code: '', description: '', enabled: true })

// ================== 权限分配 ==================
const permDialogVisible = ref(false)
const currentRoleName = ref('')
const currentPermCount = ref(0)
const currentRoleId = ref(0)
const checkedPermIds = ref<string[]>([])
const selectedPermIds = ref<string[]>([])
const permTreeRef = ref<InstanceType<typeof ElTree>>()

// 每个角色模拟的已选权限
const rolePermMap: Record<number, string[]> = {
  1: getAllPermIds(permissionTree.value),
  2: ['user', 'user:view', 'user:create', 'user:edit', 'role', 'role:view', 'role:edit', 'role:assign', 'plan', 'plan:view', 'plan:create', 'plan:edit', 'content', 'content:view', 'content:edit', 'report', 'report:view', 'system', 'system:config'],
  3: ['plan', 'plan:view', 'plan:create', 'plan:edit', 'content', 'content:view', 'content:create', 'content:edit', 'content:publish', 'prompt:manage', 'report', 'report:view'],
  4: ['content', 'content:view', 'content:create', 'content:edit', 'content:publish', 'prompt:manage'],
  5: ['report', 'report:view'],
  6: ['system', 'system:audit', 'report', 'report:view', 'report:export']
}

onMounted(() => {
  roles.value = [...mockRoles]
  ElMessage.info('角色数据已加载')
})

function showCreateRole() {
  roleDialogTitle.value = '新建角色'
  Object.assign(roleForm, { id: 0, name: '', code: '', description: '', enabled: true })
  roleDialogVisible.value = true
}

function editRole(row: any) {
  roleDialogTitle.value = '编辑角色'
  Object.assign(roleForm, { id: row.id, name: row.name, code: row.code, description: row.description, enabled: row.status === 'enabled' })
  roleDialogVisible.value = true
}

function submitRole() {
  if (!roleForm.name) { ElMessage.warning('请填写角色名称'); return }
  if (!roleForm.code) { ElMessage.warning('请填写角色编码'); return }
  if (roleForm.id) {
    const idx = roles.value.findIndex(r => r.id === roleForm.id)
    if (idx !== -1) {
      roles.value[idx].name = roleForm.name
      roles.value[idx].description = roleForm.description
      roles.value[idx].status = roleForm.enabled ? 'enabled' : 'disabled'
    }
    ElMessage.success('角色已更新')
  } else {
    roles.value.push({
      id: Date.now(), name: roleForm.name, code: roleForm.code,
      permCount: 0, userCount: 0, description: roleForm.description,
      status: roleForm.enabled ? 'enabled' : 'disabled',
      createdAt: new Date().toLocaleString('zh-CN')
    })
    rolePermMap[Date.now()] = []
    ElMessage.success('角色已创建')
  }
  roleDialogVisible.value = false
}

function toggleStatus(row: any) {
  const action = row.status === 'enabled' ? '禁用' : '启用'
  ElMessageBox.confirm(`确定要${action}角色「${row.name}」吗？`, '确认').then(() => {
    row.status = row.status === 'enabled' ? 'disabled' : 'enabled'
    ElMessage.success(`${action}成功`)
  }).catch(() => {})
}

// ================== 权限分配 ==================
function showPermDialog(row: any) {
  currentRoleId.value = row.id
  currentRoleName.value = row.name
  currentPermCount.value = row.permCount
  const perms = rolePermMap[row.id] || []
  checkedPermIds.value = [...perms]
  selectedPermIds.value = [...perms]
  permDialogVisible.value = true
}

function handlePermCheck(_data: any, info: any) {
  selectedPermIds.value = info.checkedKeys as string[]
}

function selectAllPerms() {
  const all = getAllPermIds(permissionTree.value)
  selectedPermIds.value = all
  permTreeRef.value?.setCheckedKeys(all)
}

function submitPermissions() {
  const count = selectedPermIds.value.length
  const idx = roles.value.findIndex(r => r.id === currentRoleId.value)
  if (idx !== -1) {
    roles.value[idx].permCount = count
    rolePermMap[currentRoleId.value] = [...selectedPermIds.value]
  }
  permDialogVisible.value = false
  ElMessage.success(`权限分配成功，共 ${count} 项权限`)
}
</script>

<style scoped>
.page-container { padding: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; }
.page-header h2 { margin: 0; font-size: 18px; color: #303133; }
.perm-count { font-weight: bold; color: #409eff; font-size: 15px; }
.perm-tree-wrapper {
  max-height: 400px;
  overflow-y: auto;
  border: 1px solid #ebeef5;
  border-radius: 4px;
  padding: 12px;
  background: #fafafa;
}
.perm-summary {
  margin-top: 12px;
  padding: 8px 12px;
  background: #ecf5ff;
  border-radius: 4px;
  font-size: 14px;
  color: #409eff;
  text-align: right;
}
</style>
