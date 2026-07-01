<template>
  <div class="page-container">
    <el-card v-loading="loading" element-loading-text="正在加载行为数据...">
      <template #header>
        <div class="page-header">
          <h2>行为分析</h2>
          <el-date-picker v-model="dateRange" type="daterange" range-separator="至" start-placeholder="开始" end-placeholder="结束" style="width: 240px" />
        </div>
      </template>

      <!-- 漏斗分析 -->
      <el-row :gutter="16">
        <el-col :span="14">
          <el-card shadow="never">
            <template #header><span>转化漏斗</span></template>
            <div class="funnel-container">
              <div v-for="(step, i) in funnelSteps" :key="i" class="funnel-step">
                <div class="funnel-bar-wrapper">
                  <div
                    class="funnel-bar"
                    :style="{
                      width: (step.count / funnelSteps[0].count * 100) + '%',
                      background: step.color,
                      opacity: 1 - i * 0.12
                    }"
                  >
                    <span class="funnel-label">{{ step.name }}</span>
                    <span class="funnel-count">{{ step.count.toLocaleString() }}</span>
                  </div>
                </div>
                <div class="funnel-rate" v-if="i > 0">
                  <span class="rate-badge">{{ step.conversionRate }}%</span>
                </div>
              </div>
            </div>
          </el-card>
        </el-col>

        <!-- 用户路径（桑基图模拟） -->
        <el-col :span="10">
          <el-card shadow="never">
            <template #header><span>用户路径（桑基图模拟）</span></template>
            <div class="sankey-container">
              <div class="sankey-column">
                <div v-for="node in sankeyNodes.left" :key="node.name" class="sankey-node" :style="{ background: node.color }">
                  <span class="node-name">{{ node.name }}</span>
                  <span class="node-count">{{ node.count }}</span>
                </div>
              </div>
              <div class="sankey-flows">
                <div v-for="(flow, i) in sankeyFlows" :key="i" class="sankey-flow" :style="{ width: flow.width + 'px', opacity: flow.opacity }">
                  <svg viewBox="0 0 100 30" preserveAspectRatio="none">
                    <path d="M0,0 C40,0 60,30 100,30" fill="none" :stroke="flow.color" :stroke-width="flow.thickness" />
                  </svg>
                </div>
              </div>
              <div class="sankey-column">
                <div v-for="node in sankeyNodes.right" :key="node.name" class="sankey-node" :style="{ background: node.color }">
                  <span class="node-name">{{ node.name }}</span>
                  <span class="node-count">{{ node.count }}</span>
                </div>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>

      <!-- 热力图（模拟） -->
      <el-row :gutter="16" style="margin-top: 16px">
        <el-col :span="24">
          <el-card shadow="never">
            <template #header>
              <div class="heatmap-header">
                <span>页面点击热力图（模拟）</span>
                <el-select v-model="heatmapPage" style="width: 180px">
                  <el-option label="首页" value="home" />
                  <el-option label="素材详情页" value="detail" />
                  <el-option label="个人中心" value="profile" />
                </el-select>
              </div>
            </template>
            <div class="heatmap-container">
              <div class="heatmap-page-mock">
                <!-- 模拟页面结构 -->
                <div class="mock-nav">导航栏区域</div>
                <div class="mock-banner">Banner 区域</div>
                <div class="mock-body">
                  <div class="mock-sidebar">侧边栏</div>
                  <div class="mock-content">
                    <div class="mock-card">内容卡片1</div>
                    <div class="mock-card">内容卡片2</div>
                    <div class="mock-card">内容卡片3</div>
                  </div>
                </div>
                <!-- 热力点 -->
                <div class="heat-point" :style="{ top: '35%', left: '45%', width: '80px', height: '80px', background: 'radial-gradient(circle, rgba(245,108,64,0.7), transparent)' }"></div>
                <div class="heat-point" :style="{ top: '55%', left: '65%', width: '60px', height: '60px', background: 'radial-gradient(circle, rgba(230,162,60,0.6), transparent)' }"></div>
                <div class="heat-point" :style="{ top: '25%', left: '20%', width: '50px', height: '50px', background: 'radial-gradient(circle, rgba(64,158,255,0.5), transparent)' }"></div>
                <div class="heat-point" :style="{ top: '70%', left: '40%', width: '40px', height: '40px', background: 'radial-gradient(circle, rgba(64,158,255,0.4), transparent)' }"></div>
                <div class="heat-point" :style="{ top: '45%', left: '80%', width: '70px', height: '70px', background: 'radial-gradient(circle, rgba(245,108,64,0.6), transparent)' }"></div>
              </div>
              <div class="heatmap-legend">
                <div class="legend-item"><span class="legend-color hot"></span> 高频点击</div>
                <div class="legend-item"><span class="legend-color mid"></span> 中频点击</div>
                <div class="legend-item"><span class="legend-color cold"></span> 低频点击</div>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>

      <!-- 用户行为统计 -->
      <el-card shadow="never" style="margin-top: 16px">
        <template #header><span>行为统计汇总</span></template>
        <el-empty v-if="behaviorStats.length === 0" description="暂无行为统计数据" />
        <el-table v-else :data="behaviorStats" stripe>
          <el-table-column prop="action" label="行为类型" width="140" />
          <el-table-column prop="count" label="总次数" width="120" sortable />
          <el-table-column prop="users" label="独立用户" width="120" />
          <el-table-column prop="avgPerUser" label="人均次数" width="100" />
          <el-table-column prop="peakTime" label="高峰时段" width="120" />
          <el-table-column prop="change" label="环比变化" width="100">
            <template #default="{ row }">
              <span :style="{ color: row.change >= 0 ? '#67c23a' : '#f56c6c' }">
                {{ row.change >= 0 ? '+' : '' }}{{ row.change }}%
              </span>
            </template>
          </el-table-column>
        </el-table>
      </el-card>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'

const dateRange = ref<[Date, Date] | null>(null)
const heatmapPage = ref('home')
const loading = ref(true)

const funnelSteps = ref([
  { name: '访问首页', count: 12580, color: '#409eff', conversionRate: 100 },
  { name: '浏览素材', count: 8420, color: '#67c23a', conversionRate: 0 },
  { name: '查看详情', count: 5230, color: '#e6a23c', conversionRate: 0 },
  { name: '添加收藏', count: 2180, color: '#f56c6c', conversionRate: 0 },
  { name: '下载素材', count: 1450, color: '#909399', conversionRate: 0 },
  { name: '付费转化', count: 380, color: '#a0cfff', conversionRate: 0 }
])

// 计算转化率：相对于上一步的转化率
for (let i = 1; i < funnelSteps.value.length; i++) {
  const prev = funnelSteps.value[i - 1]
  const current = funnelSteps.value[i]
  if (prev.count > 0) {
    current.conversionRate = Math.round((current.count / prev.count) * 1000) / 10
  }
}

const sankeyNodes = reactive({
  left: [
    { name: '搜索引擎', count: 4200, color: '#409eff' },
    { name: '社交媒体', count: 2800, color: '#67c23a' },
    { name: '直接访问', count: 3100, color: '#e6a23c' },
    { name: '邮件推广', count: 1200, color: '#f56c6c' }
  ],
  right: [
    { name: '注册转化', count: 2800, color: '#67c23a' },
    { name: '浏览退出', count: 4500, color: '#c0c4cc' },
    { name: '下载转化', count: 1800, color: '#409eff' },
    { name: '付费转化', count: 1200, color: '#f56c6c' }
  ]
})

const sankeyFlows = ref([
  { width: 60, opacity: 0.3, color: '#409eff', thickness: 8 },
  { width: 40, opacity: 0.2, color: '#67c23a', thickness: 5 },
  { width: 50, opacity: 0.25, color: '#e6a23c', thickness: 6 },
  { width: 30, opacity: 0.15, color: '#f56c6c', thickness: 4 }
])

const behaviorStats = ref([
  { action: '页面浏览', count: 45672, users: 8420, avgPerUser: 5.4, peakTime: '10:00-11:00', change: 12.5 },
  { action: '素材下载', count: 3210, users: 1450, avgPerUser: 2.2, peakTime: '14:00-15:00', change: -3.2 },
  { action: '搜索', count: 12800, users: 6200, avgPerUser: 2.1, peakTime: '09:00-10:00', change: 8.7 },
  { action: '收藏', count: 2180, users: 1100, avgPerUser: 2.0, peakTime: '16:00-17:00', change: 15.3 },
  { action: '分享', count: 856, users: 520, avgPerUser: 1.6, peakTime: '11:00-12:00', change: 22.1 },
  { action: '评论', count: 432, users: 280, avgPerUser: 1.5, peakTime: '15:00-16:00', change: -5.8 }
])

onMounted(() => {
  // 模拟加载延迟
  setTimeout(() => {
    loading.value = false
    ElMessage.info('行为分析数据已加载')
  }, 600)
})
</script>

<style scoped>
.page-container { padding: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; }
.page-header h2 { margin: 0; font-size: 18px; color: #303133; }
/* 漏斗 */
.funnel-container { padding: 10px 0; }
.funnel-step { display: flex; align-items: center; margin-bottom: 4px; }
.funnel-bar-wrapper { flex: 1; display: flex; justify-content: center; }
.funnel-bar { height: 36px; border-radius: 4px; display: flex; align-items: center; justify-content: space-between; padding: 0 12px; transition: width 0.5s; min-width: 80px; }
.funnel-label { font-size: 13px; color: #fff; font-weight: bold; }
.funnel-count { font-size: 12px; color: rgba(255,255,255,0.9); }
.funnel-rate { text-align: center; width: 50px; }
.rate-badge { display: inline-block; background: #f0f9eb; color: #67c23a; font-size: 12px; font-weight: bold; padding: 2px 8px; border-radius: 10px; }
/* 桑基 */
.sankey-container { display: flex; align-items: center; gap: 8px; height: 220px; padding: 10px 0; }
.sankey-column { display: flex; flex-direction: column; gap: 8px; }
.sankey-node { width: 100px; padding: 8px 12px; border-radius: 6px; color: #fff; font-size: 12px; text-align: center; }
.node-count { display: block; font-size: 10px; opacity: 0.8; }
.sankey-flows { flex: 1; height: 100%; display: flex; flex-direction: column; justify-content: space-around; }
.sankey-flow { height: 30px; }
/* 热力图 */
.heatmap-header { display: flex; justify-content: space-between; align-items: center; }
.heatmap-container { display: flex; gap: 20px; }
.heatmap-page-mock { width: 70%; min-height: 300px; border: 1px solid #ebeef5; border-radius: 8px; position: relative; overflow: hidden; background: #fafafa; }
.mock-nav { height: 30px; background: #304156; color: #fff; font-size: 11px; display: flex; align-items: center; padding: 0 12px; }
.mock-banner { height: 60px; background: #ecf5ff; font-size: 11px; display: flex; align-items: center; justify-content: center; color: #409eff; }
.mock-body { display: flex; height: 200px; }
.mock-sidebar { width: 80px; background: #f5f7fa; font-size: 11px; padding: 8px; color: #909399; }
.mock-content { flex: 1; padding: 8px; display: flex; gap: 8px; flex-wrap: wrap; }
.mock-card { flex: 1; min-width: 80px; height: 80px; background: #fff; border: 1px solid #ebeef5; border-radius: 4px; font-size: 10px; display: flex; align-items: center; justify-content: center; color: #c0c4cc; }
.heat-point { position: absolute; border-radius: 50%; pointer-events: none; }
.heatmap-legend { display: flex; flex-direction: column; gap: 8px; justify-content: center; }
.legend-item { font-size: 12px; color: #606266; display: flex; align-items: center; gap: 6px; }
.legend-color { width: 16px; height: 16px; border-radius: 50%; }
.legend-color.hot { background: #f56c64; }
.legend-color.mid { background: #e6a23c; }
.legend-color.cold { background: #409eff; }
</style>
