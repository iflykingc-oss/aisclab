<template>
  <div class="usage-page">
    <!-- KPI Overview -->
    <el-row :gutter="20" class="kpi-row">
      <el-col :span="8" v-for="kpi in kpis" :key="kpi.label">
        <el-card shadow="hover" class="kpi-card">
          <div class="kpi-content">
            <div class="kpi-icon" :style="{ backgroundColor: kpi.bgColor }">
              <el-icon :size="28" :color="kpi.iconColor"><component :is="kpi.icon" /></el-icon>
            </div>
            <div class="kpi-info">
              <el-statistic :value="kpi.value" :title="kpi.label">
                <template #suffix><span class="kpi-unit">{{ kpi.unit }}</span></template>
              </el-statistic>
              <span class="kpi-trend" :class="kpi.trendUp ? 'up' : 'down'">
                {{ kpi.trendUp ? '↑' : '↓' }} {{ kpi.trend }} 较昨日
              </span>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- Module call distribution -->
    <el-row :gutter="20">
      <el-col :span="12">
        <el-card shadow="never">
          <template #header><span class="card-title">模块调用占比</span></template>
          <div class="module-bars">
            <div v-for="m in modules" :key="m.name" class="module-bar-item">
              <div class="bar-label">
                <span class="bar-name">{{ m.name }}</span>
                <span class="bar-count">{{ m.calls }} 次</span>
              </div>
              <el-progress :percentage="m.percentage" :color="m.color" :stroke-width="18" :show-text="false" />
              <span class="bar-pct">{{ m.percentage }}%</span>
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col :span="12">
        <el-card shadow="never">
          <template #header><span class="card-title">Token 消耗分布</span></template>
          <div class="token-bars">
            <div v-for="t in tokenUsage" :key="t.name" class="token-bar-item">
              <span class="token-name">{{ t.name }}</span>
              <el-progress :percentage="t.percentage" :color="t.color" :stroke-width="14" :show-text="false" />
              <span class="token-val">{{ t.tokens }}K</span>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- Recent call log -->
    <el-card shadow="never" style="margin-top: 20px">
      <template #header>
        <div class="log-header">
          <span class="card-title">最近调用记录</span>
          <el-button link type="primary">查看全部</el-button>
        </div>
      </template>
      <el-table :data="recentLogs" stripe>
        <el-table-column prop="time" label="时间" width="180" />
        <el-table-column prop="user" label="用户" width="120" />
        <el-table-column prop="module" label="模块" width="140">
          <template #default="{ row }">
            <el-tag size="small" :type="moduleTagType(row.module)">{{ row.module }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="action" label="操作" min-width="200" />
        <el-table-column prop="tokens" label="Token 消耗" width="120" align="right">
          <template #default="{ row }">{{ row.tokens.toLocaleString() }}</template>
        </el-table-column>
        <el-table-column prop="latency" label="延迟" width="100" align="right">
          <template #default="{ row }">
            <span :class="row.latency > 2000 ? 'slow' : ''">{{ row.latency }}ms</span>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === '成功' ? 'success' : 'danger'" size="small" effect="dark">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { DataLine, Cpu, UserFilled } from '@element-plus/icons-vue'

const kpis = ref([
  { label: '总调用次数', value: 3847, unit: '次', icon: DataLine, bgColor: '#ECF5FF', iconColor: '#409EFF', trend: '12.5%', trendUp: true },
  { label: 'Token 消耗', value: 128, unit: '万', icon: Cpu, bgColor: '#F0F9FF', iconColor: '#67C23A', trend: '8.3%', trendUp: true },
  { label: '活跃用户', value: 42, unit: '人', icon: UserFilled, bgColor: '#FFF7E6', iconColor: '#E6A23C', trend: '2.1%', trendUp: false }
])

const modules = ref([
  { name: 'AI 文案生成', calls: 1523, percentage: 39, color: '#409EFF' },
  { name: '拍照识图', calls: 892, percentage: 23, color: '#67C23A' },
  { name: '海报生成', calls: 654, percentage: 17, color: '#E6A23C' },
  { name: '批量营销', calls: 432, percentage: 11, color: '#F56C6C' },
  { name: '智能审核', calls: 346, percentage: 9, color: '#909399' }
])

const tokenUsage = ref([
  { name: 'GPT-4o', tokens: 58, percentage: 45, color: '#409EFF' },
  { name: 'Claude 3.5', tokens: 35, percentage: 27, color: '#67C23A' },
  { name: '通义千问', tokens: 22, percentage: 17, color: '#E6A23C' },
  { name: '文心一言', tokens: 13, percentage: 10, color: '#F56C6C' }
])

interface Log {
  time: string
  user: string
  module: string
  action: string
  tokens: number
  latency: number
  status: string
}

const recentLogs = ref<Log[]>([
  { time: '2026-05-07 14:32', user: 'admin', module: 'AI 文案', action: '生成产品推广文案', tokens: 2048, latency: 1200, status: '成功' },
  { time: '2026-05-07 14:28', user: 'boss_zhang', module: '拍照识图', action: '识别商品图片', tokens: 512, latency: 800, status: '成功' },
  { time: '2026-05-07 14:15', user: 'li_shop', module: '海报生成', action: '生成促销活动海报', tokens: 3072, latency: 2400, status: '成功' },
  { time: '2026-05-07 14:02', user: 'wang_emp', module: '批量营销', action: '批量生成营销文案', tokens: 4096, latency: 3100, status: '成功' },
  { time: '2026-05-07 13:55', user: 'chen_emp', module: '智能审核', action: '审核素材合规性', tokens: 256, latency: 450, status: '成功' },
  { time: '2026-05-07 13:40', user: 'admin', module: 'AI 文案', action: '生成朋友圈文案', tokens: 1024, latency: 900, status: '成功' },
  { time: '2026-05-07 13:22', user: 'boss_zhang', module: '海报生成', action: '生成新品上市海报', tokens: 3584, latency: 5200, status: '失败' }
])

function moduleTagType(module: string) {
  const map: Record<string, string> = { 'AI 文案': '', '拍照识图': 'success', '海报生成': 'warning', '批量营销': 'danger', '智能审核': 'info' }
  return map[module] || ''
}
</script>

<style scoped>
.usage-page { padding: 16px; }
.kpi-row { margin-bottom: 20px; }
.kpi-card :deep(.el-card__body) { padding: 20px; }
.kpi-content { display: flex; align-items: center; gap: 16px; }
.kpi-icon { width: 56px; height: 56px; border-radius: 12px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.kpi-info { flex: 1; }
.kpi-unit { font-size: 13px; color: #909399; margin-left: 4px; }
.kpi-trend { font-size: 12px; }
.kpi-trend.up { color: #67C23A; }
.kpi-trend.down { color: #F56C6C; }
.card-title { font-weight: 600; color: #303133; }
.module-bars, .token-bars { display: flex; flex-direction: column; gap: 20px; }
.module-bar-item, .token-bar-item { display: flex; align-items: center; gap: 12px; }
.bar-label { display: flex; flex-direction: column; min-width: 100px; flex-shrink: 0; }
.bar-name { font-size: 13px; color: #303133; font-weight: 500; }
.bar-count { font-size: 12px; color: #909399; }
.bar-pct { font-size: 13px; color: #606266; font-weight: 600; min-width: 36px; text-align: right; flex-shrink: 0; }
.token-name { font-size: 13px; color: #303133; min-width: 80px; flex-shrink: 0; }
.token-val { font-size: 13px; color: #606266; font-weight: 600; min-width: 48px; text-align: right; flex-shrink: 0; }
.log-header { display: flex; justify-content: space-between; align-items: center; }
.slow { color: #F56C6C; }
</style>
