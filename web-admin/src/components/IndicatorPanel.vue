<template>
  <div class="indicator-panel">
    <div class="panel-header">
      <span class="title">指标语义层</span>
      <el-radio-group v-model="activeScene" size="small" @change="loadIndicators">
        <el-radio-button v-for="s in scenes" :key="s.value" :label="s.value">{{ s.label }}</el-radio-button>
      </el-radio-group>
    </div>

    <div class="indicator-grid">
      <div class="indicator-card" v-for="ind in indicators" :key="ind.key">
        <div class="indicator-icon" :style="{ background: ind.color }">{{ ind.icon }}</div>
        <div class="indicator-info">
          <span class="indicator-name">{{ ind.name }}</span>
          <span class="indicator-value">{{ ind.value }}</span>
          <span class="indicator-formula">{{ ind.formula }}</span>
        </div>
        <div class="indicator-trend" :class="ind.trend > 0 ? 'up' : 'down'">
          {{ ind.trend > 0 ? '↑' : '↓' }} {{ Math.abs(ind.trend) }}%
        </div>
      </div>
    </div>

    <div class="custom-indicator">
      <el-divider>自定义指标</el-divider>
      <el-form size="small" :inline="true" @submit.prevent="addCustomIndicator">
        <el-form-item label="指标名"><el-input v-model="newIndicator.name" placeholder="如：转化率" /></el-form-item>
        <el-form-item label="公式"><el-input v-model="newIndicator.formula" placeholder="如：A/B*100" /></el-form-item>
        <el-form-item><el-button type="primary" @click="addCustomIndicator">添加</el-button></el-form-item>
      </el-form>
      <div class="custom-list">
        <el-tag v-for="(c, idx) in customIndicators" :key="idx" closable @close="removeCustom(idx)" style="margin: 4px">
          {{ c.name }} = {{ c.formula }}
        </el-tag>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'

const activeScene = ref('retail')
const scenes = [
  { value: 'retail', label: '零售电商' }, { value: 'user', label: '用户运营' },
  { value: 'finance', label: '财务管理' }, { value: 'hr', label: '人力资源' },
  { value: 'general', label: '通用分析' }
]

const indicators = ref<any[]>([])
const customIndicators = ref<{ name: string, formula: string }[]>([])
const newIndicator = ref({ name: '', formula: '' })

const presetIndicators: Record<string, any[]> = {
  retail: [
    { key: 'gmv', name: 'GMV', value: '¥128,500', formula: 'SUM(订单金额)', icon: '💰', color: '#667eea', trend: 15 },
    { key: 'aov', name: '客单价', value: '¥256', formula: 'GMV / 订单数', icon: '📊', color: '#4ecdc4', trend: 8 },
    { key: 'repurchase', name: '复购率', value: '35.2%', formula: '复购用户 / 总用户', icon: '🔄', color: '#45b7d1', trend: -2 },
    { key: 'conversion', name: '转化率', value: '4.8%', formula: '成交用户 / 访客', icon: '📈', color: '#fa709a', trend: 12 }
  ],
  user: [
    { key: 'dau', name: 'DAU', value: '3,250', formula: 'COUNT(DISTINCT 用户)', icon: '👥', color: '#667eea', trend: 20 },
    { key: 'retention', name: '7日留存', value: '42.5%', formula: '7日后活跃 / 新增', icon: '📅', color: '#4ecdc4', trend: 5 },
    { key: 'ltv', name: 'LTV', value: '¥1,280', formula: 'ARPU × 生命周期', icon: '💎', color: '#45b7d1', trend: 10 }
  ],
  finance: [
    { key: 'margin', name: '毛利率', value: '28.5%', formula: '(收入-成本) / 收入', icon: '💵', color: '#fa709a', trend: 3 },
    { key: 'expense', name: '费用率', value: '15.2%', formula: '费用 / 收入', icon: '📉', color: '#fccb90', trend: -5 }
  ],
  hr: [
    { key: 'efficiency', name: '人效', value: '¥85,000', formula: '总产出 / 人数', icon: '⚡', color: '#a18cd1', trend: 12 },
    { key: 'turnover', name: '离职率', value: '8.3%', formula: '离职人数 / 平均人数', icon: '🚪', color: '#ff6b6b', trend: -3 }
  ],
  general: [
    { key: 'yoy', name: '同比增长', value: '+18.5%', formula: '(本期-同期) / 同期', icon: '📊', color: '#667eea', trend: 18 },
    { key: 'mom', name: '环比增长', value: '+5.2%', formula: '(本期-上期) / 上期', icon: '📈', color: '#4ecdc4', trend: 5 },
    { key: 'growth', name: '增长率', value: '12.8%', formula: '增长量 / 基期量', icon: '🚀', color: '#45b7d1', trend: 12 }
  ]
}

function loadIndicators() {
  indicators.value = presetIndicators[activeScene.value] || []
}

function addCustomIndicator() {
  if (!newIndicator.value.name || !newIndicator.value.formula) {
    ElMessage.warning('请填写完整')
    return
  }
  customIndicators.value.push({ ...newIndicator.value })
  newIndicator.value = { name: '', formula: '' }
  ElMessage.success('指标已添加')
}

function removeCustom(idx: number) { customIndicators.value.splice(idx, 1) }

onMounted(() => { loadIndicators() })
</script>

<style scoped>
.indicator-panel { border: 1px solid #e4e7ed; border-radius: 12px; padding: 20px; background: #fff; }
.panel-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.title { font-size: 18px; font-weight: bold; color: #333; }
.indicator-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 16px; margin-bottom: 24px; }
.indicator-card { display: flex; align-items: center; gap: 12px; padding: 16px; background: #f5f7fa; border-radius: 8px; border: 1px solid #e8e8e8; }
.indicator-icon { width: 48px; height: 48px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 24px; flex-shrink: 0; }
.indicator-info { flex: 1; min-width: 0; }
.indicator-name { font-size: 14px; color: #666; display: block; }
.indicator-value { font-size: 20px; font-weight: bold; color: #333; display: block; }
.indicator-formula { font-size: 12px; color: #999; font-family: monospace; display: block; }
.indicator-trend { font-size: 14px; font-weight: bold; white-space: nowrap; }
.indicator-trend.up { color: #52c41a; }
.indicator-trend.down { color: #ff4d4f; }
.custom-indicator { padding-top: 16px; border-top: 1px solid #f0f0f0; }
.custom-list { display: flex; flex-wrap: wrap; margin-top: 8px; }
</style>
