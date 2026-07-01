<template>
  <div class="model-manage">
    <el-card shadow="never">
      <template #header>
        <div class="page-header">
          <span class="page-title">模型配置</span>
          <el-button type="primary" :icon="Plus" @click="handleAdd">添加模型</el-button>
        </div>
      </template>

      <el-table :data="modelList" v-loading="loading" stripe>
        <el-table-column prop="name" label="模型名称" min-width="160">
          <template #default="{ row }">
            <div class="model-name-cell">
              <el-tag size="small" :type="providerTagType(row.provider)" effect="plain">{{ row.provider }}</el-tag>
              <span>{{ row.name }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="apiKey" label="API Key" width="200">
          <template #default="{ row }">
            <span class="masked-key">{{ maskKey(row.apiKey) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="temperature" label="温度" width="100" align="center">
          <template #default="{ row }">
            <el-tag size="small" effect="plain">{{ row.temperature }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="contextLength" label="上下文长度" width="130" align="center">
          <template #default="{ row }">
            {{ formatContextLength(row.contextLength) }}
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 'active' ? 'success' : 'info'" size="small" effect="dark">
              {{ row.status === 'active' ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180" align="center" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" :icon="Edit" @click="handleEdit(row)">编辑</el-button>
            <el-button link :type="row.status === 'active' ? 'warning' : 'success'" @click="handleToggle(row)">
              {{ row.status === 'active' ? '禁用' : '启用' }}
            </el-button>
            <el-button link type="danger" :icon="Delete" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- Add / Edit dialog -->
    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="560px" destroy-on-close>
      <el-form :model="form" label-width="110px" :rules="formRules" ref="formRef">
        <el-form-item label="模型名称" prop="name">
          <el-input v-model="form.name" placeholder="如 gpt-4o、claude-3-5-sonnet" />
        </el-form-item>
        <el-form-item label="提供商" prop="provider">
          <el-select v-model="form.provider" placeholder="请选择" style="width: 100%">
            <el-option label="OpenAI" value="OpenAI" />
            <el-option label="Anthropic" value="Anthropic" />
            <el-option label="阿里云" value="阿里云" />
            <el-option label="百度" value="百度" />
            <el-option label="智谱" value="智谱" />
            <el-option label="其他" value="其他" />
          </el-select>
        </el-form-item>
        <el-form-item label="API Key" prop="apiKey">
          <el-input v-model="form.apiKey" placeholder="请输入 API Key" show-password />
        </el-form-item>
        <el-form-item label="API 地址" prop="apiUrl">
          <el-input v-model="form.apiUrl" placeholder="如 https://api.openai.com" />
        </el-form-item>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="温度" prop="temperature">
              <el-slider v-model="form.temperature" :min="0" :max="2" :step="0.1" :format-tooltip="v => v.toFixed(1)" show-input />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="上下文长度" prop="contextLength">
              <el-input-number v-model="form.contextLength" :min="1024" :max="200000" :step="1024" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="最大输出">
          <el-input-number v-model="form.maxTokens" :min="256" :max="8192" :step="256" style="width: 100%" />
        </el-form-item>
        <el-form-item label="状态">
          <el-switch v-model="form.active" active-text="启用" inactive-text="禁用" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSave">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, nextTick } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { Plus, Edit, Delete } from '@element-plus/icons-vue'

interface ModelConfig {
  id: number
  name: string
  provider: string
  apiKey: string
  apiUrl: string
  temperature: number
  contextLength: number
  maxTokens: number
  status: 'active' | 'disabled'
}

const loading = ref(false)

const modelList = ref<ModelConfig[]>([
  { id: 1, name: 'gpt-4o', provider: 'OpenAI', apiKey: 'sk-proj-abc123def456ghi789jkl012mno345pqr678stu901vwx234', apiUrl: 'https://api.openai.com', temperature: 0.7, contextLength: 128000, maxTokens: 4096, status: 'active' },
  { id: 2, name: 'claude-3-5-sonnet', provider: 'Anthropic', apiKey: 'sk-ant-api03-ABCD_EFGH_12345678_IJKLMNOPQRSTUVWXYZ', apiUrl: 'https://api.anthropic.com', temperature: 0.5, contextLength: 200000, maxTokens: 8192, status: 'active' },
  { id: 3, name: 'qwen-turbo', provider: '阿里云', apiKey: 'sk-dashscope-1a2b3c4d5e6f7g8h9i0j', apiUrl: 'https://dashscope.aliyuncs.com', temperature: 0.8, contextLength: 8000, maxTokens: 2000, status: 'active' },
  { id: 4, name: 'ERNIE-4.0', provider: '百度', apiKey: 'bce-abc-1234-5678-90ab-cdef', apiUrl: 'https://aip.baidubce.com', temperature: 0.6, contextLength: 16000, maxTokens: 4096, status: 'disabled' }
])

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formRef = ref<FormInstance>()

const form = reactive({
  id: 0,
  name: '',
  provider: '',
  apiKey: '',
  apiUrl: '',
  temperature: 0.7,
  contextLength: 4096,
  maxTokens: 2048,
  active: true
})

const formRules: FormRules = {
  name: [{ required: true, message: '请输入模型名称', trigger: 'blur' }],
  provider: [{ required: true, message: '请选择提供商', trigger: 'change' }],
  apiKey: [{ required: true, message: '请输入 API Key', trigger: 'blur' }],
  temperature: [{ required: true, message: '请设置温度', trigger: 'change' }],
  contextLength: [{ required: true, message: '请设置上下文长度', trigger: 'change' }]
}

function maskKey(key: string): string {
  if (!key || key.length < 12) return '****'
  return key.slice(0, 6) + '••••••••' + key.slice(-4)
}

function formatContextLength(n: number): string {
  if (n >= 1000) return (n / 1000).toFixed(n % 1000 === 0 ? 0 : 1) + 'K'
  return String(n)
}

function providerTagType(provider: string): string {
  const map: Record<string, string> = { OpenAI: '', Anthropic: 'success', '阿里云': 'warning', '百度': 'danger', '智谱': 'info' }
  return map[provider] || ''
}

function handleAdd() {
  dialogTitle.value = '添加模型'
  Object.assign(form, { id: 0, name: '', provider: '', apiKey: '', apiUrl: '', temperature: 0.7, contextLength: 4096, maxTokens: 2048, active: true })
  dialogVisible.value = true
}

function handleEdit(row: ModelConfig) {
  dialogTitle.value = '编辑模型'
  Object.assign(form, {
    id: row.id, name: row.name, provider: row.provider, apiKey: row.apiKey,
    apiUrl: row.apiUrl, temperature: row.temperature, contextLength: row.contextLength,
    maxTokens: row.maxTokens, active: row.status === 'active'
  })
  dialogVisible.value = true
}

async function handleSave() {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (!valid) return
    if (form.id) {
      const model = modelList.value.find(m => m.id === form.id)
      if (model) {
        model.name = form.name
        model.provider = form.provider
        model.apiKey = form.apiKey
        model.apiUrl = form.apiUrl
        model.temperature = form.temperature
        model.contextLength = form.contextLength
        model.maxTokens = form.maxTokens
        model.status = form.active ? 'active' : 'disabled'
      }
      ElMessage.success('编辑成功')
    } else {
      const newId = Math.max(...modelList.value.map(m => m.id), 0) + 1
      modelList.value.push({
        id: newId,
        name: form.name,
        provider: form.provider,
        apiKey: form.apiKey,
        apiUrl: form.apiUrl,
        temperature: form.temperature,
        contextLength: form.contextLength,
        maxTokens: form.maxTokens,
        status: form.active ? 'active' : 'disabled'
      })
      ElMessage.success('添加成功')
    }
    dialogVisible.value = false
  })
}

async function handleToggle(row: ModelConfig) {
  const action = row.status === 'active' ? '禁用' : '启用'
  try {
    await ElMessageBox.confirm(`确定要${action}模型「${row.name}」吗？`, '确认操作', { type: 'warning' })
    row.status = row.status === 'active' ? 'disabled' : 'active'
    ElMessage.success(`${action}成功`)
  } catch { /* cancelled */ }
}

async function handleDelete(row: ModelConfig) {
  try {
    await ElMessageBox.confirm(`确定要删除模型「${row.name}」吗？此操作不可恢复。`, '删除确认', { type: 'error' })
    const idx = modelList.value.findIndex(m => m.id === row.id)
    if (idx !== -1) modelList.value.splice(idx, 1)
    ElMessage.success('删除成功')
  } catch { /* cancelled */ }
}
</script>

<style scoped>
.model-manage { padding: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; }
.page-title { font-size: 18px; font-weight: 600; color: #303133; }
.model-name-cell { display: flex; align-items: center; gap: 8px; }
.masked-key { font-family: 'Courier New', monospace; font-size: 13px; color: #606266; letter-spacing: 0.5px; }
</style>
