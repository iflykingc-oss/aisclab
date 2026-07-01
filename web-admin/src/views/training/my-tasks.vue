<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { ElMessage } from "element-plus";
import {
  getUserAssignments,
  updateProgress,
  type AssignmentWithProgress
} from "@/api/trainingAssignment";
import ProgressCard from "@/components/training/ProgressCard.vue";

defineOptions({ name: "TrainingMyTasks" });

const loading = ref(false);
const tasks = ref<AssignmentWithProgress[]>([]);
const activeTab = ref("all");
const activeTask = ref<AssignmentWithProgress | null>(null);
const showLearn = ref(false);
const learnProgress = ref(0);
const saving = ref(false);

const statusTabs = [
  { label: "全部", value: "all" },
  { label: "待学习", value: "pending" },
  { label: "进行中", value: "in_progress" },
  { label: "已完成", value: "completed" }
];

const filteredTasks = computed(() => {
  if (activeTab.value === "all") return tasks.value;
  if (activeTab.value === "pending") return tasks.value.filter(t => !t.start_time && !t.completed);
  if (activeTab.value === "in_progress") return tasks.value.filter(t => t.start_time && !t.completed);
  if (activeTab.value === "completed") return tasks.value.filter(t => t.completed);
  return tasks.value;
});

const stats = computed(() => {
  const total = tasks.value.length;
  const completed = tasks.value.filter(t => t.completed).length;
  const overdue = tasks.value.filter(t => t.deadline && t.deadline < Date.now() && !t.completed).length;
  return { total, completed, overdue };
});

async function fetchData() {
  loading.value = true;
  try {
    const res = await getUserAssignments();
    tasks.value = res?.items || [];
  } catch (e: any) {
    ElMessage.error(e?.message || "加载失败");
  } finally {
    loading.value = false;
  }
}

function startLearning(task: AssignmentWithProgress) {
  activeTask.value = task;
  learnProgress.value = task.progress || 0;
  showLearn.value = true;
}

async function handleSaveProgress() {
  if (!activeTask.value) return;
  saving.value = true;
  try {
    await updateProgress({
      assignment_id: activeTask.value._id,
      progress: learnProgress.value,
      completed: learnProgress.value >= 100
    });
    ElMessage.success(learnProgress.value >= 100 ? "恭喜完成学习！" : "进度已保存");
    showLearn.value = false;
    fetchData();
  } catch (e: any) {
    ElMessage.error(e?.message || "保存失败");
  } finally {
    saving.value = false;
  }
}

async function markComplete(task: AssignmentWithProgress) {
  try {
    await updateProgress({
      assignment_id: task._id,
      progress: 100,
      completed: true
    });
    ElMessage.success("已标记为完成");
    fetchData();
  } catch (e: any) {
    ElMessage.error(e?.message || "操作失败");
  }
}

onMounted(fetchData);
</script>

<template>
  <div class="my-tasks-page" v-loading="loading">
    <!-- Stats -->
    <el-row :gutter="16" class="stats-row">
      <el-col :span="8">
        <el-card shadow="hover" class="stat-card stat-card--blue">
          <div class="stat-value">{{ stats.total }}</div>
          <div class="stat-label">总任务数</div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card shadow="hover" class="stat-card stat-card--green">
          <div class="stat-value">{{ stats.completed }}</div>
          <div class="stat-label">已完成</div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card shadow="hover" class="stat-card stat-card--red">
          <div class="stat-value">{{ stats.overdue }}</div>
          <div class="stat-label">已过期</div>
        </el-card>
      </el-col>
    </el-row>

    <!-- Task List -->
    <el-card class="task-card">
      <template #header>
        <div class="card-header">
          <span class="card-title">我的培训任务</span>
          <el-button type="primary" size="small" @click="fetchData" :loading="loading">刷新</el-button>
        </div>
      </template>

      <el-tabs v-model="activeTab" class="status-tabs">
        <el-tab-pane v-for="tab in statusTabs" :key="tab.value" :label="tab.label" :name="tab.value" />
      </el-tabs>

      <div v-if="filteredTasks.length > 0" class="task-grid">
        <div v-for="task in filteredTasks" :key="task._id" class="task-item">
          <ProgressCard
            :title="task.title"
            :progress="task.progress"
            :deadline="task.deadline"
            :priority="task.priority"
            :status="task.completed ? 'completed' : 'active'"
          />
          <p v-if="task.description" class="task-desc">{{ task.description }}</p>
          <div class="task-actions">
            <el-button
              v-if="!task.completed"
              type="primary"
              size="small"
              @click="startLearning(task)"
            >
              {{ task.progress > 0 ? "继续学习" : "开始学习" }}
            </el-button>
            <el-button
              v-if="!task.completed && task.progress > 0"
              type="success"
              size="small"
              plain
              @click="markComplete(task)"
            >
              标记完成
            </el-button>
            <el-tag v-if="task.completed" type="success" size="small">已完成</el-tag>
            <span v-if="task.score != null" class="task-score">得分: {{ task.score }}</span>
          </div>
        </div>
      </div>

      <el-empty v-else description="暂无培训任务" />
    </el-card>

    <!-- Learning Dialog -->
    <el-dialog v-model="showLearn" title="学习进度" width="500px" destroy-on-close>
      <div v-if="activeTask" class="learn-content">
        <h3>{{ activeTask.title }}</h3>
        <p v-if="activeTask.description" class="learn-desc">{{ activeTask.description }}</p>

        <div class="progress-section">
          <span class="progress-label">学习进度: {{ learnProgress }}%</span>
          <el-slider v-model="learnProgress" :min="0" :max="100" :step="5" show-stops />
        </div>

        <div class="learn-hint">
          <p>请完成课程学习后，拖动进度条更新进度。</p>
          <p>进度达到 100% 时将自动标记为完成。</p>
        </div>
      </div>

      <template #footer>
        <el-button @click="showLearn = false">关闭</el-button>
        <el-button type="primary" :loading="saving" @click="handleSaveProgress">
          保存进度
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped lang="scss">
.my-tasks-page {
  padding: 20px;
}

.stats-row {
  margin-bottom: 20px;
}

.stat-card {
  text-align: center;
  border-radius: 12px;
  border: none;

  .stat-value {
    font-size: 32px;
    font-weight: bold;
    color: #1d2a3a;
  }

  .stat-label {
    color: #909399;
    font-size: 13px;
    margin-top: 4px;
  }
}

.stat-card--blue {
  background: linear-gradient(135deg, #e6f0ff 0%, #f0f7ff 100%);
}

.stat-card--green {
  background: linear-gradient(135deg, #f6ffed 0%, #f0fff7 100%);
}

.stat-card--red {
  background: linear-gradient(135deg, #fff1f0 0%, #fff5f5 100%);
}

.task-card {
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

.status-tabs {
  margin-bottom: 16px;
}

.task-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 16px;
}

.task-item {
  .task-desc {
    margin: 8px 0;
    font-size: 13px;
    color: #909399;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .task-actions {
    display: flex;
    gap: 8px;
    align-items: center;
    margin-top: 8px;
  }

  .task-score {
    font-size: 13px;
    color: #67c23a;
    font-weight: 500;
  }
}

.learn-content {
  h3 {
    margin: 0 0 8px;
    font-size: 18px;
    color: #303133;
  }

  .learn-desc {
    color: #909399;
    font-size: 14px;
    margin-bottom: 20px;
  }

  .progress-section {
    margin: 20px 0;

    .progress-label {
      display: block;
      margin-bottom: 8px;
      font-size: 14px;
      color: #606266;
      font-weight: 500;
    }
  }

  .learn-hint {
    background: #f5f7fa;
    border-radius: 8px;
    padding: 12px 16px;

    p {
      margin: 0;
      font-size: 13px;
      color: #909399;
      line-height: 1.8;
    }
  }
}
</style>
