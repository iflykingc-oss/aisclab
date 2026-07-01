<template>
  <div class="user-manage">
    <el-card shadow="never">
      <template #header>
        <div class="page-header">
          <span class="page-title">用户管理</span>
          <div class="header-actions">
            <el-button type="success" :icon="Share" @click="handleInvite">邀请链接</el-button>
            <el-button type="primary" :icon="Plus" @click="handleAdd">新增用户</el-button>
          </div>
        </div>
      </template>

      <!-- Search bar -->
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="关键词">
          <el-input v-model="searchForm.keyword" placeholder="搜索用户名/邮箱" clearable style="width: 200px" />
        </el-form-item>
        <el-form-item label="角色">
          <el-select v-model="searchForm.role" placeholder="全部角色" clearable style="width: 160px">
            <el-option label="超级管理员" value="super_admin" />
            <el-option label="管理员" value="admin" />
            <el-option label="店长" value="boss" />
            <el-option label="门店管理员" value="shop_admin" />
            <el-option label="店员" value="employee" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="searchForm.status" placeholder="全部状态" clearable style="width: 140px">
            <el-option label="正常" value="active" />
            <el-option label="禁用" value="disabled" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>

      <!-- Skeleton loading -->
      <div v-if="loading && skeletonVisible" class="skeleton-container">
        <el-skeleton :rows="6" animated v-for="i in 5" :key="i" class="skeleton-item" />
      </div>

      <!-- User table -->
      <el-table
        v-else
        :data="filteredUsers"
        stripe
        style="width: 100%"
        v-loading="loading"
        row-key="id"
      >
        <el-table-column label="用户" min-width="200">
          <template #default="{ row }">
            <div class="user-cell">
              <el-avatar :size="36" :style="{ backgroundColor: avatarColor(row.username) }">
                {{ row.username.charAt(0).toUpperCase() }}
              </el-avatar>
              <div class="user-info">
                <el-link type="primary" @click="openUserDetail(row)" class="user-name">{{ row.username }}</el-link>
                <span class="user-email">{{ row.email }}</span>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="role" label="角色" width="130" align="center">
          <template #default="{ row }">
            <el-tag :type="roleTagType(row.role)" effect="light" size="small">{{ roleLabel[row.role] || row.role }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 'active' ? 'success' : 'danger'" effect="dark" size="small">
              {{ row.status === 'active' ? '正常' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="lastLogin" label="最后登录" width="180" align="center" />
        <el-table-column prop="createdAt" label="创建时间" width="180" align="center" />
        <el-table-column label="操作" width="260" align="center" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" :icon="View" @click="openUserDetail(row)">详情</el-button>
            <el-button link type="primary" :icon="Edit" @click="handleEdit(row)">编辑</el-button>
            <el-button link type="warning" :icon="Switch" @click="handleRoleChange(row)">改角色</el-button>
            <el-button link :type="row.status === 'active' ? 'danger' : 'success'" :icon="row.status === 'active' ? Lock : Unlock" @click="handleToggleStatus(row)">
              {{ row.status === 'active' ? '禁用' : '启用' }}
            </el-button>
          </template>
        </el-table-column>

        <template #empty>
          <el-empty description="暂无用户数据">
            <el-button type="primary" @click="handleAdd">去创建</el-button>
          </el-empty>
        </template>
      </el-table>

      <div class="pagination-bar">
        <span class="total-text">共 {{ filteredUsers.length }} 条记录</span>
      </div>
    </el-card>

    <!-- Add / Edit dialog -->
    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="520px" destroy-on-close>
      <el-form :model="form" label-width="90px" :rules="formRules" ref="formRef">
        <el-form-item label="用户名" prop="username">
          <el-input v-model="form.username" placeholder="请输入用户名" :disabled="!!form.id" />
        </el-form-item>
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="form.email" placeholder="请输入邮箱" />
        </el-form-item>
        <el-form-item v-if="!form.id" label="初始密码" prop="password">
          <el-input v-model="form.password" type="password" show-password placeholder="请设置初始密码" />
        </el-form-item>
        <el-form-item label="角色" prop="role">
          <el-select v-model="form.role" placeholder="请选择角色" style="width: 100%">
            <el-option label="超级管理员" value="super_admin" />
            <el-option label="管理员" value="admin" />
            <el-option label="店长" value="boss" />
            <el-option label="门店管理员" value="shop_admin" />
            <el-option label="店员" value="employee" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSave">保存</el-button>
      </template>
    </el-dialog>

    <!-- Role change dialog -->
    <el-dialog v-model="roleDialogVisible" title="修改角色" width="420px">
      <p style="margin-bottom: 16px">用户：<strong>{{ roleForm.username }}</strong></p>
      <el-select v-model="roleForm.role" placeholder="请选择新角色" style="width: 100%">
        <el-option label="超级管理员" value="super_admin" />
        <el-option label="管理员" value="admin" />
        <el-option label="店长" value="boss" />
        <el-option label="门店管理员" value="shop_admin" />
        <el-option label="店员" value="employee" />
      </el-select>
      <template #footer>
        <el-button @click="roleDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSaveRole">确认</el-button>
      </template>
    </el-dialog>

    <!-- ===== INVITE LINK / QR CODE DIALOG ===== -->
    <el-dialog v-model="inviteDialogVisible" title="邀请链接 & 二维码" width="520px">
      <div class="invite-section">
        <p class="invite-desc">分享以下链接或二维码，邀请新用户注册加入：</p>

        <div class="invite-link-box">
          <el-input v-model="inviteLink" readonly>
            <template #append>
              <el-button @click="copyInviteLink">
                <el-icon><CopyDocument /></el-icon> 复制
              </el-button>
            </template>
          </el-input>
        </div>

        <div class="invite-qr">
          <div class="qr-placeholder" ref="qrContainerRef">
            <!-- Simple CSS-based QR-like pattern -->
            <canvas ref="qrCanvasRef" width="200" height="200"></canvas>
          </div>
          <p class="qr-hint">扫描二维码注册</p>
        </div>

        <div class="invite-expiry">
          <span>有效期：</span>
          <el-select v-model="inviteExpiry" style="width: 140px">
            <el-option label="7天" :value="7" />
            <el-option label="30天" :value="30" />
            <el-option label="永久" :value="0" />
          </el-select>
          <el-button type="primary" size="small" @click="regenerateInvite" style="margin-left: 12px">重新生成</el-button>
        </div>
      </div>
      <template #footer>
        <el-button @click="inviteDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <!-- ===== USER DETAIL DRAWER ===== -->
    <el-drawer
      v-model="userDetailVisible"
      :title="detailUser ? `用户详情 - ${detailUser.username}` : '用户详情'"
      size="600px"
      direction="rtl"
      destroy-on-close
    >
      <template v-if="detailUser">
        <!-- User profile header -->
        <div class="user-detail-header">
          <el-avatar :size="64" :style="{ backgroundColor: avatarColor(detailUser.username), fontSize: '28px' }">
            {{ detailUser.username.charAt(0).toUpperCase() }}
          </el-avatar>
          <div class="user-detail-info">
            <h3>{{ detailUser.username }}</h3>
            <p>{{ detailUser.email }}</p>
            <el-tag :type="roleTagType(detailUser.role)" size="small">{{ roleLabel[detailUser.role] }}</el-tag>
            <el-tag :type="detailUser.status === 'active' ? 'success' : 'danger'" size="small" style="margin-left: 8px">
              {{ detailUser.status === 'active' ? '正常' : '禁用' }}
            </el-tag>
          </div>
        </div>

        <!-- Basic info -->
        <el-descriptions :column="2" border size="small" class="detail-desc">
          <el-descriptions-item label="用户ID">{{ detailUser.id }}</el-descriptions-item>
          <el-descriptions-item label="角色">{{ roleLabel[detailUser.role] }}</el-descriptions-item>
          <el-descriptions-item label="创建时间">{{ detailUser.createdAt }}</el-descriptions-item>
          <el-descriptions-item label="最后登录">{{ detailUser.lastLogin }}</el-descriptions-item>
        </el-descriptions>

        <!-- Login IP Records -->
        <h4 class="section-title">
          <el-icon><Monitor /></el-icon> 登录 IP 记录
        </h4>
        <el-table :data="loginIpRecords" stripe size="small" class="ip-table">
          <el-table-column prop="ip" label="IP 地址" width="160" />
          <el-table-column prop="location" label="地理位置" min-width="140" />
          <el-table-column prop="device" label="设备" width="120" />
          <el-table-column prop="loginTime" label="登录时间" width="180" />
          <el-table-column prop="status" label="状态" width="80" align="center">
            <template #default="{ row }">
              <el-tag :type="row.status === 'success' ? 'success' : 'danger'" size="small">
                {{ row.status === 'success' ? '成功' : '失败' }}
              </el-tag>
            </template>
          </el-table-column>
        </el-table>

        <!-- Permission Tree -->
        <h4 class="section-title">
          <el-icon><Key /></el-icon> 权限树
        </h4>
        <el-tree
          :data="permissionTree"
          :props="{ label: 'label', children: 'children' }"
          show-checkbox
          :default-checked-keys="checkedPermissionKeys"
          node-key="key"
          :default-expand-all="true"
          class="perm-tree"
          disabled
        />

        <!-- Drawer footer -->
        <div class="drawer-footer">
          <el-button @click="userDetailVisible = false">关闭</el-button>
          <el-button type="primary" @click="handleEdit(detailUser)">编辑用户</el-button>
        </div>
      </template>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, nextTick } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import {
  Plus, Edit, Switch, Lock, Unlock, View, Share,
  CopyDocument, Monitor, Key
} from '@element-plus/icons-vue'

interface User {
  id: number
  username: string
  email: string
  role: string
  status: 'active' | 'disabled'
  lastLogin: string
  createdAt: string
}

interface LoginRecord {
  ip: string
  location: string
  device: string
  loginTime: string
  status: 'success' | 'failed'
}

interface PermNode {
  key: string
  label: string
  children?: PermNode[]
}

const loading = ref(false)
const skeletonVisible = ref(true)

const mockUsers: User[] = [
  { id: 1, username: 'admin', email: 'admin@company.com', role: 'super_admin', status: 'active', lastLogin: '2026-05-07 09:30', createdAt: '2026-01-01 00:00' },
  { id: 2, username: 'boss_zhang', email: 'zhang@company.com', role: 'boss', status: 'active', lastLogin: '2026-05-06 18:15', createdAt: '2026-02-15 10:00' },
  { id: 3, username: 'li_shop', email: 'li@company.com', role: 'shop_admin', status: 'active', lastLogin: '2026-05-07 08:45', createdAt: '2026-03-10 14:30' },
  { id: 4, username: 'wang_emp', email: 'wang@company.com', role: 'employee', status: 'disabled', lastLogin: '2026-04-20 16:00', createdAt: '2026-04-01 09:00' },
  { id: 5, username: 'chen_emp', email: 'chen@company.com', role: 'employee', status: 'active', lastLogin: '2026-05-05 12:30', createdAt: '2026-04-18 11:00' }
]

const users = ref<User[]>(mockUsers)

const searchForm = reactive({ keyword: '', role: '', status: '' })

const filteredUsers = computed(() => {
  return users.value.filter(u => {
    if (searchForm.keyword && !u.username.toLowerCase().includes(searchForm.keyword.toLowerCase()) && !u.email.toLowerCase().includes(searchForm.keyword.toLowerCase())) return false
    if (searchForm.role && u.role !== searchForm.role) return false
    if (searchForm.status && u.status !== searchForm.status) return false
    return true
  })
})

const roleLabel: Record<string, string> = {
  super_admin: '超管', admin: '管理员', boss: '店长', shop_admin: '门店管理员', employee: '店员'
}

function roleTagType(role: string) {
  const map: Record<string, string> = { super_admin: 'danger', admin: 'warning', boss: '', shop_admin: 'info', employee: 'success' }
  return map[role] || ''
}

const avatarColors = ['#409EFF', '#67C23A', '#E6A23C', '#F56C6C', '#909399', '#00C5A1']
function avatarColor(name: string) {
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash)
  return avatarColors[Math.abs(hash) % avatarColors.length]
}

// Search & reset
function handleSearch() { /* computed handles it */ }
function handleReset() {
  searchForm.keyword = ''
  searchForm.role = ''
  searchForm.status = ''
}

// Add / Edit dialog
const dialogVisible = ref(false)
const dialogTitle = ref('')
const formRef = ref<FormInstance>()
const form = reactive({ id: '', username: '', email: '', password: '', role: 'employee' })

const formRules: FormRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  email: [{ required: true, message: '请输入邮箱', trigger: 'blur' }, { type: 'email', message: '邮箱格式不正确', trigger: 'blur' }],
  password: [{ required: true, message: '请输入初始密码', trigger: 'blur' }],
  role: [{ required: true, message: '请选择角色', trigger: 'change' }]
}

function handleAdd() {
  dialogTitle.value = '新增用户'
  Object.assign(form, { id: '', username: '', email: '', password: '', role: 'employee' })
  dialogVisible.value = true
}

function handleEdit(row: User) {
  dialogTitle.value = '编辑用户'
  Object.assign(form, { id: row.id, username: row.username, email: row.email, password: '', role: row.role })
  dialogVisible.value = true
}

async function handleSave() {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (!valid) return
    if (form.id) {
      const user = users.value.find(u => u.id === Number(form.id))
      if (user) {
        user.email = form.email
        user.role = form.role
      }
      ElMessage.success('编辑成功')
    } else {
      const maxId = users.value.length > 0 ? Math.max(...users.value.map(u => u.id)) : 0
      const newId = maxId + 1
      users.value.push({
        id: newId,
        username: form.username,
        email: form.email,
        role: form.role,
        status: 'active',
        lastLogin: '-',
        createdAt: new Date().toISOString().slice(0, 16).replace('T', ' ')
      })
      ElMessage.success('新增用户成功')
    }
    dialogVisible.value = false
  })
}

// Role change dialog
const roleDialogVisible = ref(false)
const roleForm = reactive({ id: 0, username: '', role: '' })

function handleRoleChange(row: User) {
  Object.assign(roleForm, { id: row.id, username: row.username, role: row.role })
  roleDialogVisible.value = true
}

async function handleSaveRole() {
  const user = users.value.find(u => u.id === roleForm.id)
  if (user) {
    user.role = roleForm.role
    ElMessage.success(`角色已修改为「${roleLabel[roleForm.role] || roleForm.role}」`)
  }
  roleDialogVisible.value = false
}

// Toggle status
async function handleToggleStatus(row: User) {
  const action = row.status === 'active' ? '禁用' : '启用'
  try {
    await ElMessageBox.confirm(`确定要${action}用户「${row.username}」吗？`, '确认操作', { type: 'warning' })
    row.status = row.status === 'active' ? 'disabled' : 'active'
    ElMessage.success(`${action}成功`)
  } catch { /* cancelled */ }
}

// ===== INVITE LINK / QR CODE =====
const inviteDialogVisible = ref(false)
const inviteLink = ref('')
const inviteExpiry = ref(7)
const qrCanvasRef = ref<HTMLCanvasElement | null>(null)

function handleInvite() {
  regenerateInvite()
  inviteDialogVisible.value = true
}

function regenerateInvite() {
  const token = Math.random().toString(36).substring(2, 10) + Date.now().toString(36)
  inviteLink.value = `${window.location.origin}/invite?code=${token}&expires=${inviteExpiry.value}`
  nextTick(() => {
    drawQrCode(inviteLink.value)
  })
}

function copyInviteLink() {
  navigator.clipboard.writeText(inviteLink.value).then(() => {
    ElMessage.success('邀请链接已复制到剪贴板')
  }).catch(() => {
    ElMessage.warning('复制失败，请手动复制')
  })
}

// Draw a simple QR-like pattern on canvas (mock QR code)
function drawQrCode(text: string) {
  const canvas = qrCanvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const size = 200
  const moduleCount = 25
  const moduleSize = size / moduleCount

  // Clear
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, size, size)

  // Generate deterministic pattern from text
  let seed = 0
  for (let i = 0; i < text.length; i++) seed += text.charCodeAt(i)

  function pseudoRandom(): number {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff
    return seed / 0x7fffffff
  }

  // Draw finder patterns (3 corners)
  function drawFinderPattern(x: number, y: number) {
    ctx.fillStyle = '#000'
    ctx.fillRect(x * moduleSize, y * moduleSize, 7 * moduleSize, 7 * moduleSize)
    ctx.fillStyle = '#fff'
    ctx.fillRect((x + 1) * moduleSize, (y + 1) * moduleSize, 5 * moduleSize, 5 * moduleSize)
    ctx.fillStyle = '#000'
    ctx.fillRect((x + 2) * moduleSize, (y + 2) * moduleSize, 3 * moduleSize, 3 * moduleSize)
  }
  drawFinderPattern(0, 0)
  drawFinderPattern(moduleCount - 7, 0)
  drawFinderPattern(0, moduleCount - 7)

  // Draw data modules
  ctx.fillStyle = '#000'
  for (let row = 0; row < moduleCount; row++) {
    for (let col = 0; col < moduleCount; col++) {
      // Skip finder pattern areas
      if (row < 8 && col < 8) continue
      if (row < 8 && col > moduleCount - 9) continue
      if (row > moduleCount - 9 && col < 8) continue

      if (pseudoRandom() > 0.5) {
        ctx.fillRect(col * moduleSize, row * moduleSize, moduleSize, moduleSize)
      }
    }
  }
}

// ===== USER DETAIL DRAWER =====
const userDetailVisible = ref(false)
const detailUser = ref<User | null>(null)
const loginIpRecords = ref<LoginRecord[]>([])
const permissionTree = ref<PermNode[]>([])
const checkedPermissionKeys = ref<string[]>([])

function openUserDetail(row: User) {
  detailUser.value = row

  // Generate mock login IP records
  loginIpRecords.value = [
    { ip: '192.168.1.100', location: '广东深圳', device: 'Chrome / Win', loginTime: '2026-05-07 09:30', status: 'success' },
    { ip: '10.0.0.55', location: '北京海淀', device: 'Safari / Mac', loginTime: '2026-05-06 18:15', status: 'success' },
    { ip: '172.16.0.12', location: '上海浦东', device: 'Firefox / Linux', loginTime: '2026-05-06 14:20', status: 'failed' },
    { ip: '192.168.1.100', location: '广东深圳', device: 'Chrome / Win', loginTime: '2026-05-05 08:45', status: 'success' },
    { ip: '203.0.113.5', location: '浙江杭州', device: 'Edge / Win', loginTime: '2026-05-04 20:10', status: 'success' }
  ]

  // Build permission tree based on role
  permissionTree.value = buildPermissionTree(row.role)
  checkedPermissionKeys.value = getCheckedPermissions(row.role)

  userDetailVisible.value = true
}

function buildPermissionTree(role: string): PermNode[] {
  const base: PermNode[] = [
    {
      key: 'material', label: '素材管理', children: [
        { key: 'material:view', label: '查看素材' },
        { key: 'material:create', label: '创建/上传' },
        { key: 'material:edit', label: '编辑素材' },
        { key: 'material:delete', label: '删除素材' },
        { key: 'material:review', label: '审核素材' },
        { key: 'material:download', label: '下载素材' }
      ]
    },
    {
      key: 'user', label: '用户管理', children: [
        { key: 'user:view', label: '查看用户' },
        { key: 'user:create', label: '创建用户' },
        { key: 'user:edit', label: '编辑用户' },
        { key: 'user:role', label: '修改角色' },
        { key: 'user:invite', label: '邀请用户' }
      ]
    },
    {
      key: 'system', label: '系统设置', children: [
        { key: 'system:config', label: '基础配置' },
        { key: 'system:audit', label: '审计日志' },
        { key: 'system:report', label: '报表中心' }
      ]
    },
    {
      key: 'ai', label: 'AI 能力', children: [
        { key: 'ai:generate', label: 'AI 生成' },
        { key: 'ai:copywriting', label: 'AI 文案' },
        { key: 'ai:poster', label: 'AI 海报' }
      ]
    }
  ]

  // Role-based permissions
  const rolePermissions: Record<string, string[]> = {
    super_admin: ['material:view', 'material:create', 'material:edit', 'material:delete', 'material:review', 'material:download', 'user:view', 'user:create', 'user:edit', 'user:role', 'user:invite', 'system:config', 'system:audit', 'system:report', 'ai:generate', 'ai:copywriting', 'ai:poster'],
    admin: ['material:view', 'material:create', 'material:edit', 'material:review', 'material:download', 'user:view', 'user:create', 'user:edit', 'user:invite', 'system:audit', 'system:report', 'ai:generate', 'ai:copywriting', 'ai:poster'],
    boss: ['material:view', 'material:create', 'material:edit', 'material:download', 'user:view', 'user:invite', 'ai:generate', 'ai:copywriting', 'ai:poster'],
    shop_admin: ['material:view', 'material:create', 'material:edit', 'material:download', 'ai:generate', 'ai:copywriting'],
    employee: ['material:view', 'material:download', 'ai:generate']
  }

  return base
}

function getCheckedPermissions(role: string): string[] {
  const rolePermissions: Record<string, string[]> = {
    super_admin: ['material:view', 'material:create', 'material:edit', 'material:delete', 'material:review', 'material:download', 'user:view', 'user:create', 'user:edit', 'user:role', 'user:invite', 'system:config', 'system:audit', 'system:report', 'ai:generate', 'ai:copywriting', 'ai:poster'],
    admin: ['material:view', 'material:create', 'material:edit', 'material:review', 'material:download', 'user:view', 'user:create', 'user:edit', 'user:invite', 'system:audit', 'system:report', 'ai:generate', 'ai:copywriting', 'ai:poster'],
    boss: ['material:view', 'material:create', 'material:edit', 'material:download', 'user:view', 'user:invite', 'ai:generate', 'ai:copywriting', 'ai:poster'],
    shop_admin: ['material:view', 'material:create', 'material:edit', 'material:download', 'ai:generate', 'ai:copywriting'],
    employee: ['material:view', 'material:download', 'ai:generate']
  }
  return rolePermissions[role] || []
}
</script>

<style scoped>
.user-manage { padding: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; }
.page-title { font-size: 18px; font-weight: 600; color: #303133; }
.header-actions { display: flex; gap: 8px; }
.search-form { margin-bottom: 16px; }
.user-cell { display: flex; align-items: center; gap: 12px; }
.user-info { display: flex; flex-direction: column; }
.user-name { font-weight: 500; color: #303133; }
.user-email { font-size: 12px; color: #909399; }
.pagination-bar { display: flex; justify-content: flex-end; margin-top: 16px; }
.total-text { font-size: 13px; color: #909399; }

/* Skeleton */
.skeleton-container {
  display: flex;
  gap: 16px;
  padding: 16px 0;
}
.skeleton-item {
  flex: 1;
}

/* Invite dialog */
.invite-section { text-align: center; }
.invite-desc { color: #606266; margin-bottom: 16px; }
.invite-link-box { margin-bottom: 24px; }
.invite-qr {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 20px;
}
.qr-placeholder {
  border: 1px solid #dcdfe6;
  border-radius: 8px;
  padding: 12px;
  background: #fff;
}
.qr-hint {
  margin-top: 8px;
  font-size: 13px;
  color: #909399;
}
.invite-expiry {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  color: #606266;
}

/* User detail drawer */
.user-detail-header {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px;
  background: linear-gradient(135deg, #f5f7fa 0%, #e8eaf0 100%);
  border-radius: 8px;
  margin-bottom: 16px;
}
.user-detail-info h3 {
  margin: 0 0 4px;
  font-size: 18px;
  color: #303133;
}
.user-detail-info p {
  margin: 0 0 8px;
  font-size: 13px;
  color: #909399;
}
.detail-desc { margin-bottom: 16px; }
.section-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 15px;
  font-weight: 600;
  margin: 20px 0 12px;
  color: #303133;
}
.ip-table { margin-bottom: 8px; }
.perm-tree {
  border: 1px solid #ebeef5;
  border-radius: 4px;
  padding: 12px;
}
.drawer-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid #ebeef5;
}
</style>
