<template>
  <div class="main-container">
    <el-page-header @back="$router.back()" title="返回" content="分类管理" style="margin-bottom: 16px" />
    
    <el-row :gutter="20">
      <!-- 分类管理 -->
      <el-col :span="12">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>分类管理</span>
              <el-button type="primary" @click="handleAddCategory">
                <el-icon><Plus /></el-icon> 新增
              </el-button>
            </div>
          </template>

          <el-table v-loading="catLoading" :data="categoryList" border>
            <el-table-column prop="name" label="分类名称" min-width="120" />
            <el-table-column prop="code" label="编码" width="120" />
            <el-table-column prop="sort" label="排序" width="80" />
            <el-table-column prop="status" label="状态" width="80">
              <template #default="{ row }">
                <el-tag :type="row.status === 1 ? 'success' : 'danger'">
                  {{ row.status === 1 ? '启用' : '禁用' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="160" fixed="right">
              <template #default="{ row }">
                <el-button link type="primary" @click="handleEditCategory(row)">编辑</el-button>
                <el-button link type="danger" @click="handleDeleteCategory(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>

      <!-- 标签管理 -->
      <el-col :span="12">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>标签管理</span>
              <el-button type="primary" @click="showAddTag">
                <el-icon><Plus /></el-icon> 新增
              </el-button>
            </div>
          </template>

          <el-space wrap>
            <el-tag
              v-for="tag in tagList"
              :key="tag.id || tag.name"
              :color="tag.color"
              closable
              @close="handleDeleteTag(tag)"
              style="margin: 4px; color: #fff; font-size: 14px; padding: 4px 12px;"
            >
              {{ tag.name }}
            </el-tag>
          </el-space>
        </el-card>
      </el-col>
    </el-row>

    <!-- 分类编辑弹窗 -->
    <el-dialog v-model="categoryDialogVisible" :title="isEditCategory ? '编辑分类' : '新增分类'" width="450px">
      <el-form :model="categoryForm" label-width="80px">
        <el-form-item label="名称"><el-input v-model="categoryForm.name" /></el-form-item>
        <el-form-item label="编码"><el-input v-model="categoryForm.code" /></el-form-item>
        <el-form-item label="排序"><el-input-number v-model="categoryForm.sort" :min="0" /></el-form-item>
        <el-form-item label="状态">
          <el-switch v-model="categoryForm.status" :active-value="1" :inactive-value="0" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="categoryDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleCategorySubmit">确定</el-button>
      </template>
    </el-dialog>

    <!-- 标签新增弹窗 -->
    <el-dialog v-model="tagDialogVisible" title="新增标签" width="350px">
      <el-form :model="tagForm" label-width="60px">
        <el-form-item label="名称"><el-input v-model="tagForm.name" /></el-form-item>
        <el-form-item label="颜色">
          <el-color-picker v-model="tagForm.color" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="tagDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleTagSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus'
import { ref, reactive, onMounted } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { getCategories, createCategory, updateCategory, deleteCategory } from '@/api/category'

const catLoading = ref(false)
const categoryList = ref<any[]>([])
const categoryDialogVisible = ref(false)
const isEditCategory = ref(false)

const categoryForm = reactive<any>({ name: '', code: '', sort: 0, status: 1 })

const tagList = ref<any[]>([
  { id: '1', name: '营销', color: '#409eff' },
  { id: '2', name: '产品', color: '#67c23a' },
  { id: '3', name: '活动', color: '#e6a23c' },
  { id: '4', name: '节日', color: '#f56c6c' },
  { id: '5', name: '品牌', color: '#909399' }
])
const tagDialogVisible = ref(false)
const tagForm = reactive({ name: '', color: '#409eff' })

const fetchCategories = async () => {
  catLoading.value = true
  try {
    const res = await getCategories()
    if (res.success && res.data) {
      categoryList.value = res.data
    }
  } catch (e: any) {
    ElMessage.error(e.message)
  } finally {
    catLoading.value = false
  }
}

const handleAddCategory = () => {
  isEditCategory.value = false
  Object.assign(categoryForm, { name: '', code: '', sort: 0, status: 1 })
  categoryDialogVisible.value = true
}

const handleEditCategory = (row: any) => {
  isEditCategory.value = true
  Object.assign(categoryForm, row)
  categoryDialogVisible.value = true
}

const handleDeleteCategory = async (row: any) => {
  try {
    await deleteCategory(row.id)
    ElMessage.success('删除成功')
    fetchCategories()
  } catch (e: any) {
    ElMessage.error(e.message)
  }
}

const handleCategorySubmit = async () => {
  try {
    if (isEditCategory.value) {
      await updateCategory(categoryForm.id || '', categoryForm)
    } else {
      await createCategory(categoryForm)
    }
    ElMessage.success('操作成功')
    categoryDialogVisible.value = false
    fetchCategories()
  } catch (e: any) {
    ElMessage.error(e.message)
  }
}

const showAddTag = () => { tagForm.name = ''; tagForm.color = '#409eff'; tagDialogVisible.value = true }

const handleTagSubmit = () => {
  if (!tagForm.name) return ElMessage.warning('请输入标签名称')
  tagList.value.push({ name: tagForm.name, color: tagForm.color })
  tagDialogVisible.value = false
  ElMessage.success('标签添加成功')
}

const handleDeleteTag = (tag: any) => {
  tagList.value = tagList.value.filter(t => t.name !== tag.name)
  ElMessage.success('标签已删除')
}

onMounted(fetchCategories)
</script>

<style scoped>
.main-container { padding: 16px; }
.card-header { display: flex; justify-content: space-between; align-items: center; }
</style>
