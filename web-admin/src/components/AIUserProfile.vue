<template>
  <div class="ai-user-profile">
    <div class="profile-header">
      <span class="title">店员 AI 能力画像</span>
      <el-select v-model="selectedUser" placeholder="选择店员" size="small" style="width: 150px" @change="loadProfile">
        <el-option v-for="u in users" :key="u.id" :label="u.name" :value="u.id" />
      </el-select>
    </div>

    <div v-if="profile" class="profile-content">
      <el-row :gutter="20">
        <el-col :span="8">
          <div class="score-card">
            <div class="score-circle" :style="{ background: profileColor }">
              <span class="score-num">{{ profile.totalScore }}</span>
              <span class="score-label">综合评分</span>
            </div>
          </div>
        </el-col>
        <el-col :span="16">
          <div class="radar-section">
            <p class="sub-title">能力维度</p>
            <div class="dimension-list">
              <div class="dim-item" v-for="d in profile.dimensions" :key="d.name">
                <span class="dim-name">{{ d.name }}</span>
                <el-progress :percentage="d.score" :stroke-width="12" :color="dimColor(d.score)" :show-text="false" />
                <span class="dim-score">{{ d.score }}分</span>
              </div>
            </div>
          </div>
        </el-col>
      </el-row>

      <el-divider>使用统计</el-divider>
      <el-descriptions :column="3" border size="small">
        <el-descriptions-item label="累计生成">{{ profile.stats.totalGenerated }} 次</el-descriptions-item>
        <el-descriptions-item label="审核通过率">{{ profile.stats.approvalRate }}%</el-descriptions-item>
        <el-descriptions-item label="平均耗时">{{ profile.stats.avgTime }} 秒/次</el-descriptions-item>
        <el-descriptions-item label="本月使用">{{ profile.stats.monthlyUsage }} 次</el-descriptions-item>
        <el-descriptions-item label="优秀物料数">{{ profile.stats.excellentCount }} 个</el-descriptions-item>
        <el-descriptions-item label="合规检测">{{ profile.stats.complianceRate }}%</el-descriptions-item>
      </el-descriptions>

      <div class="suggestion-section" v-if="profile.suggestions?.length">
        <el-divider>AI 建议</el-divider>
        <el-alert v-for="(s, idx) in profile.suggestions" :key="idx" :title="s" type="info" :closable="false" style="margin-bottom: 8px" />
      </div>
    </div>

    <el-empty v-else description="请选择店员查看画像" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'

const selectedUser = ref('')
const profile = ref<any>(null)

const users = ref([
  { id: 1, name: '店员 A' }, { id: 2, name: '店员 B' }, { id: 3, name: '店员 C' }
])

const profileColor = computed(() => {
  if (!profile.value) return '#ccc'
  if (profile.value.totalScore >= 80) return 'linear-gradient(135deg, #52c41a, #73d13d)'
  if (profile.value.totalScore >= 60) return 'linear-gradient(135deg, #faad14, #ffc53d)'
  return 'linear-gradient(135deg, #ff4d4f, #ff7875)'
})

function dimColor(score: number) {
  if (score >= 80) return '#52c41a'
  if (score >= 60) return '#faad14'
  return '#ff4d4f'
}

function loadProfile() {
  profile.value = {
    totalScore: 82,
    dimensions: [
      { name: 'AI 使用频率', score: 90 },
      { name: '生成质量', score: 78 },
      { name: '审核通过率', score: 85 },
      { name: '合规意识', score: 92 },
      { name: '创意能力', score: 70 }
    ],
    stats: {
      totalGenerated: 156,
      approvalRate: 85,
      avgTime: 45,
      monthlyUsage: 32,
      excellentCount: 12,
      complianceRate: 100
    },
    suggestions: [
      '建议提升创意多样性，尝试更多模板风格',
      'AI 使用频率很高，继续保持',
      '合规意识优秀，零违规记录'
    ]
  }
}
</script>

<style scoped>
.ai-user-profile { border: 1px solid #e4e7ed; border-radius: 12px; padding: 20px; background: #fff; }
.profile-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.title { font-size: 18px; font-weight: bold; color: #333; }
.score-card { display: flex; justify-content: center; padding: 20px; }
.score-circle { width: 120px; height: 120px; border-radius: 50%; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #fff; }
.score-num { font-size: 40px; font-weight: bold; }
.score-label { font-size: 14px; opacity: 0.8; }
.radar-section { padding: 10px 0; }
.sub-title { font-weight: bold; color: #666; margin-bottom: 12px; }
.dimension-list { display: flex; flex-direction: column; gap: 12px; }
.dim-item { display: flex; align-items: center; gap: 12px; }
.dim-name { width: 100px; font-size: 14px; color: #333; }
.dim-score { width: 50px; font-size: 14px; font-weight: bold; text-align: right; }
.suggestion-section { margin-top: 16px; }
</style>
