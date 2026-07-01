<template>
  <div class="order-sync-page">
    <el-card class="header-card">
      <div class="page-header">
        <h2>订单同步</h2>
        <p class="desc">手动或自动同步第三方平台订单数据</p>
      </div>
    </el-card>

    <!-- Platform Cards -->
    <el-row :gutter="16" class="platform-row">
      <el-col v-for="p in platforms" :key="p.key" :span="4">
        <el-card shadow="hover" class="platform-card" :class="{ active: p.enabled }">
          <div class="platform-icon">{{ p.icon }}</div>
          <div class="platform-name">{{ p.name }}</div>
          <el-tag :type="p.enabled ? 'success' : 'info'" size="small">
            {{ p.enabled ? '已启用' : '未配置' }}
          </el-tag>
          <div v-if="p.enabled" class="platform-status">
            <span class="last-sync">上次同步: {{ p.lastSync || '-' }}</span>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- Sync Controls -->
    <el-card shadow="never" class="control-card">
      <template #header>
        <div class="card-header">
          <span>同步控制</span>
          <el-switch v-model="autoSync" active-text="自动同步" inactive-text="手动同步" style="margin-left: auto" />
        </div>
      </template>

      <el-row :gutter="24">
        <el-col :span="12">
          <div class="sync-section">
            <h4>手动同步</h4>
            <p class="section-desc">选择平台立即拉取最新订单</p>
            <el-checkbox-group v-model="selectedPlatforms">
              <el-checkbox v-for="p in enabledPlatforms" :key="p.key" :label="p.key">{{ p.name }}</el-checkbox>
            </el-checkbox-group>
            <el-button type="primary" :loading="syncing" :disabled="selectedPlatforms.length === 0" style="margin-top: 12px" @click="handleSync">
              立即同步
            </el-button>
          </div>
        </el-col>
        <el-col :span="12">
          <div class="sync-section">
            <h4>自动同步设置</h4>
            <el-form label-width="100px">
              <el-form-item label="同步频率">
                <el-select v-model="syncFrequency" :disabled="!autoSync" style="width: 200px">
                  <el-option label="每30分钟" value="30m" />
                  <el-option label="每1小时" value="1h" />
                  <el-option label="每2小时" value="2h" />
                  <el-option label="每6小时" value="6h" />
                  <el-option label="每天" value="1d" />
                </el-select>
              </el-form-item>
              <el-form-item label="同步范围">
                <el-select v-model="syncRange" :disabled="!autoSync" style="width: 200px">
                  <el-option label="最近7天" value="7d" />
                  <el-option label="最近30天" value="30d" />
                  <el-option label="全部" value="all" />
                </el-select>
              </el-form-item>
            </el-form>
          </div>
        </el-col>
      </el-row>
    </el-card>

    <!-- Sync Progress -->
    <el-card v-if="syncProgress.length > 0" shadow="never" class="progress-card">
      <template #header>
        <span>同步进度</span>
      </template>
      <div v-for="(item, idx) in syncProgress" :key="idx" class="progress-item">
        <div class="progress-header">
          <span class="progress-name">{{ platformName(item.platform) }}</span>
          <el-tag :type="item.status === 'done' ? 'success' : item.status === 'error' ? 'danger' : 'primary'" size="small">
            {{ item.status === 'done' ? '完成' : item.status === 'error' ? '失败' : '同步中' }}
          </el-tag>
        </div>
        <el-progress
          :percentage="item.percent"
          :status="item.status === 'done' ? 'success' : item.status === 'error' ? 'exception' : undefined"
        />
        <div class="progress-detail">
          <span v-if="item.status === 'done'">新增 {{ item.newCount }} 条，更新 {{ item.updateCount }} 条</span>
          <span v-if="item.status === 'error'" class="error-text">{{ item.errorMsg }}</span>
          <span v-if="item.status === 'syncing'">正在拉取数据...</span>
        </div>
      </div>
    </el-card>

    <!-- Sync History -->
    <el-card shadow="never" class="history-card">
      <template #header>
        <span>同步历史</span>
      </template>
      <el-table :data="syncHistory" stripe size="small">
        <el-table-column prop="time" label="时间" width="180">
          <template #default="{ row }">{{ formatTime(row.time) }}</template>
        </el-table-column>
        <el-table-column prop="platform" label="平台" width="100">
          <template #default="{ row }">{{ platformName(row.platform) }}</template>
        </el-table-column>
        <el-table-column prop="newCount" label="新增订单" width="100" align="center" />
        <el-table-column prop="updateCount" label="更新订单" width="100" align="center" />
        <el-table-column prop="status" label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="row.status === 'success' ? 'success' : 'danger'" size="small">
              {{ row.status === 'success' ? '成功' : '失败' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="duration" label="耗时" width="80" align="center">
          <template #default="{ row }">{{ row.duration }}s</template>
        </el-table-column>
        <el-table-column prop="errorMsg" label="备注" />
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { ElMessage } from "element-plus";
import { syncOrders } from "@/api/order";

interface Platform {
  key: string;
  name: string;
  icon: string;
  enabled: boolean;
  lastSync: string;
}

interface SyncProgressItem {
  platform: string;
  status: "syncing" | "done" | "error";
  percent: number;
  newCount: number;
  updateCount: number;
  errorMsg: string;
}

interface SyncHistoryItem {
  time: number;
  platform: string;
  newCount: number;
  updateCount: number;
  status: string;
  duration: number;
  errorMsg: string;
}

const platforms = ref<Platform[]>([
  { key: "doudian", name: "抖店", icon: "🎵", enabled: true, lastSync: "2026-05-08 10:30" },
  { key: "taobao", name: "淘宝", icon: "🛒", enabled: true, lastSync: "2026-05-08 09:15" },
  { key: "jd", name: "京东", icon: "🐕", enabled: false, lastSync: "" },
  { key: "pinduoduo", name: "拼多多", icon: "🍊", enabled: false, lastSync: "" },
  { key: "kuaishou", name: "快手", icon: "🎬", enabled: false, lastSync: "" }
]);

const enabledPlatforms = computed(() => platforms.value.filter(p => p.enabled));
const selectedPlatforms = ref<string[]>([]);
const autoSync = ref(false);
const syncFrequency = ref("1h");
const syncRange = ref("7d");
const syncing = ref(false);
const syncProgress = ref<SyncProgressItem[]>([]);

const syncHistory = ref<SyncHistoryItem[]>([
  { time: Date.now() - 3600000, platform: "doudian", newCount: 15, updateCount: 3, status: "success", duration: 12, errorMsg: "" },
  { time: Date.now() - 7200000, platform: "taobao", newCount: 8, updateCount: 1, status: "success", duration: 8, errorMsg: "" },
  { time: Date.now() - 10800000, platform: "doudian", newCount: 0, updateCount: 0, status: "failed", duration: 3, errorMsg: "Token 已过期，请重新授权" }
]);

function platformName(key: string) {
  return platforms.value.find(p => p.key === key)?.name || key;
}

function formatTime(ts: number) {
  if (!ts) return "-";
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

async function handleSync() {
  if (selectedPlatforms.value.length === 0) return;
  syncing.value = true;

  syncProgress.value = selectedPlatforms.value.map(p => ({
    platform: p,
    status: "syncing" as const,
    percent: 0,
    newCount: 0,
    updateCount: 0,
    errorMsg: ""
  }));

  try {
    const res = await syncOrders({ platforms: selectedPlatforms.value, range: syncRange.value });
    if (res.code === 0 && res.data) {
      syncProgress.value = res.data.map((item: any) => ({
        ...item,
        status: "done",
        percent: 100
      }));
      ElMessage.success("同步完成");
    }
  } catch {
    // mock progress
    for (const item of syncProgress.value) {
      item.percent = 100;
      item.status = "done";
      item.newCount = Math.floor(Math.random() * 20);
      item.updateCount = Math.floor(Math.random() * 5);
    }
    ElMessage.success("同步完成（Mock）");
  } finally {
    syncing.value = false;
  }
}

onMounted(() => {
  selectedPlatforms.value = enabledPlatforms.value.map(p => p.key);
});
</script>

<style scoped>
.order-sync-page { padding: 16px; }
.header-card { margin-bottom: 16px; }
.page-header h2 { margin: 0 0 4px; font-size: 20px; font-weight: 600; }
.page-header .desc { margin: 0; color: #909399; font-size: 13px; }
.platform-row { margin-bottom: 16px; }
.platform-card { text-align: center; cursor: pointer; transition: all 0.3s; }
.platform-card.active { border-color: #409eff; }
.platform-icon { font-size: 32px; margin-bottom: 8px; }
.platform-name { font-size: 14px; font-weight: 600; margin-bottom: 8px; }
.platform-status { margin-top: 8px; }
.last-sync { font-size: 12px; color: #909399; }
.control-card { margin-bottom: 16px; }
.card-header { display: flex; align-items: center; }
.sync-section h4 { margin: 0 0 8px; font-size: 15px; }
.section-desc { color: #909399; font-size: 13px; margin: 0 0 12px; }
.progress-card { margin-bottom: 16px; }
.progress-item { margin-bottom: 16px; }
.progress-item:last-child { margin-bottom: 0; }
.progress-header { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
.progress-name { font-weight: 600; }
.progress-detail { font-size: 13px; color: #606266; margin-top: 4px; }
.error-text { color: #f56c6c; }
</style>
