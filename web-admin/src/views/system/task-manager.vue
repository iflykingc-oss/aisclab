<script setup lang="ts">
defineOptions({ name: "TaskManager" });
import { ref, onMounted } from "vue";
import { listTasks, controlTask } from "@/api/sys-config";
import type { ScheduledTask } from "@/api/sys-config";
import { ElMessage, ElMessageBox } from "element-plus";

const loading = ref(false);
const tasks = ref<ScheduledTask[]>([]);
const total = ref(0);
const page = ref(1);
const pageSize = ref(20);

async function loadTasks() {
  loading.value = true;
  try {
    const res: any = await listTasks({ skip: (page.value - 1) * pageSize.value, limit: pageSize.value });
    if (res && res.list) {
      tasks.value = res.list;
      total.value = res.total || res.list.length;
    } else {
      tasks.value = [];
      total.value = 0;
    }
  } catch (e: any) {
    ElMessage.error("加载任务列表失败: " + e.message);
  } finally {
    loading.value = false;
  }
}

async function handleControl(task: ScheduledTask, action: "start" | "stop" | "run") {
  const labels: Record<string, string> = { start: "启动", stop: "暂停", run: "立即执行" };
  try {
    await ElMessageBox.confirm(`确认${labels[action]}任务「${task.name}」？`, "操作确认", { type: "warning" });
    await controlTask(task._id, action);
    ElMessage.success(`任务已${labels[action]}`);
    loadTasks();
  } catch (e: any) {
    if (e !== "cancel" && e?.message) ElMessage.error("操作失败: " + e.message);
  }
}

function statusType(status: string) {
  if (status === "running") return "success";
  if (status === "paused") return "warning";
  if (status === "failed") return "danger";
  return "info";
}

function statusLabel(status: string) {
  if (status === "running") return "运行中";
  if (status === "paused") return "已暂停";
  if (status === "failed") return "失败";
  return status;
}

function formatTime(t?: string) {
  if (!t) return "-";
  return new Date(t).toLocaleString("zh-CN");
}

onMounted(loadTasks);
</script>

<template>
  <div class="p-4">
    <el-card shadow="never">
      <template #header>
        <div class="flex items-center justify-between">
          <span class="font-medium">定时任务管理</span>
          <el-button size="small" @click="loadTasks">刷新</el-button>
        </div>
      </template>

      <el-table :data="tasks" v-loading="loading" stripe>
        <el-table-column prop="name" label="任务名称" min-width="160" />
        <el-table-column prop="description" label="描述" min-width="200" show-overflow-tooltip />
        <el-table-column prop="cron" label="Cron 表达式" width="140" />
        <el-table-column prop="status" label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="statusType(row.status)" size="small">{{ statusLabel(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="last_run_at" label="上次执行" width="180">
          <template #default="{ row }">{{ formatTime(row.last_run_at) }}</template>
        </el-table-column>
        <el-table-column prop="next_run_at" label="下次执行" width="180">
          <template #default="{ row }">{{ formatTime(row.next_run_at) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="220" align="center" fixed="right">
          <template #default="{ row }">
            <el-button-group size="small">
              <el-button v-if="row.status !== 'running'" type="success" @click="handleControl(row, 'start')">启动</el-button>
              <el-button v-if="row.status === 'running'" type="warning" @click="handleControl(row, 'stop')">暂停</el-button>
              <el-button type="primary" @click="handleControl(row, 'run')">立即执行</el-button>
            </el-button-group>
          </template>
        </el-table-column>
      </el-table>

      <div class="mt-4 flex justify-end">
        <el-pagination
          v-model:current-page="page"
          v-model:page-size="pageSize"
          :total="total"
          :page-sizes="[10, 20, 50]"
          layout="total, sizes, prev, pager, next"
          @current-change="loadTasks"
          @size-change="page = 1; loadTasks()"
        />
      </div>
    </el-card>
  </div>
</template>
