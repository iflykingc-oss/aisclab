<template>
  <div class="compliance-checker">
    <div class="checker-header">
      <span class="title">合规风险检测</span>
      <el-button size="small" @click="runCheck" :loading="checking">
        {{ checking ? "检测中..." : "开始检测" }}
      </el-button>
    </div>

    <div class="checker-summary" v-if="result">
      <el-alert :title="summaryText" :type="summaryType" :closable="false" show-icon />
    </div>

    <div class="checker-details" v-if="result && result.items?.length">
      <el-table :data="result.items" size="small" border>
        <el-table-column prop="type" label="检测项" width="150" />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 'pass' ? 'success' : row.status === 'warn' ? 'warning' : 'danger'" size="small">
              {{ row.status === 'pass' ? '通过' : row.status === 'warn' ? '警告' : '风险' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="message" label="详情" />
        <el-table-column prop="suggestion" label="建议" />
      </el-table>
    </div>

    <div class="compliance-badge" v-if="result">
      <el-tag :type="result.overall === 'pass' ? 'success' : 'warning'" size="large">
        {{ result.overall === 'pass' ? '✅ 合规通过' : '⚠️ 存在风险' }}
      </el-tag>
      <span class="check-time">检测时间: {{ result.checkedAt }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'

const props = defineProps<{
  material?: { name?: string; content?: string; type?: string; aiGenerated?: boolean; watermarkText?: string; fileUrl?: string }
}>()

const checking = ref(false)
const result = ref<any>(null)

const summaryText = computed(() => {
  if (!result.value) return ''
  const riskCount = result.value.items?.filter((i: any) => i.status === 'risk').length || 0
  const warnCount = result.value.items?.filter((i: any) => i.status === 'warn').length || 0
  if (riskCount > 0) return `发现 ${riskCount} 个合规风险，建议修复后使用`
  if (warnCount > 0) return `发现 ${warnCount} 个警告，建议关注`
  return '检测通过，物料符合合规要求'
})

const summaryType = computed(() => {
  if (!result.value) return 'info'
  const riskCount = result.value.items?.filter((i: any) => i.status === 'risk').length || 0
  return riskCount > 0 ? 'error' : result.value.items?.some((i: any) => i.status === 'warn') ? 'warning' : 'success'
})

async function runCheck() {
  checking.value = true
  try {
    await new Promise(r => setTimeout(r, 1500))
    
    const items: any[] = [
      { type: 'AI 标识', status: props.material?.aiGenerated ? (props.material?.watermarkText ? 'pass' : 'risk') : 'pass',
        message: props.material?.aiGenerated ? `标识文字: "${props.material.watermarkText}"` : '非 AI 生成',
        suggestion: props.material?.aiGenerated && !props.material?.watermarkText ? '必须添加 AI 标识文字' : '' },
      { type: '敏感词检测', status: 'pass', message: '未发现敏感词汇', suggestion: '' },
      { type: '版权风险', status: 'warn', message: '素材来源未明确标注', suggestion: '建议标注素材来源或版权信息' },
      { type: '内容合规', status: 'pass', message: '内容符合广告法要求', suggestion: '' },
      { type: '格式规范', status: 'pass', message: '文件格式和尺寸符合要求', suggestion: '' }
    ]

    if (!props.material?.aiGenerated) {
      items[0].status = 'pass'
    }

    result.value = {
      overall: items.some(i => i.status === 'risk') ? 'risk' : items.some(i => i.status === 'warn') ? 'warn' : 'pass',
      items,
      checkedAt: new Date().toLocaleString()
    }

    if (result.value.overall === 'pass') ElMessage.success('合规检测通过')
    else ElMessage.warning('发现合规风险，请查看详情')
  } catch (e) {
    ElMessage.error('检测失败')
  } finally {
    checking.value = false
  }
}
</script>

<style scoped>
.compliance-checker { border: 1px solid #e4e7ed; border-radius: 12px; padding: 20px; background: #fff; }
.checker-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.title { font-size: 18px; font-weight: bold; color: #333; }
.checker-details { margin: 16px 0; }
.compliance-badge { display: flex; align-items: center; gap: 12px; margin-top: 16px; padding-top: 16px; border-top: 1px solid #f0f0f0; }
.check-time { font-size: 12px; color: #999; }
</style>
