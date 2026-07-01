<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="page-header">
          <h2>知识库管理</h2>
          <div>
            <el-button type="primary" @click="showAddDoc">新建文档</el-button>
            <el-button @click="refreshTree">刷新</el-button>
          </div>
        </div>
      </template>

      <el-row :gutter="16">
        <!-- 文档树 -->
        <el-col :span="6">
          <el-input v-model="treeFilter" placeholder="搜索文档" prefix-icon="Search" clearable class="tree-search" />
          <el-tree
            :data="docTree"
            :props="{ label: 'label', children: 'children' }"
            :filter-node-method="filterNode"
            @node-click="handleNodeClick"
            highlight-current
            default-expand-all
            class="doc-tree"
          >
            <template #default="{ node, data }">
              <span class="tree-node">
                <el-icon><Folder v-if="data.type === 'folder'" /><Document v-else /></el-icon>
                <span>{{ node.label }}</span>
              </span>
            </template>
          </el-tree>
        </el-col>

        <!-- 文档内容区 -->
        <el-col :span="18">
          <div v-if="selectedDoc" class="doc-content">
            <div class="doc-header">
              <h3>{{ selectedDoc.title }}</h3>
              <div>
                <el-button type="primary" link @click="editDoc">编辑</el-button>
                <el-button type="danger" link @click="deleteDoc">删除</el-button>
              </div>
            </div>
            <el-divider />
            <div class="doc-body" v-html="selectedDoc.content"></div>
          </div>
          <el-empty v-else description="请选择左侧文档查看内容" />
        </el-col>
      </el-row>
    </el-card>

    <!-- 新建/编辑文档对话框 -->
    <el-dialog v-model="docDialogVisible" :title="docDialogTitle" width="700px">
      <el-form :model="docForm" label-width="80px">
        <el-form-item label="文档标题"><el-input v-model="docForm.title" /></el-form-item>
        <el-form-item label="所属目录">
          <el-select v-model="docForm.folder" style="width: 100%">
            <el-option v-for="f in folderOptions" :key="f" :label="f" :value="f" />
          </el-select>
        </el-form-item>
        <el-form-item label="内容">
          <el-input v-model="docForm.content" type="textarea" :rows="8" placeholder="支持 Markdown 格式（富文本编辑器占位）" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="docDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveDoc">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Folder, Document } from '@element-plus/icons-vue'

const treeFilter = ref('')
const selectedDoc = ref<any>(null)
const docDialogVisible = ref(false)
const docDialogTitle = ref('新建文档')
const docForm = reactive({ title: '', folder: '', content: '' })

const folderOptions = ['产品手册', '操作指南', '常见问题', '培训资料']

const docTree = ref([
  {
    label: '产品手册', type: 'folder', children: [
      { label: '产品概述', type: 'doc', id: 1, title: '产品概述', content: '<p>本产品是面向企业的AI素材管理平台...</p>' },
      { label: '功能说明', type: 'doc', id: 2, title: '功能说明', content: '<p>核心功能包括智能生成、素材管理、协作编辑等...</p>' }
    ]
  },
  {
    label: '操作指南', type: 'folder', children: [
      { label: '快速开始', type: 'doc', id: 3, title: '快速开始', content: '<p>1. 注册账号 2. 创建项目 3. 开始使用...</p>' },
      { label: '高级用法', type: 'doc', id: 4, title: '高级用法', content: '<p>API调用、批量处理、自定义模板等高级功能...</p>' }
    ]
  },
  { label: '常见问题', type: 'folder', children: [
      { label: '账号相关', type: 'doc', id: 5, title: '账号相关FAQ', content: '<p>Q: 如何找回密码？A: 点击登录页的"忘记密码"...</p>' }
    ]
  }
])

onMounted(() => { loadDocs() })

function loadDocs() {
  ElMessage.success('知识库加载完成')
}

function filterNode(value: string, data: any) {
  if (!value) return true
  return data.label.includes(value)
}

function handleNodeClick(data: any) {
  if (data.type === 'doc') {
    selectedDoc.value = data
  }
}

function showAddDoc() {
  docDialogTitle.value = '新建文档'
  Object.assign(docForm, { title: '', folder: '产品手册', content: '' })
  docDialogVisible.value = true
}

function editDoc() {
  docDialogTitle.value = '编辑文档'
  Object.assign(docForm, { title: selectedDoc.value.title, folder: '产品手册', content: selectedDoc.value.content })
  docDialogVisible.value = true
}

function saveDoc() {
  if (!docForm.title) { ElMessage.warning('请填写文档标题'); return }
  ElMessage.success('文档保存成功')
  docDialogVisible.value = false
}

function deleteDoc() {
  ElMessageBox.confirm('确定删除此文档？', '警告').then(() => {
    ElMessage.success('文档已删除')
    selectedDoc.value = null
  }).catch(() => {})
}

function refreshTree() {
  ElMessage.success('文档树已刷新')
}
</script>

<style scoped>
.page-container { padding: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; }
.page-header h2 { margin: 0; font-size: 18px; color: #303133; }
.tree-search { margin-bottom: 12px; }
.doc-tree { border: 1px solid #ebeef5; border-radius: 4px; padding: 8px; }
.tree-node { display: flex; align-items: center; gap: 4px; }
.doc-content { min-height: 400px; }
.doc-header { display: flex; justify-content: space-between; align-items: center; }
.doc-header h3 { margin: 0; }
.doc-body { line-height: 1.8; color: #606266; }
</style>
