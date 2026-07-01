<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick } from "vue";
import { ElMessage } from "element-plus";
import * as echarts from "echarts";
import {
  getTrainingStats,
  sendReminder,
  type AssignmentStatItem,
  type TrainingStats as TStats
} from "@/api/trainingAssignment";

defineOptions({ name: "TrainingStats" });

const loading = ref(false);
const stats = ref<TStats | null>(null);
const reminderLoading = ref<string | null>(null);
const overallChartRef = ref<HTMLDivElement>();
const barChartRef = ref<HTMLDivElement>();

let overallChart: echarts.ECharts | null = null;
let barChart: echarts.ECharts | null = null;

function renderCharts(data: TStats) {
  // Overall pie chart
  if (overallChartRef.value) {
    overallChart = echarts.init(overallChartRef.value);
    overallChart.setOption({
      tooltip: { trigger: "item" },
      legend: { bottom: 0 },
      series: [
        {
          type: "pie",
          radius: ["40%", "70%"],
          avoidLabelOverlap: false,
          itemStyle: { borderRadius: 10, borderColor: "#fff", borderWidth: 2 },
          label: { show: true, formatter: "{b}: {c}人" },
          data: [
            { value: data.totalCompleted, name: "已完成", itemStyle: { color: "#67c23a" } },
            { value: data.totalTarget - data.totalCompleted, name: "未完成", itemStyle: { color: "#e4e7ed" } }
          ]
        }
      ]
    });
  }

  // Per-assignment bar chart
  if (barChartRef.value) {
    const sorted = [...data.assignmentStats].sort((a, b) => b.completionRate - a.completionRate);
    barChart = echarts.init(barChartRef.value);
    barChart.setOption({
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
        formatter: (params: any) => {
          const p = params[0];
          const item = sorted[p.dataIndex];
          return `${item.title}<br/>完成率: ${item.completionRate}%<br/>已完成: ${item.completedCount}/${item.targetCount}`;
        }
      },
      grid: { left: "3%", right: "4%", bottom: "3%", containLabel: true },
      xAxis: { type: "value", max: 100, axisLabel: { formatter: "{value}%" } },
      yAxis: {
        type: "category",
        data: sorted.map(a => a.title.length > 12 ? a.title.slice(0, 12) + "..." : a.title),
        inverse: true
      },
      series: [
        {
          type: "bar",
          data: sorted.map(a => ({
            value: a.completionRate,
            itemStyle: {
              color: a.completionRate >= 80 ? "#67c23a" : a.completionRate >= 50 ? "#e6a23c" : "#f56c6c",
              borderRadius: [0, 4, 4, 0]
            }
          })),
          barWidth: "60%",
          label: { show: true, position: "right", formatter: "{c}%" }
        }
      ]
    });
  }
}

async function fetchData() {
  loading.value = true;
  try {
    const res = await getTrainingStats();
    if (res) {
      stats.value = res;
      await nextTick();
      renderCharts(res);
    }
  } catch (e: any) {
    ElMessage.error(e?.message || "加载统计数据失败");
  } finally {
    loading.value = false;
  }
}

async function handleReminder(item: AssignmentStatItem) {
  if (item.uncompletedUserIds.length === 0) {
    ElMessage.info("所有学员已完成，无需催办");
    return;
  }
  reminderLoading.value = item._id;
  try {
    const res = await sendReminder({
      assignmentId: item._id,
      userIds: item.uncompletedUserIds
    });
    ElMessage.success(`催办成功，已通知 ${res?.sentCount || 0} 人`);
  } catch (e: any) {
    ElMessage.error(e?.message || "催办失败");
  } finally {
    reminderLoading.value = null;
  }
}

function formatDeadline(ts: number) {
  if (!ts) return "-";
  return new Date(ts).toLocaleDateString("zh-CN");
}

onMounted(fetchData);

onUnmounted(() => {
  overallChart?.dispose();
  overallChart = null;
  barChart?.dispose();
  barChart = null;
});
</script>

<template>
  <div class="stats-page" v-loading="loading">
    <!-- Overview Cards -->
    <el-row :gutter="16" class="stats-row" v-if="stats">
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card stat-card--blue">
          <div class="stat-value">{{ stats.totalAssignments }}</div>
          <div class="stat-label">总任务数</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card stat-card--cyan">
          <div class="stat-value">{{ stats.totalTarget }}</div>
          <div class="stat-label">总指派人次</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card stat-card--green">
          <div class="stat-value">{{ stats.totalCompleted }}</div>
          <div class="stat-label">已完成人次</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card stat-card--orange">
          <div class="stat-value">{{ stats.overallRate }}%</div>
          <div class="stat-label">总完成率</div>
        </el-card>
      </el-col>
    </el-row>

    <!-- Charts -->
    <el-row :gutter="16" class="chart-row" v-if="stats">
      <el-col :span="10">
        <el-card class="chart-card">
          <template #header>
            <span class="card-title">总体完成情况</span>
          </template>
          <div ref="overallChartRef" style="height: 300px" />
        </el-card>
      </el-col>
      <el-col :span="14">
        <el-card class="chart-card">
          <template #header>
            <span class="card-title">各任务完成率</span>
          </template>
          <div ref="barChartRef" :style="{ height: Math.max(300, (stats.assignmentStats.length * 40 + 60)) + 'px' }" />
        </el-card>
      </el-col>
    </el-row>

    <!-- Detail Table -->
    <el-card class="detail-card" v-if="stats">
      <template #header>
        <span class="card-title">任务完成详情</span>
      </template>

      <el-table :data="stats.assignmentStats" stripe style="width: 100%">
        <el-table-column prop="title" label="任务名称" min-width="180" />
        <el-table-column label="截止日期" width="120">
          <template #default="{ row }">{{ formatDeadline(row.deadline) }}</template>
        </el-table-column>
        <el-table-column prop="targetCount" label="目标人数" width="100" align="center" />
        <el-table-column prop="completedCount" label="已完成" width="100" align="center">
          <template #default="{ row }">
            <span style="color: #67c23a; font-weight: 600">{{ row.completedCount }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="uncompletedCount" label="未完成" width="100" align="center">
          <template #default="{ row }">
            <span :style="{ color: row.uncompletedCount > 0 ? '#f56c6c' : '#909399' }">
              {{ row.uncompletedCount }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="完成率" width="180">
          <template #default="{ row }">
            <el-progress
              :percentage="row.completionRate"
              :stroke-width="12"
              :status="row.completionRate >= 80 ? 'success' : row.completionRate >= 50 ? undefined : 'exception'"
            />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button
              link
              type="primary"
              size="small"
              :loading="reminderLoading === row._id"
              :disabled="row.uncompletedCount === 0"
              @click="handleReminder(row)"
            >
              催办
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<style scoped lang="scss">
.stats-page {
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

.stat-card--cyan {
  background: linear-gradient(135deg, #e6fffb 0%, #f0ffff 100%);
}

.stat-card--green {
  background: linear-gradient(135deg, #f6ffed 0%, #f0fff7 100%);
}

.stat-card--orange {
  background: linear-gradient(135deg, #fff7e6 0%, #fffbf0 100%);
}

.chart-row {
  margin-bottom: 20px;
}

.chart-card {
  border-radius: 12px;
}

.detail-card {
  border-radius: 12px;
}

.card-title {
  font-size: 16px;
  font-weight: 600;
}
</style>
