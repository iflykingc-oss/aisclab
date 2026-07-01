<template>
  <div class="page-container">
    <el-card v-loading="loading" element-loading-text="正在计算归因模型...">
      <template #header>
        <div class="page-header">
          <h2>效果归因</h2>
          <el-button @click="runAnalysis">重新分析</el-button>
        </div>
      </template>

      <!-- 归因模型选择 -->
      <el-row :gutter="16">
        <el-col :span="24">
          <el-card shadow="never" class="model-selector">
            <template #header><span>归因模型选择</span></template>
            <el-radio-group v-model="selectedModel" size="large" @change="onModelChange">
              <el-radio-button v-for="model in attributionModels" :key="model.value" :value="model.value" :title="model.desc">
                {{ model.label }}
              </el-radio-button>
            </el-radio-group>
            <div class="model-desc">{{ currentModelDesc }}</div>
          </el-card>
        </el-col>
      </el-row>

      <!-- 模型效果对比 -->
      <el-row :gutter="16" style="margin-top: 16px">
        <el-col :span="24">
          <el-card shadow="never">
            <template #header><span>各模型贡献度对比</span></template>
            <el-empty v-if="modelComparison.length === 0" description="暂无对比数据" />
            <el-table v-else :data="modelComparison" stripe>
              <el-table-column prop="channel" label="渠道" width="120" />
              <el-table-column label="首次点击" width="100">
                <template #default="{ row }"><span :style="{ color: row.firstClick === topChannel.firstClick ? '#409eff' : '', fontWeight: row.firstClick === topChannel.firstClick ? 'bold' : 'normal' }">{{ row.firstClick }}%</span></template>
              </el-table-column>
              <el-table-column label="末次点击" width="100">
                <template #default="{ row }"><span :style="{ color: row.lastClick === topChannel.lastClick ? '#409eff' : '', fontWeight: row.lastClick === topChannel.lastClick ? 'bold' : 'normal' }">{{ row.lastClick }}%</span></template>
              </el-table-column>
              <el-table-column label="线性" width="100">
                <template #default="{ row }"><span :style="{ color: row.linear === topChannel.linear ? '#409eff' : '', fontWeight: row.linear === topChannel.linear ? 'bold' : 'normal' }">{{ row.linear }}%</span></template>
              </el-table-column>
              <el-table-column label="时间衰减" width="100">
                <template #default="{ row }"><span :style="{ color: row.timeDecay === topChannel.timeDecay ? '#409eff' : '', fontWeight: row.timeDecay === topChannel.timeDecay ? 'bold' : 'normal' }">{{ row.timeDecay }}%</span></template>
              </el-table-column>
              <el-table-column label="位置" width="100">
                <template #default="{ row }"><span :style="{ color: row.position === topChannel.position ? '#409eff' : '', fontWeight: row.position === topChannel.position ? 'bold' : 'normal' }">{{ row.position }}%</span></template>
              </el-table-column>
              <el-table-column label="数据驱动" width="110">
                <template #default="{ row }"><span class="dd-highlight">{{ row.dataDriven }}%</span></template>
              </el-table-column>
            </el-table>
          </el-card>
        </el-col>
      </el-row>

      <!-- 转化路径图 -->
      <el-row :gutter="16" style="margin-top: 16px">
        <el-col :span="14">
          <el-card shadow="never">
            <template #header><span>典型转化路径</span></template>
            <div class="path-container">
              <div v-for="(path, i) in conversionPaths" :key="i" class="path-row">
                <div class="path-percentage">{{ path.percentage }}%</div>
                <div class="path-steps">
                  <div v-for="(step, j) in path.steps" :key="j" class="path-step-wrapper">
                    <div class="path-step" :class="step.type" :style="{ minWidth: step.width + 'px' }">
                      {{ step.name }}
                    </div>
                    <span v-if="j < path.steps.length - 1" class="path-arrow">→</span>
                  </div>
                </div>
              </div>
            </div>
          </el-card>
        </el-col>

        <!-- 贡献度排行 -->
        <el-col :span="10">
          <el-card shadow="never">
            <template #header><span>渠道贡献度排行</span></template>
            <div class="contribution-list">
              <div v-for="(item, i) in contributionRank" :key="i" class="contribution-item">
                <span class="rank-badge" :class="{ 'top3': i < 3 }">{{ i + 1 }}</span>
                <span class="channel-name">{{ item.channel }}</span>
                <div class="contribution-bar-bg">
                  <div class="contribution-bar" :style="{ width: item.percentage + '%', background: item.color }"></div>
                </div>
                <span class="contribution-pct">{{ item.percentage }}%</span>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>

      <!-- 转化指标汇总 -->
      <el-card shadow="never" style="margin-top: 16px">
        <template #header><span>转化指标汇总</span></template>
        <el-empty v-if="conversionMetrics.length === 0" description="暂无转化指标数据" />
        <el-table v-else :data="conversionMetrics" stripe>
          <el-table-column prop="metric" label="指标" width="160" />
          <el-table-column prop="value" label="数值" width="120" />
          <el-table-column prop="change" label="环比变化" width="120">
            <template #default="{ row }">
              <span :style="{ color: row.change >= 0 ? '#67c23a' : '#f56c6c' }">
                {{ row.change >= 0 ? '+' : '' }}{{ row.change }}%
              </span>
            </template>
          </el-table-column>
          <el-table-column prop="description" label="说明" min-width="200" />
        </el-table>
      </el-card>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'

const selectedModel = ref('data-driven')
const loading = ref(true)

const attributionModels = ref([
  { value: 'first-click', label: '首次点击', desc: '将100%功劳归于用户第一次接触的渠道' },
  { value: 'last-click', label: '末次点击', desc: '将100%功劳归于用户最后接触的渠道' },
  { value: 'linear', label: '线性归因', desc: '将功劳平均分配给所有接触点' },
  { value: 'time-decay', label: '时间衰减', desc: '越接近转化的接触点获得越多功劳' },
  { value: 'position', label: '位置归因', desc: '首次和末次各占40%，其余平分20%' },
  { value: 'data-driven', label: '数据驱动', desc: '基于机器学习算法自动计算各渠道贡献' }
])

const currentModelDesc = computed(() => {
  return attributionModels.value.find(m => m.value === selectedModel.value)?.desc || ''
})

const modelComparison = ref([
  { channel: '搜索引擎', firstClick: 42, lastClick: 18, linear: 25, timeDecay: 22, position: 28, dataDriven: 31 },
  { channel: '社交媒体', firstClick: 22, lastClick: 12, linear: 18, timeDecay: 15, position: 17, dataDriven: 20 },
  { channel: '直接访问', firstClick: 8, lastClick: 35, linear: 20, timeDecay: 28, position: 24, dataDriven: 22 },
  { channel: '邮件推广', firstClick: 15, lastClick: 20, linear: 18, timeDecay: 22, position: 18, dataDriven: 15 },
  { channel: '外部链接', firstClick: 13, lastClick: 15, linear: 19, timeDecay: 13, position: 13, dataDriven: 12 }
])

const conversionPaths = ref([
  { percentage: 35, steps: [
    { name: '搜索引擎', type: 'entry', width: 80 },
    { name: '首页浏览', type: 'touch', width: 70 },
    { name: '素材详情', type: 'touch', width: 70 },
    { name: '注册转化', type: 'conversion', width: 70 }
  ]},
  { percentage: 22, steps: [
    { name: '社交媒体', type: 'entry', width: 80 },
    { name: '活动页', type: 'touch', width: 65 },
    { name: '注册转化', type: 'conversion', width: 70 }
  ]},
  { percentage: 18, steps: [
    { name: '邮件推广', type: 'entry', width: 80 },
    { name: '落地页', type: 'touch', width: 65 },
    { name: '注册转化', type: 'conversion', width: 70 }
  ]},
  { percentage: 15, steps: [
    { name: '外部链接', type: 'entry', width: 80 },
    { name: '首页浏览', type: 'touch', width: 70 },
    { name: '对比页', type: 'touch', width: 65 },
    { name: '注册转化', type: 'conversion', width: 70 }
  ]},
  { percentage: 10, steps: [
    { name: '直接访问', type: 'entry', width: 80 },
    { name: '注册转化', type: 'conversion', width: 70 }
  ]}
])

const contributionRank = ref([
  { channel: '搜索引擎', percentage: 31, color: '#409eff' },
  { channel: '直接访问', percentage: 22, color: '#67c23a' },
  { channel: '社交媒体', percentage: 20, color: '#e6a23c' },
  { channel: '邮件推广', percentage: 15, color: '#f56c6c' },
  { channel: '外部链接', percentage: 12, color: '#909399' }
])

const conversionMetrics = ref([
  { metric: '整体转化率', value: '3.8%', change: 12.5, description: '从首次接触到完成转化的比例' },
  { metric: '平均触点数', value: '3.2个', change: -5.8, description: '用户转化前平均经历的接触渠道数' },
  { metric: '平均转化周期', value: '5.6天', change: -8.3, description: '从首次接触到转化的平均天数' },
  { metric: 'ROI', value: '285%', change: 15.2, description: '各渠道投入产出比加权平均' },
  { metric: '获客成本', value: '¥42.5', change: -10.1, description: '平均每个转化用户的获取成本' }
])

onMounted(() => {
  // 模拟加载延迟
  setTimeout(() => {
    loading.value = false
    ElMessage.info('效果归因数据已加载')
  }, 600)
})

function onModelChange() {
  ElMessage.info(`已切换到「${attributionModels.value.find(m => m.value === selectedModel.value)?.label}」模型`)
}

function runAnalysis() {
  ElMessage.success('归因分析已重新运行')
}

const topChannel = computed(() => {
  const result: Record<string, number> = {}
  for (const col of ['firstClick', 'lastClick', 'linear', 'timeDecay', 'position'] as const) {
    const vals = modelComparison.value.map(r => r[col] as number)
    result[col] = Math.max(...vals)
  }
  return result
})
</script>

<style scoped>
.page-container { padding: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; }
.page-header h2 { margin: 0; font-size: 18px; color: #303133; }
.model-selector .model-desc { margin-top: 10px; font-size: 13px; color: #909399; padding: 8px 12px; background: #f5f7fa; border-radius: 6px; }
.dd-highlight { color: #409eff; font-weight: bold; }
/* 转化路径 */
.path-container { padding: 10px 0; }
.path-row { display: flex; align-items: center; margin-bottom: 12px; }
.path-percentage { width: 40px; font-size: 14px; font-weight: bold; color: #409eff; flex-shrink: 0; }
.path-steps { display: flex; align-items: center; flex-wrap: wrap; gap: 0; }
.path-step-wrapper { display: flex; align-items: center; }
.path-step { padding: 6px 12px; border-radius: 6px; font-size: 12px; text-align: center; color: #fff; }
.path-step.entry { background: #409eff; }
.path-step.touch { background: #909399; }
.path-step.conversion { background: #67c23a; }
.path-arrow { margin: 0 4px; color: #c0c4cc; font-size: 14px; }
/* 贡献度 */
.contribution-list { padding: 10px 0; }
.contribution-item { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; }
.rank-badge { width: 24px; height: 24px; border-radius: 50%; background: #ebeef5; color: #909399; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: bold; flex-shrink: 0; }
.rank-badge.top3 { background: #409eff; color: #fff; }
.channel-name { width: 70px; font-size: 13px; color: #606266; flex-shrink: 0; }
.contribution-bar-bg { flex: 1; height: 20px; background: #f5f7fa; border-radius: 10px; overflow: hidden; }
.contribution-bar { height: 100%; border-radius: 10px; transition: width 0.5s; }
.contribution-pct { width: 40px; text-align: right; font-size: 14px; font-weight: bold; color: #303133; flex-shrink: 0; }
</style>
