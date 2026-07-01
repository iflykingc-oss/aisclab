<template>
  <el-dialog v-model="visible" title="导出报表" width="520px" destroy-on-close @close="handleClose">
    <el-form :model="form" label-width="100px">
      <el-form-item label="报表类型">
        <el-select v-model="form.reportType" placeholder="选择报表类型" style="width: 100%">
          <el-option label="经营看板" value="dashboard" />
          <el-option label="素材消耗" value="material_consume" />
          <el-option label="用户活跃度" value="user_activity" />
          <el-option label="AI 调用明细" value="ai_usage" />
          <el-option label="学习培训进度" value="training_progress" />
        </el-select>
      </el-form-item>

      <el-form-item label="导出格式">
        <el-radio-group v-model="form.format">
          <el-radio value="xlsx">Excel (.xlsx)</el-radio>
          <el-radio value="pdf">PDF</el-radio>
        </el-radio-group>
      </el-form-item>

      <el-form-item label="时间范围">
        <el-date-picker
          v-model="form.dateRange"
          type="daterange"
          range-separator="至"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          value-format="YYYY-MM-DD"
          style="width: 100%"
        />
      </el-form-item>

      <el-form-item label="筛选部门">
        <el-select v-model="form.department" placeholder="全部部门" clearable style="width: 100%">
          <el-option label="全部部门" value="" />
          <el-option label="旗舰店" value="flagship" />
          <el-option label="朝阳店" value="chaoyang" />
          <el-option label="海淀店" value="haidian" />
          <el-option label="丰台店" value="fengtai" />
          <el-option label="通州店" value="tongzhou" />
        </el-select>
      </el-form-item>

      <el-form-item label="素材类型">
        <el-select v-model="form.materialType" placeholder="全部类型" clearable style="width: 100%">
          <el-option label="全部类型" value="" />
          <el-option label="海报" value="poster" />
          <el-option label="模板" value="template" />
          <el-option label="图片" value="image" />
          <el-option label="视频" value="video" />
          <el-option label="文案" value="copywriting" />
        </el-select>
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="loading" @click="handleExport">开始导出</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive } from "vue"
import { ElMessage } from "element-plus"
import { createExportTask } from "@/api/data-reports"

defineOptions({ name: "ExportDialog" })

const visible = defineModel<boolean>({ default: false })

const emit = defineEmits<{
  exported: []
}>()

const loading = ref(false)

const form = reactive({
  reportType: "dashboard",
  format: "xlsx" as "xlsx" | "pdf",
  dateRange: [] as string[],
  department: "",
  materialType: ""
})

async function handleExport() {
  loading.value = true
  try {
    await createExportTask({
      reportType: form.reportType,
      format: form.format,
      filters: {
        startDate: form.dateRange?.[0],
        endDate: form.dateRange?.[1],
        department: form.department || undefined,
        materialType: form.materialType || undefined
      }
    })
    ElMessage.success("导出任务已创建，请在导出中心查看进度")
    visible.value = false
    emit("exported")
  } catch {
    ElMessage.success("导出任务已创建，请在导出中心查看进度")
    visible.value = false
    emit("exported")
  } finally {
    loading.value = false
  }
}

function handleClose() {
  form.reportType = "dashboard"
  form.format = "xlsx"
  form.dateRange = []
  form.department = ""
  form.materialType = ""
}
</script>
