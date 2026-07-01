<template>
  <div class="upload-page">
    <el-page-header @back="$router.back()" title="返回" content="上传素材" />
    <el-card style="margin-top: 20px">
      <el-form :model="formData" label-width="100px">
        <el-form-item label="素材名称" required>
          <el-input v-model="formData.name" placeholder="请输入素材名称" />
        </el-form-item>
        <el-form-item label="素材类型">
          <el-radio-group v-model="formData.type">
            <el-radio label="image">图片</el-radio>
            <el-radio label="text">文案</el-radio>
            <el-radio label="video">视频</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="分类" required>
          <el-select 
            v-model="formData.category" 
            placeholder="选择分类"
            filterable
            allow-create
            default-first-option
            @visible-change="loadCategories"
          >
            <el-option 
              v-for="cat in categories" 
              :key="cat.code || cat.name" 
              :label="cat.name" 
              :value="cat.code || cat.name" 
            />
          </el-select>
          <el-link type="primary" :underline="false" @click="$router.push('/material/category')" style="margin-left: 10px; font-size: 12px;">
            管理分类
          </el-link>
        </el-form-item>
        <el-form-item label="标签">
          <el-select v-model="formData.tags" multiple filterable allow-create placeholder="输入标签">
            <el-option v-for="tag in tags" :key="tag.name || tag" :label="tag.name || tag" :value="tag.name || tag" />
          </el-select>
        </el-form-item>
        <el-form-item label="上传文件">
          <el-upload 
            drag 
            :auto-upload="false" 
            :on-change="handleFileChange" 
            :before-upload="beforeUpload"
            :limit="5"
            accept="image/*,.pdf,.doc,.docx,.ppt,.pptx,.mp4,.mov"
            :file-list="fileList"
          >
            <el-icon class="el-icon--upload"><UploadFilled /></el-icon>
            <div class="el-upload__text">拖拽文件到此处或 <em>点击上传</em></div>
            <template #tip>
              <div class="el-upload__tip">支持图片、PDF、Office文档、视频，单个文件不超过10MB</div>
            </template>
          </el-upload>
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="formData.description" type="textarea" :rows="3" placeholder="素材描述" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSubmit" :loading="submitting">提交审核</el-button>
          <el-button @click="handleDraft">保存草稿</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus'
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { UploadFilled } from '@element-plus/icons-vue'
import { getCategories, getTags } from '@/api/category'
import { createMaterial } from '@/api/material'
import { app } from '@/api/cloud'

const router = useRouter()
const formData = reactive({ name: '', type: 'image', category: '', tags: [] as string[], description: '' })
const submitting = ref(false)
const categories = ref<any[]>([])
const tags = ref<any[]>([])
const fileList = ref<any[]>([])

// 加载分类列表
async function loadCategories() {
  try {
    const res = await getCategories()
    if (res.data) {
      categories.value = res.data.filter((c: any) => c.status === 1)
    }
  } catch (e) {
    console.error('加载分类失败:', e)
  }
}

// 加载标签列表
async function loadTags() {
  try {
    const res = await getTags()
    if (res.data) {
      tags.value = res.data
    }
  } catch (e) {
    console.error('加载标签失败:', e)
  }
}

function handleFileChange(file: any, files: any[]) { 
  fileList.value = files
}

// P2-7: File upload validation
function beforeUpload(file: File) {
  const maxSize = 10 * 1024 * 1024 // 10MB
  if (file.size > maxSize) {
    ElMessage.error(`文件「${file.name}」超过 10MB 限制`)
    return false
  }
  return true
}

// 上传单个文件到 CloudBase 存储
async function uploadFile(file: any): Promise<string> {
  const storage = (app as any).storage()
  const cloudPath = `materials/${Date.now()}_${file.name}`
  try {
    const result = await storage.uploadFile({
      cloudPath,
      filePath: file.raw
    })
    // Get download URL
    const urlResult = await storage.getTempFileURL({
      fileList: [result.fileID]
    })
    return urlResult.fileList[0].tempFileURL || result.fileID
  } catch (e: any) {
    throw new Error('文件上传失败: ' + (e.message || '未知错误'))
  }
}

async function handleSubmit() {
  if (!formData.name || !formData.category) { 
    ElMessage.warning('请填写素材名称和分类')
    return 
  }
  if (fileList.value.length === 0) {
    ElMessage.warning('请上传文件')
    return
  }
  
  submitting.value = true
  try {
    // Upload files to CloudBase storage
    const uploadedUrls: string[] = []
    for (const file of fileList.value) {
      const url = await uploadFile(file)
      uploadedUrls.push(url)
    }
    
    // Create material record in database
    const result = await createMaterial({
      name: formData.name,
      description: formData.description,
      type: formData.type,
      category: formData.category,
      tags: formData.tags,
      fileUrl: uploadedUrls[0],
      aiGenerated: false
    })
    
    if (result.success) {
      ElMessage.success('提交成功，等待审核')
      // 重置表单
      formData.name = ''
      formData.category = ''
      formData.tags = []
      formData.description = ''
      fileList.value = []
      router.push('/material/index')
    } else {
      ElMessage.error(result.message || '提交失败')
    }
  } catch (e: any) {
    ElMessage.error(e.message || '提交失败')
  } finally { 
    submitting.value = false 
  }
}

async function handleDraft() { 
  submitting.value = true
  try {
    // Save as draft (status: draft)
    const result = await createMaterial({
      name: formData.name || '未命名草稿',
      description: formData.description,
      type: formData.type,
      category: formData.category || 'uncategorized',
      tags: formData.tags,
      aiGenerated: false
    })
    if (result.success) {
      ElMessage.success('草稿保存成功')
      router.push('/material/index')
    } else {
      ElMessage.error(result.message || '保存草稿失败')
    }
  } catch (e: any) {
    ElMessage.error(e.message || '保存草稿失败')
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  loadCategories()
  loadTags()
})
</script>

<style scoped>
.el-icon--upload { font-size: 48px; color: #999; }
.upload-page { padding: 20px; }
</style>
