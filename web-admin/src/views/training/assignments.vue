<script setup lang="ts">
import { ref, reactive, onMounted } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import {
  createAssignment,
  getAllAssignments,
  deleteAssignment,
  type TrainingAssignment
} from "@/api/trainingAssignment";
import ReminderDialog from "@/components/training/ReminderDialog.vue";

defineOptions({ name: "TrainingAssignments" });

const loading = ref(false);
const assignments = ref<TrainingAssignment[]>([]);
const total = ref(0);
const page = ref(1);
const pageSize = ref(20);
const statusFilter = ref("all");

// Create dialog
const showCreate = ref(false);
const createLoading = ref(false);
const form = reactive({
  title: "",
  description: "",
  course_id: "",
  target_user_ids: [] as string[],
  deadline: "",
  priority: "normal" as "urgent" | "normal" | "low"
});

// Reminder dialog
const showReminder = ref(false);
const reminderAssignment = ref<TrainingAssignment | null>(null);

const priorityOptions = [
  { label: "紧急", value: "urgent" },
  { label: "普通", value: "normal" },
  { label: "低优先级", value: "low" }
];

const statusOptions = [
  { label: "全部", value: "all" },
  { label: "进行中", value: "active" },
  { label: "已完成", value: "completed" },
  { label: "已过期", value: "expired" }
];

const priorityMap: Record<string, { label: string; type: "danger" | "warning" | "info" }> = {
  urgent: { label: "紧急", type: "danger" },
  normal: { label: "普通", type: "warning" },
  low: { label: "低", type: "info" }
};

function formatTime(ts: number) {
  if (!ts) return "-";
  return new Date(ts).toLocaleDateString("zh-CN");
}

async function fetchData() {
  loading.value = true;
  try {
    const res = await getAllAssignments({
      page: page.value,
      pageSize: pageSize.value,
      status: statusFilter.value
    });
    assignments.value = res?.items || [];
    total.value = res?.total || 0;
  } catch (e: any) {
    ElMessage.error(e?.message || "加载失败");
  } finally {
    loading.value = false;
  }
}

function resetForm() {
  form.title = "";
  form.description = "";
  form.course_id = "";
  form.target_user_ids = [];
  form.deadline = "";
  form.priority = "normal";
}

function openCreate() {
  resetForm();
  showCreate.value = true;
}

async function handleCreate() {
  if (!form.title.trim()) {
    ElMessage.warning("请输入任务标题");
    return;
  }
  if (form.target_user_ids.length === 0) {
    ElMessage.warning("请选择目标员工");
    return;
  }

  createLoading.value = true;
  try {
    await createAssignment({
      title: form.title,
      description: form.description,
      course_id: form.course_id,
      target_user_ids: form.target_user_ids,
      deadline: form.deadline ? new Date(form.deadline).getTime() : undefined,
      priority: form.priority
    });
    ElMessage.success("创建成功");
    showCreate.value = false;
    fetchData();
  } catch (e: any) {
    ElMessage.error(e?.message || "创建失败");
  } finally {
    createLoading.value = false;
  }
}

async function handleDelete(row: TrainingAssignment) {
  try {
    await ElMessageBox.confirm(`确定删除任务「${row.title}」？`, "确认删除", {
      confirmButtonText: "删除",
      cancelButtonText: "取消",
      type: "warning"
    });
    await deleteAssignment(row._id);
    ElMessage.success("已删除");
    fetchData();
  } catch (e: any) {
    if (e !== "cancel") ElMessage.error(e?.message || "删除失败");
  }
}

function openReminder(row: TrainingAssignment) {
  reminderAssignment.value = row;
  showReminder.value = true;
}

function handlePageChange(p: number) {
  page.value = p;
  fetchData();
}

onMounted(fetchData);
</script>

<template>
  <div class="assignments-page" v-loading="loading">
    <el-card class="main-card">
      <template #header>
        <div class="card-header">
          <span class="card-title">培训任务管理</span>
          <div class="header-actions">
            <el-select name="statusFilter" v-model="statusFilter" style="width: 120px; margin-right: 8px" @change="fetchData">
              <el-option v-for="opt in statusOptions" :key="opt.value" :label="opt.label" :value="opt.value" />
            </el-select>
            <el-button type="primary" @click="openCreate">
              创建任务
            </el-button>
          </div>
        </div>
      </template>

      <el-table :data="assignments" stripe style="width: 100%">
        <el-table-column prop="title" label="任务名称" min-width="180" />
        <el-table-column label="优先级" width="100">
          <template #default="{ row }">
            <el-tag v-if="priorityMap[row.priority]" :type="priorityMap[row.priority].type" size="small">
              {{ priorityMap[row.priority].label }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="目标人数" width="100" align="center">
          <template #default="{ row }">
            {{ row.target_user_ids?.length || 0 }}
          </template>
        </el-table-column>
        <el-table-column label="截止日期" width="120">
          <template #default="{ row }">
            {{ formatTime(row.deadline) }}
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 'active' ? 'success' : 'info'" size="small">
              {{ row.status === "active" ? "进行中" : row.status === "completed" ? "已完成" : "已过期" }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="创建时间" width="120">
          <template #default="{ row }">
            {{ formatTime(row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="openReminder(row)">
              催办
            </el-button>
            <el-button link type="danger" size="small" @click="handleDelete(row)">
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-wrap" v-if="total > pageSize">
        <el-pagination
          background
          layout="prev, pager, next"
          :total="total"
          :page-size="pageSize"
          :current-page="page"
          @current-change="handlePageChange"
        />
      </div>
    </el-card>

    <!-- Create Dialog -->
    <el-dialog v-model="showCreate" title="创建培训任务" width="560px" destroy-on-close>
      <el-form :model="form" label-width="90px">
        <el-form-item label="任务标题" required>
          <el-input name="field" v-model="form.title" placeholder="请输入培训任务标题" />
        </el-form-item>
        <el-form-item label="任务描述">
          <el-input name="field" v-model="form.description" type="textarea" :rows="3" placeholder="任务描述（可选）" />
        </el-form-item>
        <el-form-item label="关联课程ID">
          <el-input name="field" v-model="form.course_id" placeholder="课程ID（可选）" />
        </el-form-item>
        <el-form-item label="目标员工" required>
          <el-select name="target_user_ids"
            v-model="form.target_user_ids"
            multiple
            filterable
            allow-create
            default-first-option
            placeholder="输入员工ID并回车"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="截止日期">
          <el-date-picker
            v-model="form.deadline"
            type="date"
            placeholder="选择截止日期"
            format="YYYY-MM-DD"
            value-format="YYYY-MM-DD"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="优先级">
          <el-radio-group v-model="form.priority">
            <el-radio-button v-for="opt in priorityOptions" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </el-radio-button>
          </el-radio-group>
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="showCreate = false">取消</el-button>
        <el-button type="primary" :loading="createLoading" @click="handleCreate">创建</el-button>
      </template>
    </el-dialog>

    <!-- Reminder Dialog -->
    <ReminderDialog
      v-if="reminderAssignment"
      v-model:visible="showReminder"
      :assignment-id="reminderAssignment._id"
      :assignment-title="reminderAssignment.title"
      :uncompleted-user-ids="reminderAssignment.target_user_ids"
    />
  </div>
</template>

<style scoped lang="scss">
.assignments-page {
  padding: 20px;
}

.main-card {
  border-radius: 12px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-title {
  font-size: 16px;
  font-weight: 600;
}

.header-actions {
  display: flex;
  align-items: center;
}

.pagination-wrap {
  display: flex;
  justify-content: center;
  margin-top: 16px;
}
</style>
