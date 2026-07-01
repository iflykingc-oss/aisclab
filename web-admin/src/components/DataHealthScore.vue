<template>
  <div class="health-score">
    <div class="score-header">
      <span class="title">数据健康评分</span>
      <el-button size="small" @click="runAssessment" :loading="assessing">重新评估</el-button>
    </div>

    <div class="score-display">
      <div class="score-circle" :style="{ background: scoreColor }">
        <span class="score-number">{{ score }}</span>
        <span class="score-label">/100</span>
      </div>
      <div class="score-meta">
        <el-tag :type="scoreLevel.type" size="small">{{ scoreLevel.label }}</el-tag>
        <span class="assess-time">评估时间: {{ assessTime }}</span>
      </div>
    </div>

    <div class="score-details">
      <div class="detail-item" v-for="d in dimensions" :key="d.name">
        <div class="detail-header">
          <span class="detail-name">{{ d.name }}</span>
          <span class="detail-score" :style="{ color: getScoreColor(d.score) }">{{ d.score }}分</span>
        </div>
        <el-progress :percentage="d.score" :stroke-width="8" :color="getScoreColor(d.score)" :show-text="false" />
        <span class="detail-desc">{{ d.desc }}</span>
      </div>
    </div>

    <div class="score-suggestions" v-if="suggestions.length > 0">
      <el-alert title="优化建议" type="warning" :closable="false" show-icon style="margin-bottom: 12px" />
      <ul class="suggestion-list">
        <li v-for="(s, idx) in suggestions" :key="idx">{{ s }}</li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'

const score = ref(0)
const assessing = ref(false)
const assessTime = ref('')
const suggestions = ref<string[]>([])

const dimensions = ref([
  { name: '完整性', score: 0, desc: '必填字段填写率' },
  { name: '一致性', score: 0, desc: '数据格式统一程度' },
  { name: '时效性', score: 0, desc: '数据更新及时性' },
  { name: '合规性', score: 0, desc: 'AI 标识/版权合规检查' }
])

const scoreColor = computed(() => {
  if (score.value >= 80) return 'linear-gradient(135deg, #52c41a, #73d13d)'
  if (score.value >= 60) return 'linear-gradient(135deg, #faad14, #ffc53d)'
  return 'linear-gradient(135deg, #ff4d4f, #ff7875)'
})

const scoreLevel = computed(() => {
  if (score.value >= 90) return { label: '优秀', type: 'success' }
  if (score.value >= 80) return { label: '良好', type: 'success' }
  if (score.value >= 60) return { label: '一般', type: 'warning' }
  return { label: '需改进', type: 'danger' }
})

function getScoreColor(s: number): string {
  if (s >= 80) return '#52c41a'
  if (s >= 60) return '#faad14'
  return '#ff4d4f'
}

async function runAssessment() {
  assessing.value = true
  try {
    await new Promise(r => setTimeout(r, 2000))
    
    // 模拟评估
    dimensions.value[0].score = Math.floor(Math.random() * 30) + 70
    dimensions.value[1].score = Math.floor(Math.random() * 30) + 60
    dimensions.value[2].score = Math.floor(Math.random() * 40) + 50
    dimensions.value[3].score = Math.floor(Math.random() * 20) + 80
    
    score.value = Math.round(dimensions.value.reduce((s, d) => s + d.score, 0) / dimensions.value.length)
    assessTime.value = new Date().toLocaleString()
    
    if (score.value < 80) {
      suggestions.value = [
        '部分素材缺少分类标签，建议补充',
        '存在 3 个 AI 生成素材未添加标识',
        '5 个素材超过 30 天未更新',
        '建议统一图片命名规范'
      ]
    } else {
      suggestions.value = ['数据质量良好，继续保持']
    }
    
    ElMessage.success('评估完成')
  } catch (e) {
    ElMessage.error('评估失败')
  } finally {
    assessing.value = false
  }
}

// 初始化评估
runAssessment()
</script>

<style scoped>
.health-score { border: 1px solid #e4e7ed; border-radius: 12px; padding: 20px; background: #fff; }
.score-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.title { font-size: 18px; font-weight: bold; color: #333; }
.score-display { display: flex; align-items: center; gap: 20px; margin-bottom: 24px; padding: 16px; background: #f5f7fa; border-radius: 8px; }
.score-circle { width: 100px; height: 100px; border-radius: 50%; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #fff; }
.score-number { font-size: 36px; font-weight: bold; }
.score-label { font-size: 14px; opacity: 0.8; }
.score-meta { display: flex; flex-direction: column; gap: 8px; }
.assess-time { font-size: 12px; color: #999; }
.score-details { display: grid; gap: 16px; }
.detail-item { padding: 12px; background: #fafafa; border-radius: 6px; }
.detail-header { display: flex; justify-content: space-between; margin-bottom: 8px; }
.detail-name { font-weight: bold; color: #333; }
.detail-score { font-weight: bold; }
.detail-desc { font-size: 12px; color: #999; display: block; margin-top: 4px; }
.score-suggestions { margin-top: 16px; padding-top: 16px; border-top: 1px solid #f0f0f0; }
.suggestion-list { padding-left: 20px; margin: 8px 0; }
.suggestion-list li { font-size: 13px; color: #666; margin-bottom: 4px; line-height: 1.6; }
</style>
