<template>
  <div class="material-tools-page">
    <el-card class="header-card">
      <div class="page-header">
        <h2>素材工具箱</h2>
        <p class="desc">批量处理素材，支持水印、压缩、格式转换、尺寸调整、元数据编辑</p>
      </div>
    </el-card>

    <el-row :gutter="16" class="tool-grid">
      <el-col v-for="tool in tools" :key="tool.key" :xs="24" :sm="12" :md="8" :lg="6">
        <el-card class="tool-card" shadow="hover" @click="openTool(tool.key)">
          <div class="tool-icon" :style="{ background: tool.color }">
            <el-icon :size="32"><component :is="tool.icon" /></el-icon>
          </div>
          <h3 class="tool-name">{{ tool.name }}</h3>
          <p class="tool-desc">{{ tool.description }}</p>
          <div class="tool-meta">
            <el-tag size="small" type="info">{{ tool.usageCount }} 次使用</el-tag>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- Recent tasks -->
    <el-card class="task-card">
      <template #header>
        <div class="card-header">
          <span>最近任务</span>
          <el-button size="small" @click="refreshTasks">刷新</el-button>
        </div>
      </template>
      <el-table :data="recentTasks" v-loading="tasksLoading" border stripe>
        <el-table-column prop="toolName" label="工具" width="120" />
        <el-table-column prop="materialCount" label="素材数量" width="100" align="center" />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="taskStatusType(row.status)">{{ taskStatusLabel(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="progress" label="进度" width="150">
          <template #default="{ row }">
            <el-progress :percentage="row.progress" :status="row.status === 'failed' ? 'exception' : row.status === 'completed' ? 'success' : undefined" />
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="创建时间" width="160" />
        <el-table-column label="操作" width="120">
          <template #default="{ row }">
            <el-button v-if="row.status === 'completed'" type="primary" size="small" @click="downloadResult(row)">下载</el-button>
            <el-button v-if="row.status === 'failed'" type="warning" size="small" @click="retryTask(row)">重试</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- Watermark Dialog -->
    <el-dialog v-model="watermarkVisible" title="批量水印" width="550px" destroy-on-close>
      <el-form :model="watermarkForm" label-width="100px">
        <el-form-item label="选择素材">
          <el-button size="small" @click="selectMaterials('watermark')">选择素材 ({{ watermarkForm.materialIds.length }})</el-button>
        </el-form-item>
        <el-form-item label="水印文字">
          <el-input name="field" v-model="watermarkForm.text" placeholder="请输入水印文字" />
        </el-form-item>
        <el-form-item label="位置">
          <el-select name="position" v-model="watermarkForm.position" style="width: 100%">
            <el-option label="左上角" value="top-left" />
            <el-option label="右上角" value="top-right" />
            <el-option label="左下角" value="bottom-left" />
            <el-option label="右下角" value="bottom-right" />
            <el-option label="居中" value="center" />
          </el-select>
        </el-form-item>
        <el-form-item label="透明度">
          <el-slider v-model="watermarkForm.opacity" :min="10" :max="100" :step="5" show-input />
        </el-form-item>
        <el-form-item label="字号">
          <el-input name="field"-number v-model="watermarkForm.fontSize" :min="12" :max="72" />
        </el-form-item>
        <el-form-item label="颜色">
          <el-color-picker v-model="watermarkForm.color" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="watermarkVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitWatermark">执行</el-button>
      </template>
    </el-dialog>

    <!-- Resize Dialog -->
    <el-dialog v-model="resizeVisible" title="批量调整尺寸" width="500px" destroy-on-close>
      <el-form :model="resizeForm" label-width="100px">
        <el-form-item label="选择素材">
          <el-button size="small" @click="selectMaterials('resize')">选择素材 ({{ resizeForm.materialIds.length }})</el-button>
        </el-form-item>
        <el-form-item label="目标宽度">
          <el-input name="field"-number v-model="resizeForm.width" :min="1" :max="10000" /> px
        </el-form-item>
        <el-form-item label="目标高度">
          <el-input name="field"-number v-model="resizeForm.height" :min="1" :max="10000" /> px
        </el-form-item>
        <el-form-item label="保持比例">
          <el-switch v-model="resizeForm.maintainAspectRatio" />
        </el-form-item>
        <el-form-item label="适配方式">
          <el-radio-group v-model="resizeForm.fit">
            <el-radio value="cover">覆盖</el-radio>
            <el-radio value="contain">包含</el-radio>
            <el-radio value="fill">拉伸</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="resizeVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitResize">执行</el-button>
      </template>
    </el-dialog>

    <!-- Compress Dialog -->
    <el-dialog v-model="compressVisible" title="批量压缩" width="500px" destroy-on-close>
      <el-form :model="compressForm" label-width="100px">
        <el-form-item label="选择素材">
          <el-button size="small" @click="selectMaterials('compress')">选择素材 ({{ compressForm.materialIds.length }})</el-button>
        </el-form-item>
        <el-form-item label="压缩质量">
          <el-slider v-model="compressForm.quality" :min="10" :max="100" :step="5" show-input />
          <div class="form-tip">质量越低，文件越小</div>
        </el-form-item>
        <el-form-item label="输出格式">
          <el-select name="format" v-model="compressForm.format" style="width: 100%">
            <el-option label="保持原格式" value="" />
            <el-option label="JPG" value="jpg" />
            <el-option label="PNG" value="png" />
            <el-option label="WebP" value="webp" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="compressVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitCompress">执行</el-button>
      </template>
    </el-dialog>

    <!-- Convert Dialog -->
    <el-dialog v-model="convertVisible" title="批量格式转换" width="500px" destroy-on-close>
      <el-form :model="convertForm" label-width="100px">
        <el-form-item label="选择素材">
          <el-button size="small" @click="selectMaterials('convert')">选择素材 ({{ convertForm.materialIds.length }})</el-button>
        </el-form-item>
        <el-form-item label="目标格式">
          <el-radio-group v-model="convertForm.targetFormat">
            <el-radio-button value="jpg">JPG</el-radio-button>
            <el-radio-button value="png">PNG</el-radio-button>
            <el-radio-button value="webp">WebP</el-radio-button>
            <el-radio-button value="pdf">PDF</el-radio-button>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="convertVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitConvert">执行</el-button>
      </template>
    </el-dialog>

    <!-- Metadata Dialog -->
    <el-dialog v-model="metadataVisible" title="批量编辑元数据" width="550px" destroy-on-close>
      <el-form :model="metadataForm" label-width="100px">
        <el-form-item label="选择素材">
          <el-button size="small" @click="selectMaterials('metadata')">选择素材 ({{ metadataForm.materialIds.length }})</el-button>
        </el-form-item>
        <el-form-item label="标题">
          <el-input name="field" v-model="metadataForm.title" placeholder="留空则不修改" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input name="field" v-model="metadataForm.description" type="textarea" :rows="3" placeholder="留空则不修改" />
        </el-form-item>
        <el-form-item label="标签">
          <el-select name="tags" v-model="metadataForm.tags" multiple filterable allow-create placeholder="输入标签后回车" style="width: 100%">
            <el-option v-for="tag in availableTags" :key="tag" :label="tag" :value="tag" />
          </el-select>
        </el-form-item>
        <el-form-item label="分类">
          <el-select name="category" v-model="metadataForm.category" clearable placeholder="留空则不修改" style="width: 100%">
            <el-option v-for="cat in categories" :key="cat.id" :label="cat.name" :value="cat.id" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="metadataVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitMetadata">执行</el-button>
      </template>
    </el-dialog>

    <!-- Material Selector Dialog -->
    <el-dialog v-model="selectorVisible" title="选择素材" width="800px" destroy-on-close>
      <div class="selector-toolbar">
        <el-input name="field" v-model="selectorKeyword" placeholder="搜索素材" clearable style="width: 300px" @input="searchMaterials">
          <template #prefix><el-icon><Search /></el-icon></template>
        </el-input>
        <el-button type="primary" size="small" @click="selectAll">全选</el-button>
        <el-button size="small" @click="deselectAll">清空</el-button>
      </div>
      <el-table :data="selectorMaterials" v-loading="selectorLoading" border @selection-change="handleSelectionChange" max-height="400">
        <el-table-column type="selection" width="55" />
        <el-table-column prop="title" label="素材名称" min-width="200" />
        <el-table-column prop="type" label="类型" width="100" />
        <el-table-column prop="size" label="大小" width="100" />
      </el-table>
      <template #footer>
        <span class="selector-count">已选 {{ selectedMaterialIds.length }} 项</span>
        <el-button @click="selectorVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmSelection">确认</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from "vue"
import { ElMessage } from "element-plus"
import { Search, Brush, Crop, Document, Picture, Edit } from "@element-plus/icons-vue"
import {
  batchWatermark,
  batchResize,
  batchCompress,
  batchConvert,
  batchEditMetadata,
  getToolUsageStats,
  getBatchTaskStatus
} from "@/api/material-tools"
import { getMaterialList } from "@/api/material"
import { listTags } from "@/api/tag"
import { getCategoryList } from "@/api/category"
import { safeTagType } from "@/utils/tag"

interface ToolItem {
  key: string
  name: string
  description: string
  icon: any
  color: string
  usageCount: number
}

interface TaskItem {
  id: string
  toolName: string
  materialCount: number
  status: "pending" | "processing" | "completed" | "failed"
  progress: number
  createTime: string
  resultUrl?: string
}

const tools = ref<ToolItem[]>([
  { key: "watermark", name: "批量水印", description: "为素材批量添加文字水印，保护版权", icon: Brush, color: "#409eff", usageCount: 0 },
  { key: "resize", name: "尺寸调整", description: "批量调整素材尺寸，支持等比缩放", icon: Crop, color: "#67c23a", usageCount: 0 },
  { key: "compress", name: "智能压缩", description: "批量压缩素材文件大小，节省存储空间", icon: Document, color: "#e6a23c", usageCount: 0 },
  { key: "convert", name: "格式转换", description: "批量转换素材格式（JPG/PNG/WebP/PDF）", icon: Picture, color: "#f56c6c", usageCount: 0 },
  { key: "metadata", name: "元数据编辑", description: "批量编辑素材标题、描述、标签、分类", icon: Edit, color: "#909399", usageCount: 0 }
])

const recentTasks = ref<TaskItem[]>([])
const tasksLoading = ref(false)
const submitting = ref(false)

// Dialog visibility
const watermarkVisible = ref(false)
const resizeVisible = ref(false)
const compressVisible = ref(false)
const convertVisible = ref(false)
const metadataVisible = ref(false)
const selectorVisible = ref(false)

// Current tool for material selector
const currentTool = ref("")

// Material selector
const selectorKeyword = ref("")
const selectorLoading = ref(false)
const selectorMaterials = ref<any[]>([])
const selectedMaterialIds = ref<string[]>([])

// Available tags and categories
const availableTags = ref<string[]>([])
const categories = ref<{ id: string; name: string }[]>([])

// Forms
const watermarkForm = reactive({
  materialIds: [] as string[],
  text: "",
  position: "bottom-right" as const,
  opacity: 50,
  fontSize: 24,
  color: "#ffffff"
})

const resizeForm = reactive({
  materialIds: [] as string[],
  width: 800,
  height: 600,
  maintainAspectRatio: true,
  fit: "cover" as const
})

const compressForm = reactive({
  materialIds: [] as string[],
  quality: 80,
  format: ""
})

const convertForm = reactive({
  materialIds: [] as string[],
  targetFormat: "jpg" as const
})

const metadataForm = reactive({
  materialIds: [] as string[],
  title: "",
  description: "",
  tags: [] as string[],
  category: ""
})

const openTool = (key: string) => {
  switch (key) {
    case "watermark":
      watermarkVisible.value = true
      break
    case "resize":
      resizeVisible.value = true
      break
    case "compress":
      compressVisible.value = true
      break
    case "convert":
      convertVisible.value = true
      break
    case "metadata":
      metadataVisible.value = true
      break
  }
}

const selectMaterials = (tool: string) => {
  currentTool.value = tool
  selectorVisible.value = true
  loadMaterials()
}

const loadMaterials = async () => {
  selectorLoading.value = true
  try {
    const res = await getMaterialList({ keyword: selectorKeyword.value, page: 1, pageSize: 200 })
    const data = (res as any)?.data || (res as any)?.list || res || []
    selectorMaterials.value = Array.isArray(data) ? data.map((m: any) => ({
      id: m._id || m.id,
      title: m.title || m.name,
      type: m.type || m.fileType || "-",
      size: m.size ? `${(m.size / 1024).toFixed(1)} KB` : "-"
    })) : []
  } catch {
    selectorMaterials.value = []
  } finally {
    selectorLoading.value = false
  }
}

const searchMaterials = () => {
  loadMaterials()
}

const handleSelectionChange = (rows: any[]) => {
  selectedMaterialIds.value = rows.map(r => r.id)
}

const selectAll = () => {
  selectedMaterialIds.value = selectorMaterials.value.map(m => m.id)
}

const deselectAll = () => {
  selectedMaterialIds.value = []
}

const confirmSelection = () => {
  const ids = [...selectedMaterialIds.value]
  switch (currentTool.value) {
    case "watermark":
      watermarkForm.materialIds = ids
      break
    case "resize":
      resizeForm.materialIds = ids
      break
    case "compress":
      compressForm.materialIds = ids
      break
    case "convert":
      convertForm.materialIds = ids
      break
    case "metadata":
      metadataForm.materialIds = ids
      break
  }
  selectorVisible.value = false
  ElMessage.success(`已选择 ${ids.length} 个素材`)
}

const submitWatermark = async () => {
  if (watermarkForm.materialIds.length === 0) return ElMessage.warning("请选择素材")
  if (!watermarkForm.text) return ElMessage.warning("请输入水印文字")
  submitting.value = true
  try {
    await batchWatermark(watermarkForm.materialIds, {
      text: watermarkForm.text,
      position: watermarkForm.position,
      opacity: watermarkForm.opacity / 100,
      fontSize: watermarkForm.fontSize,
      color: watermarkForm.color
    })
    ElMessage.success("水印任务已提交")
    watermarkVisible.value = false
    refreshTasks()
  } catch {
    ElMessage.error("提交失败")
  } finally {
    submitting.value = false
  }
}

const submitResize = async () => {
  if (resizeForm.materialIds.length === 0) return ElMessage.warning("请选择素材")
  submitting.value = true
  try {
    await batchResize(resizeForm.materialIds, {
      width: resizeForm.width,
      height: resizeForm.height,
      maintainAspectRatio: resizeForm.maintainAspectRatio,
      fit: resizeForm.fit
    })
    ElMessage.success("尺寸调整任务已提交")
    resizeVisible.value = false
    refreshTasks()
  } catch {
    ElMessage.error("提交失败")
  } finally {
    submitting.value = false
  }
}

const submitCompress = async () => {
  if (compressForm.materialIds.length === 0) return ElMessage.warning("请选择素材")
  submitting.value = true
  try {
    await batchCompress(compressForm.materialIds, {
      quality: compressForm.quality,
      format: (compressForm.format || undefined) as "jpg" | "png" | "webp" | undefined
    })
    ElMessage.success("压缩任务已提交")
    compressVisible.value = false
    refreshTasks()
  } catch {
    ElMessage.error("提交失败")
  } finally {
    submitting.value = false
  }
}

const submitConvert = async () => {
  if (convertForm.materialIds.length === 0) return ElMessage.warning("请选择素材")
  submitting.value = true
  try {
    await batchConvert(convertForm.materialIds, {
      targetFormat: convertForm.targetFormat
    })
    ElMessage.success("格式转换任务已提交")
    convertVisible.value = false
    refreshTasks()
  } catch {
    ElMessage.error("提交失败")
  } finally {
    submitting.value = false
  }
}

const submitMetadata = async () => {
  if (metadataForm.materialIds.length === 0) return ElMessage.warning("请选择素材")
  submitting.value = true
  try {
    await batchEditMetadata(metadataForm.materialIds, {
      title: metadataForm.title || undefined,
      description: metadataForm.description || undefined,
      tags: metadataForm.tags.length > 0 ? metadataForm.tags : undefined,
      category: metadataForm.category || undefined
    })
    ElMessage.success("元数据编辑任务已提交")
    metadataVisible.value = false
    refreshTasks()
  } catch {
    ElMessage.error("提交失败")
  } finally {
    submitting.value = false
  }
}

const refreshTasks = async () => {
  tasksLoading.value = true
  try {
    const res = await getToolUsageStats()
    const data = (res as any)?.tasks || (res as any)?.data?.tasks || []
    recentTasks.value = Array.isArray(data) ? data : []
  } catch {
    recentTasks.value = []
  } finally {
    tasksLoading.value = false
  }
}

const downloadResult = (task: TaskItem) => {
  if (task.resultUrl) {
    window.open(task.resultUrl, "_blank")
  } else {
    ElMessage.info("结果文件暂不可用")
  }
}

const retryTask = async (task: TaskItem) => {
  try {
    await getBatchTaskStatus(task.id)
    ElMessage.info("任务重试中...")
    refreshTasks()
  } catch {
    ElMessage.error("重试失败")
  }
}

const taskStatusType = (status: string) => {
  const map: Record<string, string> = { pending: "info", processing: "warning", completed: "success", failed: "danger" }
  return safeTagType(map[status])
}

const taskStatusLabel = (status: string) => {
  const map: Record<string, string> = { pending: "等待中", processing: "处理中", completed: "已完成", failed: "失败" }
  return map[status] || status
}

const loadToolStats = async () => {
  try {
    const res = await getToolUsageStats()
    const stats = (res as any)?.stats || (res as any)?.data?.stats || {}
    tools.value.forEach(t => {
      if (stats[t.key]) t.usageCount = stats[t.key]
    })
  } catch {
    // use defaults
  }
}

const loadTagsAndCategories = async () => {
  try {
    const [tagsRes, catsRes] = await Promise.all([listTags(), getCategoryList({})])
    const tags = (tagsRes as any)?.data || (tagsRes as any)?.list || tagsRes || []
    availableTags.value = Array.isArray(tags) ? tags.map((t: any) => t.name || t) : []
    const cats = (catsRes as any)?.data || (catsRes as any)?.list || catsRes || []
    categories.value = Array.isArray(cats) ? cats.map((c: any) => ({ id: c._id || c.id, name: c.name })) : []
  } catch {
    // use defaults
  }
}

onMounted(() => {
  loadToolStats()
  refreshTasks()
  loadTagsAndCategories()
})
</script>

<style scoped>
.material-tools-page {
  padding: 16px;
}
.header-card {
  margin-bottom: 16px;
}
.page-header h2 {
  margin: 0 0 8px;
  font-size: 20px;
}
.desc {
  margin: 0;
  color: #909399;
  font-size: 14px;
}
.tool-grid {
  margin-bottom: 16px;
}
.tool-card {
  margin-bottom: 16px;
  cursor: pointer;
  transition: transform 0.2s;
  text-align: center;
}
.tool-card:hover {
  transform: translateY(-4px);
}
.tool-icon {
  width: 64px;
  height: 64px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 12px;
  color: #fff;
}
.tool-name {
  margin: 0 0 8px;
  font-size: 16px;
  font-weight: 600;
}
.tool-desc {
  margin: 0 0 12px;
  color: #909399;
  font-size: 13px;
  min-height: 36px;
}
.tool-meta {
  display: flex;
  justify-content: center;
}
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.selector-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}
.selector-count {
  margin-right: 16px;
  color: #606266;
}
.form-tip {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}
</style>
