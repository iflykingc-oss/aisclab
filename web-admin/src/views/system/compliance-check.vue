<template>
  <div class="page-container">
    <el-card v-loading="loading" element-loading-text="正在进行AI合规检测...">
      <template #header>
        <div class="page-header">
          <h2>AI 合规检测</h2>
          <div>
            <el-button @click="runDetection">运行检测</el-button>
            <el-button type="success" @click="downloadReport">下载报告</el-button>
          </div>
        </div>
      </template>

      <!-- 风险概览 -->
      <el-row :gutter="16" class="risk-overview">
        <el-col :span="6" v-for="item in riskStats" :key="item.label">
          <el-card shadow="hover" class="risk-card">
            <div class="risk-icon" :style="{ background: item.bgColor }">
              <el-icon :size="24" :color="item.color"><component :is="item.icon" /></el-icon>
            </div>
            <div class="risk-value" :style="{ color: item.color }">{{ item.value }}</div>
            <div class="risk-label">{{ item.label }}</div>
          </el-card>
        </el-col>
      </el-row>

      <!-- 检测结果列表 -->
      <el-card shadow="never" style="margin-top: 16px">
        <template #header>
          <div class="result-header">
            <span>检测结果</span>
            <el-select v-model="riskFilter" placeholder="风险等级" clearable style="width: 120px">
              <el-option label="高风险" value="high" />
              <el-option label="中风险" value="medium" />
              <el-option label="低风险" value="low" />
            </el-select>
          </div>
        </template>
        <el-empty v-if="filteredResults.length === 0" description="暂无合规检测记录" />
        <el-table v-else :data="filteredResults" v-loading="loading" stripe>
          <el-table-column prop="id" label="编号" width="80" />
          <el-table-column prop="title" label="检测内容" min-width="180" />
          <el-table-column prop="riskLevel" label="风险等级" width="100">
            <template #default="{ row }">
              <el-tag :type="riskTagMap[row.riskLevel].type" effect="dark" size="small">
                {{ riskTagMap[row.riskLevel].label }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="snippet" label="内容片段" min-width="220" show-overflow-tooltip>
            <template #default="{ row }">
              <span v-if="row.riskLevel === 'high'" class="risk-highlight">{{ row.snippet }}</span>
              <span v-else>{{ row.snippet }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="category" label="风险类型" width="110">
            <template #default="{ row }">
              <el-tag size="small">{{ row.category }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="suggestion" label="建议" min-width="180" show-overflow-tooltip />
          <el-table-column prop="detectedAt" label="检测时间" width="160" />
          <el-table-column label="操作" width="100">
            <template #default="{ row }">
              <el-button link type="primary" @click="viewDetail(row)">详情</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-card>
    </el-card>

    <!-- 详情弹窗 -->
    <el-dialog v-model="detailVisible" title="检测详情" width="650px">
      <div v-if="currentDetail" class="detail-content">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="检测编号">{{ currentDetail.id }}</el-descriptions-item>
          <el-descriptions-item label="风险等级">
            <el-tag :type="riskTagMap[currentDetail.riskLevel].type" effect="dark">
              {{ riskTagMap[currentDetail.riskLevel].label }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="风险类型">{{ currentDetail.category }}</el-descriptions-item>
          <el-descriptions-item label="检测时间">{{ currentDetail.detectedAt }}</el-descriptions-item>
        </el-descriptions>
        <h4 style="margin-top: 16px">内容片段</h4>
        <el-alert :type="currentDetail.riskLevel === 'high' ? 'error' : currentDetail.riskLevel === 'medium' ? 'warning' : 'info'" :closable="false" show-icon>
          {{ currentDetail.snippet }}
        </el-alert>
        <h4 style="margin-top: 16px">整改建议</h4>
        <p>{{ currentDetail.suggestion }}</p>
      </div>
      <template #footer>
        <el-button @click="detailVisible = false">关闭</el-button>
        <el-button type="primary" @click="handleRectify">标记已整改</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Warning, CircleCheck, InfoFilled, CircleClose } from '@element-plus/icons-vue'

const loading = ref(false)
const riskFilter = ref('')
const detailVisible = ref(false)
const currentDetail = ref<any>(null)

const riskTagMap: Record<string, { label: string; type: string }> = {
  high: { label: '高', type: 'danger' },
  medium: { label: '中', type: 'warning' },
  low: { label: '低', type: 'info' }
}

const riskStats = ref([
  { label: '高风险项', value: 3, color: '#f56c6c', bgColor: '#fef0f0', icon: 'CircleClose' },
  { label: '中风险项', value: 7, color: '#e6a23c', bgColor: '#fdf6ec', icon: 'Warning' },
  { label: '低风险项', value: 12, color: '#909399', bgColor: '#f4f4f5', icon: 'InfoFilled' },
  { label: '合规率', value: '88.5%', color: '#67c23a', bgColor: '#f0f9eb', icon: 'CircleCheck' }
])

const results = ref([
  { id: 1, title: 'AI生成内容版权检测', riskLevel: 'high', snippet: '检测到生成的文案与某公司注册商标描述高度相似...', category: '版权风险', suggestion: '建议修改文案表述，避免使用已注册的商标用语', detectedAt: '2026-05-07 15:30' },
  { id: 2, title: '数据隐私合规检查', riskLevel: 'high', snippet: '模型输出中包含疑似个人敏感信息（身份证号片段）...', category: '隐私泄露', suggestion: '启用PII过滤功能，对输出数据进行脱敏处理', detectedAt: '2026-05-07 14:20' },
  { id: 3, title: '内容安全性检测', riskLevel: 'high', snippet: '生成内容包含不当用词，违反内容安全策略第3条...', category: '内容安全', suggestion: '加强输入过滤，配置敏感词库', detectedAt: '2026-05-07 13:15' },
  { id: 4, title: '模型输出偏见检测', riskLevel: 'medium', snippet: '在性别相关问题上存在轻微倾向性表述...', category: '算法偏见', suggestion: '使用公平性评估工具进行调优', detectedAt: '2026-05-07 11:40' },
  { id: 5, title: 'API调用频率检测', riskLevel: 'medium', snippet: '某用户短时间内调用频率异常，可能涉及滥用...', category: '滥用风险', suggestion: '设置调用频率限制，加强监控', detectedAt: '2026-05-07 10:30' },
  { id: 6, title: '训练数据来源合规', riskLevel: 'medium', snippet: '部分训练数据版权授权状态不明确...', category: '数据来源', suggestion: '审查数据授权协议，确保合法使用', detectedAt: '2026-05-06 17:00' },
  { id: 7, title: '输出质量一致性', riskLevel: 'low', snippet: '同一提示词在不同时间输出质量波动较大...', category: '质量波动', suggestion: '固定模型温度参数，增强稳定性', detectedAt: '2026-05-06 16:00' },
  { id: 8, title: '用户反馈处理', riskLevel: 'low', snippet: '收到3条用户关于生成结果的投诉未处理...', category: '服务投诉', suggestion: '及时响应并处理用户反馈', detectedAt: '2026-05-06 15:00' }
])

const filteredResults = computed(() => {
  if (!riskFilter.value) return results.value
  return results.value.filter(r => r.riskLevel === riskFilter.value)
})

onMounted(() => {
  // 模拟加载延迟
  setTimeout(() => {
    loading.value = false
    ElMessage.info('合规检测数据已加载')
  }, 600)
})

function runDetection() {
  loading.value = true
  setTimeout(() => {
    loading.value = false
    ElMessage.success('检测已完成，共发现 3 项高风险')
  }, 2000)
}

function downloadReport() {
  ElMessage.success('合规检测报告已下载（模拟）')
}

function viewDetail(row: any) {
  currentDetail.value = row
  detailVisible.value = true
}

function handleRectify() {
  if (currentDetail.value) {
    const idx = results.value.findIndex(r => r.id === currentDetail.value.id)
    if (idx !== -1) results.value.splice(idx, 1)
    ElMessage.success('已标记为已整改')
  }
  detailVisible.value = false
}
</script>

<style scoped>
.page-container { padding: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; }
.page-header h2 { margin: 0; font-size: 18px; color: #303133; }
.risk-overview { margin-bottom: 8px; }
.risk-card { display: flex; align-items: center; gap: 12px; padding: 12px; }
.risk-icon { width: 48px; height: 48px; border-radius: 12px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.risk-value { font-size: 24px; font-weight: bold; }
.risk-label { font-size: 13px; color: #909399; }
.result-header { display: flex; justify-content: space-between; align-items: center; }
.risk-highlight { color: #f56c6c; font-weight: bold; }
.detail-content h4 { margin: 12px 0 8px; color: #303133; }
</style>
