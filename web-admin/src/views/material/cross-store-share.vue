<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="page-header">
          <h2>跨店共享</h2>
          <el-breadcrumb separator="/">
            <el-breadcrumb-item :to="{ path: '/material' }">素材管理</el-breadcrumb-item>
            <el-breadcrumb-item>跨店共享</el-breadcrumb-item>
          </el-breadcrumb>
        </div>
      </template>

      <el-row :gutter="20">
        <!-- 左侧：共享目录树 -->
        <el-col :span="8">
          <el-card>
            <template #header>
              <div class="card-header">
                <span>共享目录</span>
                <el-button size="small" @click="handleAddFolder">
                  <el-icon><Plus /></el-icon> 新建
                </el-button>
              </div>
            </template>
            <el-tree
              :data="folderTree"
              :props="{ label: 'label', children: 'children' }"
              show-checkbox
              node-key="id"
              default-expand-all
              @check="handleCheckChange"
            >
              <template #default="{ node, data }">
                <span class="custom-tree-node">
                  <el-icon v-if="data.isRoot"><FolderOpened /></el-icon>
                  <el-icon v-else><Folder /></el-icon>
                  <span style="margin-left: 4px">{{ node.label }}</span>
                  <span class="node-count">({{ data.count || 0 }})</span>
                </span>
              </template>
            </el-tree>
          </el-card>

          <!-- 权限设置 -->
          <el-card style="margin-top: 16px">
            <template #header>权限设置</template>
            <div class="permission-item" v-for="p in permissions" :key="p.key">
              <span>{{ p.label }}</span>
              <el-switch v-model="p.value" @change="onPermissionChange(p)" />
            </div>
          </el-card>
        </el-col>

        <!-- 右侧：接收记录列表 -->
        <el-col :span="16">
          <el-card>
            <template #header>
              <div class="card-header">
                <span>接收记录</span>
                <div class="header-actions">
                  <el-input v-model="recordSearch" placeholder="搜索素材名称" clearable style="width: 200px" />
                  <el-select v-model="recordFilter" placeholder="筛选状态" clearable style="width: 120px; margin-left: 8px">
                    <el-option label="已接收" value="received" />
                    <el-option label="待确认" value="pending" />
                    <el-option label="已拒绝" value="rejected" />
                  </el-select>
                </div>
              </div>
            </template>

            <el-table :data="filteredRecords" v-loading="loading" stripe>
              <el-table-column prop="name" label="素材名称" min-width="160" />
              <el-table-column prop="type" label="类型" width="80">
                <template #default="{ row }">
                  <el-tag size="small">{{ typeLabel[row.type] }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="fromStore" label="来源门店" width="120" />
              <el-table-column prop="toStore" label="目标门店" width="120" />
              <el-table-column prop="status" label="状态" width="90">
                <template #default="{ row }">
                  <el-tag :type="statusMap[row.status]?.type" size="small">{{ statusMap[row.status]?.label }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="sharedAt" label="共享时间" width="160" />
              <el-table-column label="操作" width="180" fixed="right">
                <template #default="{ row }">
                  <el-button v-if="row.status === 'pending'" link type="success" size="small" @click="handleAccept(row)">接收</el-button>
                  <el-button v-if="row.status === 'pending'" link type="danger" size="small" @click="handleReject(row)">拒绝</el-button>
                  <el-button link type="primary" size="small" @click="handleQuote(row)">引用</el-button>
                  <el-button link type="info" size="small" @click="handleDetail(row)">详情</el-button>
                </template>
              </el-table-column>
            </el-table>

            <el-empty v-if="filteredRecords.length === 0" description="暂无接收记录" />
          </el-card>
        </el-col>
      </el-row>

      <!-- 新建文件夹弹窗 -->
      <el-dialog v-model="folderDialogVisible" title="新建共享文件夹" width="400px">
        <el-form :model="folderForm" label-width="80px">
          <el-form-item label="文件夹名">
            <el-input v-model="folderForm.name" placeholder="请输入文件夹名称" />
          </el-form-item>
          <el-form-item label="上级目录">
            <el-select v-model="folderForm.parent" placeholder="选择上级目录" style="width: 100%">
              <el-option label="根目录" value="" />
              <el-option v-for="f in folderTree.filter(x => !x.children)" :key="f.id" :label="f.label" :value="f.id" />
            </el-select>
          </el-form-item>
        </el-form>
        <template #footer>
          <el-button @click="folderDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="confirmAddFolder">确定</el-button>
        </template>
      </el-dialog>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus, Folder, FolderOpened } from '@element-plus/icons-vue'

const loading = ref(false)
const recordSearch = ref('')
const recordFilter = ref('')

const typeLabel: Record<string, string> = { poster: '海报', copy: '文案', video: '视频' }
const statusMap: Record<string, { label: string; type: string }> = {
  received: { label: '已接收', type: 'success' },
  pending: { label: '待确认', type: 'warning' },
  rejected: { label: '已拒绝', type: 'danger' }
}

// Mock 目录树
const folderTree = ref([
  {
    id: 'root', label: '共享根目录', isRoot: true, count: 18,
    children: [
      { id: 'f1', label: '营销素材', count: 8, children: [] },
      { id: 'f2', label: '产品展示', count: 5, children: [] },
      { id: 'f3', label: '节日活动', count: 5, children: [] }
    ]
  }
])

// Mock 接收记录
const records = ref([
  { id: 'r1', name: '春节促销海报V3', type: 'poster', fromStore: '北京店', toStore: '上海店', status: 'pending', sharedAt: '2026-05-06 10:30' },
  { id: 'r2', name: '新品发布文案', type: 'copy', fromStore: '深圳店', toStore: '杭州店', status: 'received', sharedAt: '2026-05-05 14:00' },
  { id: 'r3', name: '会员日宣传视频', type: 'video', fromStore: '成都店', toStore: '北京店', status: 'received', sharedAt: '2026-05-04 09:15' },
  { id: 'r4', name: '端午活动素材包', type: 'poster', fromStore: '上海店', toStore: '深圳店', status: 'rejected', sharedAt: '2026-05-03 16:45' },
  { id: 'r5', name: '夏日清凉文案', type: 'copy', fromStore: '杭州店', toStore: '成都店', status: 'pending', sharedAt: '2026-05-06 11:00' }
])

// 权限设置
const permissions = reactive([
  { key: 'autoAccept', label: '自动接收共享', value: false },
  { key: 'notifyOnShare', label: '被共享时通知', value: true },
  { key: 'allowQuote', label: '允许他人引用', value: true },
  { key: 'publicRead', label: '公开读取权限', value: false }
])

const folderDialogVisible = ref(false)
const folderForm = reactive({ name: '', parent: '' })

const filteredRecords = computed(() => {
  return records.value.filter(r => {
    const matchSearch = !recordSearch.value || r.name.includes(recordSearch.value)
    const matchFilter = !recordFilter.value || r.status === recordFilter.value
    return matchSearch && matchFilter
  })
})

function handleCheckChange() { /* 目录选择变化 */ }

function handleAddFolder() {
  folderForm.name = ''
  folderForm.parent = ''
  folderDialogVisible.value = true
}

function confirmAddFolder() {
  if (!folderForm.name) return ElMessage.warning('请输入文件夹名称')
  ElMessage.success(`文件夹「${folderForm.name}」创建成功`)
  folderDialogVisible.value = false
}

function onPermissionChange(p: any) {
  ElMessage.success(`${p.label} 已${p.value ? '开启' : '关闭'}`)
}

function handleAccept(row: any) {
  row.status = 'received'
  ElMessage.success(`已接收「${row.name}」`)
}

function handleReject(row: any) {
  row.status = 'rejected'
  ElMessage.info(`已拒绝「${row.name}」`)
}

function handleQuote(row: any) {
  ElMessage.success(`已引用「${row.name}」到你的素材库`)
}

function handleDetail(row: any) {
  ElMessage.info(`查看「${row.name}」的详情（演示）`)
}
</script>

<style scoped>
.page-container { padding: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; }
.page-header h2 { margin: 0; font-size: 18px; color: #303133; }
.card-header { display: flex; justify-content: space-between; align-items: center; }
.header-actions { display: flex; align-items: center; }
.custom-tree-node { display: flex; align-items: center; font-size: 14px; }
.node-count { color: #909399; font-size: 12px; margin-left: 4px; }
.permission-item { display: flex; justify-content: space-between; align-items: center; padding: 10px 0; border-bottom: 1px solid #f0f0f0; font-size: 14px; }
.permission-item:last-child { border-bottom: none; }
</style>
