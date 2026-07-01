<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="page-header">
          <h2>标签管理</h2>
          <el-breadcrumb separator="/">
            <el-breadcrumb-item :to="{ path: '/material' }">素材管理</el-breadcrumb-item>
            <el-breadcrumb-item>标签管理</el-breadcrumb-item>
          </el-breadcrumb>
        </div>
      </template>

      <el-row :gutter="20">
        <!-- 左侧：标签云 -->
        <el-col :span="14">
          <el-card>
            <template #header>
              <div class="card-header">
                <span>标签云（{{ tagList.length }} 个）</span>
                <el-button type="primary" size="small" @click="showAddTag">
                  <el-icon><Plus /></el-icon> 新建标签
                </el-button>
              </div>
            </template>

            <div class="tag-cloud">
              <el-tooltip v-for="tag in tagList" :key="tag.id" :content="`使用次数: ${tag.count} | 创建于: ${tag.createdAt}`" placement="top">
                <el-tag
                  :color="tag.color"
                  :size="getTagSize(tag.count)"
                  class="cloud-tag"
                  closable
                  @close="handleDeleteTag(tag)"
                  @click="handleTagClick(tag)"
                >
                  {{ tag.name }}
                </el-tag>
              </el-tooltip>
            </div>

            <el-empty v-if="tagList.length === 0" description="暂无标签，点击上方按钮创建" />
          </el-card>
        </el-col>

        <!-- 右侧：操作面板 -->
        <el-col :span="10">
          <el-card>
            <template #header>标签操作</template>
            <div class="operation-section">
              <h4>合并标签</h4>
              <el-form label-width="80px">
                <el-form-item label="源标签">
                  <el-select v-model="mergeForm.source" multiple placeholder="选择要合并的标签" style="width: 100%">
                    <el-option v-for="t in tagList" :key="t.id" :label="t.name" :value="t.id" />
                  </el-select>
                </el-form-item>
                <el-form-item label="合并到">
                  <el-select v-model="mergeForm.target" placeholder="选择目标标签" style="width: 100%">
                    <el-option v-for="t in tagList" :key="t.id" :label="t.name" :value="t.id" />
                  </el-select>
                </el-form-item>
                <el-form-item>
                  <el-button type="primary" @click="handleMerge">合并</el-button>
                </el-form-item>
              </el-form>

              <el-divider />

              <h4>批量删除</h4>
              <el-select v-model="deleteTargets" multiple placeholder="选择要删除的标签" style="width: 100%; margin-bottom: 12px">
                <el-option v-for="t in tagList" :key="t.id" :label="t.name" :value="t.id" />
              </el-select>
              <el-button type="danger" :disabled="deleteTargets.length === 0" @click="handleBatchDelete">
                删除选中（{{ deleteTargets.length }}）
              </el-button>
            </div>
          </el-card>
        </el-col>
      </el-row>

      <!-- 新建/编辑标签弹窗 -->
      <el-dialog v-model="tagDialogVisible" :title="editingTag ? '编辑标签' : '新建标签'" width="400px">
        <el-form :model="tagForm" label-width="80px">
          <el-form-item label="标签名称">
            <el-input v-model="tagForm.name" placeholder="请输入标签名称" />
          </el-form-item>
          <el-form-item label="标签颜色">
            <el-color-picker v-model="tagForm.color" />
          </el-form-item>
        </el-form>
        <template #footer>
          <el-button @click="tagDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleTagSubmit">确定</el-button>
        </template>
      </el-dialog>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'

interface Tag {
  id: string
  name: string
  color: string
  count: number
  createdAt: string
}

const tagList = ref<Tag[]>([
  { id: '1', name: '促销', color: '#409eff', count: 42, createdAt: '2026-01-15' },
  { id: '2', name: '新品', color: '#67c23a', count: 35, createdAt: '2026-02-20' },
  { id: '3', name: '春季', color: '#e6a23c', count: 28, createdAt: '2026-03-01' },
  { id: '4', name: '节日', color: '#f56c6c', count: 22, createdAt: '2026-01-10' },
  { id: '5', name: '会员', color: '#909399', count: 18, createdAt: '2026-02-05' },
  { id: '6', name: '海报', color: '#409eff', count: 56, createdAt: '2026-01-20' },
  { id: '7', name: '视频', color: '#67c23a', count: 31, createdAt: '2026-03-10' },
  { id: '8', name: '文案', color: '#e6a23c', count: 47, createdAt: '2026-02-15' },
  { id: '9', name: '限时折扣', color: '#f56c6c', count: 15, createdAt: '2026-04-01' },
  { id: '10', name: '品牌', color: '#909399', count: 38, createdAt: '2026-01-25' },
  { id: '11', name: '社交推广', color: '#409eff', count: 12, createdAt: '2026-03-20' },
  { id: '12', name: '满减', color: '#67c23a', count: 9, createdAt: '2026-04-05' }
])

const tagDialogVisible = ref(false)
const editingTag = ref<Tag | null>(null)
const tagForm = reactive({ name: '', color: '#409eff' })

const mergeForm = reactive({ source: [] as string[], target: '' })
const deleteTargets = ref<string[]>([])

function getTagSize(count: number): 'default' | 'small' | 'large' {
  if (count >= 40) return 'large'
  if (count >= 20) return 'default'
  return 'small'
}

function showAddTag() {
  editingTag.value = null
  tagForm.name = ''
  tagForm.color = '#409eff'
  tagDialogVisible.value = true
}

function handleTagClick(tag: Tag) {
  editingTag.value = tag
  tagForm.name = tag.name
  tagForm.color = tag.color
  tagDialogVisible.value = true
}

function handleDeleteTag(tag: Tag) {
  ElMessageBox.confirm(`确定删除标签「${tag.name}」吗？`, '提示', { type: 'warning' }).then(() => {
    tagList.value = tagList.value.filter(t => t.id !== tag.id)
    ElMessage.success('标签已删除')
  }).catch(() => {})
}

function handleTagSubmit() {
  if (!tagForm.name.trim()) return ElMessage.warning('请输入标签名称')

  if (editingTag.value) {
    editingTag.value.name = tagForm.name
    editingTag.value.color = tagForm.color
    ElMessage.success('标签已更新')
  } else {
    tagList.value.push({
      id: Date.now().toString(),
      name: tagForm.name,
      color: tagForm.color,
      count: 0,
      createdAt: new Date().toISOString().split('T')[0]
    })
    ElMessage.success('标签创建成功')
  }
  tagDialogVisible.value = false
}

function handleMerge() {
  if (mergeForm.source.length === 0) return ElMessage.warning('请选择源标签')
  if (!mergeForm.target) return ElMessage.warning('请选择目标标签')
  if (mergeForm.source.includes(mergeForm.target)) return ElMessage.warning('目标标签不能包含在源标签中')

  const targetTag = tagList.value.find(t => t.id === mergeForm.target)
  if (!targetTag) return

  // 合并计数
  mergeForm.source.forEach(sid => {
    const src = tagList.value.find(t => t.id === sid)
    if (src) targetTag.count += src.count
  })

  // 移除源标签
  tagList.value = tagList.value.filter(t => !mergeForm.source.includes(t.id))

  ElMessage.success(`已将 ${mergeForm.source.length} 个标签合并到「${targetTag.name}」`)
  mergeForm.source = []
  mergeForm.target = ''
}

function handleBatchDelete() {
  if (deleteTargets.value.length === 0) return
  ElMessageBox.confirm(`确定删除选中的 ${deleteTargets.value.length} 个标签吗？`, '提示', { type: 'warning' }).then(() => {
    tagList.value = tagList.value.filter(t => !deleteTargets.value.includes(t.id))
    ElMessage.success(`已删除 ${deleteTargets.value.length} 个标签`)
    deleteTargets.value = []
  }).catch(() => {})
}
</script>

<style scoped>
.page-container { padding: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; }
.page-header h2 { margin: 0; font-size: 18px; color: #303133; }
.card-header { display: flex; justify-content: space-between; align-items: center; }
.tag-cloud { display: flex; flex-wrap: wrap; gap: 8px; min-height: 80px; padding: 12px; }
.cloud-tag { cursor: pointer; font-weight: 500; }
.cloud-tag:hover { opacity: 0.8; transform: scale(1.05); }
.operation-section h4 { margin: 0 0 12px; font-size: 14px; color: #303133; }
</style>
