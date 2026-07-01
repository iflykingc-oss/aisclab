<template>
  <div class="user-manage">
    <div class="page-header">
      <h2>用户管理</h2>
      <el-button type="primary" @click="showAddDialog">添加用户</el-button>
    </div>

    <el-card>
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="关键词"><el-input v-model="searchForm.keyword" placeholder="搜索用户名" clearable /></el-form-item>
        <el-form-item label="角色">
          <el-select v-model="searchForm.role" placeholder="选择角色" clearable>
            <el-option label="超级管理员" value="super_admin" />
            <el-option label="管理员" value="admin" />
            <el-option label="店长" value="boss" />
            <el-option label="门店管理员" value="shop_admin" />
            <el-option label="店员" value="employee" />
            <el-option label="员工" value="staff" />
          </el-select>
        </el-form-item>
        <el-form-item><el-button type="primary" @click="loadUsers">搜索</el-button></el-form-item>
      </el-form>

      <el-table :data="users" v-loading="loading" stripe>
        <el-table-column prop="username" label="用户名" width="150" />
        <el-table-column prop="role" label="角色" width="120">
          <template #default="{ row }"><el-tag>{{ roleLabel[row.role] || row.role }}</el-tag></template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 'active' ? 'success' : 'info'">{{ row.status === 'active' ? '正常' : '禁用' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="创建时间" width="180" />
        <el-table-column label="操作" width="250">
          <template #default="{ row }">
            <el-button link type="primary" @click="showEditDialog(row)">编辑</el-button>
            <el-button link type="warning" @click="showRoleDialog(row)">改角色</el-button>
            <el-button link :type="row.status === 'active' ? 'danger' : 'success'" @click="toggleStatus(row)">
              {{ row.status === 'active' ? '禁用' : '启用' }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 添加/编辑用户 -->
    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="500px">
      <el-form :model="form" label-width="80px">
        <el-form-item label="用户名"><el-input v-model="form.username" /></el-form-item>
        <el-form-item v-if="!form.id" label="密码"><el-input v-model="form.password" type="password" show-password /></el-form-item>
        <el-form-item label="角色">
          <el-select v-model="form.role" style="width: 100%">
            <el-option label="超级管理员" value="super_admin" />
            <el-option label="管理员" value="admin" />
            <el-option label="店长" value="boss" />
            <el-option label="门店管理员" value="shop_admin" />
            <el-option label="店员" value="employee" />
            <el-option label="员工" value="staff" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveUser">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'

const loading = ref(false)
const users = ref<any[]>([])
const dialogVisible = ref(false)
const dialogTitle = ref('')
const searchForm = reactive({ keyword: '', role: '' })
const form = reactive({ id: '', username: '', password: '', role: 'employee' })

const roleLabel: Record<string, string> = {
  super_admin: '超管', admin: '管理员', boss: '店长', shop_admin: '门店管理员', employee: '店员', staff: '员工'
}

onMounted(() => { loadUsers() })

async function loadUsers() {
  loading.value = true
  try {
    users.value = [
      { id: 1, username: 'admin', role: 'super_admin', status: 'active', createdAt: '2026-01-01' },
      { id: 2, username: 'boss1', role: 'boss', status: 'active', createdAt: '2026-02-15' },
      { id: 3, username: 'staff1', role: 'employee', status: 'active', createdAt: '2026-03-10' },
      { id: 4, username: 'staff2', role: 'employee', status: 'disabled', createdAt: '2026-04-01' }
    ]
  } finally { loading.value = false }
}

function showAddDialog() { dialogTitle.value = '添加用户'; Object.assign(form, { id: '', username: '', password: '', role: 'employee' }); dialogVisible.value = true }
function showEditDialog(row: any) { dialogTitle.value = '编辑用户'; Object.assign(form, { id: row.id, username: row.username, password: '', role: row.role }); dialogVisible.value = true }

async function saveUser() {
  if (!form.username) { ElMessage.warning('请填写用户名'); return }
  ElMessage.success('保存成功')
  dialogVisible.value = false
  loadUsers()
}

async function showRoleDialog(row: any) {
  form.id = row.id
  form.username = row.username
  form.role = row.role
  dialogTitle.value = '修改角色'
  dialogVisible.value = true
}

async function toggleStatus(row: any) {
  const action = row.status === 'active' ? '禁用' : '启用'
  try {
    await ElMessageBox.confirm(`确定要${action}用户 ${row.username} 吗？`, '确认操作')
    row.status = row.status === 'active' ? 'disabled' : 'active'
    ElMessage.success(`${action}成功`)
  } catch {}
}
</script>

<style scoped>
.page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.search-form { margin-bottom: 20px; }
</style>
