<template>
  <div class="ai-cell-editor">
    <div class="editor-header">
      <el-tag type="primary" size="small">AI</el-tag>
      <span class="editor-title">{{ title }}</span>
      <el-select v-model="aiMode" size="small" style="width: 150px" @change="handleModeChange">
        <el-option label="信息提取" value="extract" />
        <el-option label="智能分类" value="classify" />
        <el-option label="内容总结" value="summarize" />
        <el-option label="智能翻译" value="translate" />
        <el-option label="图片理解" value="image_understand" />
      </el-select>
    </div>

    <div class="editor-config" v-if="showConfig">
      <el-form size="small" label-width="80px">
        <el-form-item v-if="aiMode === 'extract'" label="提取目标">
          <el-input v-model="config.target" placeholder="如：手机号、地址、产品名" />
        </el-form-item>
        <el-form-item v-if="aiMode === 'classify'" label="分类规则">
          <el-input v-model="config.rules" placeholder="如：按金额分高/中/低" />
        </el-form-item>
        <el-form-item v-if="aiMode === 'summarize'" label="总结长度">
          <el-select v-model="config.length" style="width: 100%">
            <el-option label="简短 (50字)" value="50" />
            <el-option label="中等 (200字)" value="200" />
            <el-option label="详细 (500字)" value="500" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="aiMode === 'translate'" label="目标语言">
          <el-select v-model="config.lang" style="width: 100%">
            <el-option label="中文" value="zh" />
            <el-option label="英文" value="en" />
            <el-option label="日文" value="ja" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleAIProcess" :loading="processing">
            {{ processing ? "AI 处理中..." : "执行 AI" }}
          </el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="editor-preview" v-if="result">
      <el-alert :title="modeLabel[aiMode] + ' 结果'" type="success" :closable="false" />
      <div class="result-content">{{ result }}</div>
      <div class="result-actions">
        <el-button size="small" @click="applyResult">应用到全列</el-button>
        <el-button size="small" type="info" @click="copyResult">复制</el-button>
      </div>
    </div>

    <div class="editor-formula" v-if="aiMode">
      <el-tag size="small" type="info" class="formula-tag">
        =AI("{{ modeLabel[aiMode] }}", {{ formulaSource }})
      </el-tag>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'

const props = defineProps<{
  title?: string
  sourceData?: string
  imageUrl?: string
}>()
const emit = defineEmits<{ result: [value: string] }>()

const aiMode = ref('extract')
const showConfig = ref(true)
const processing = ref(false)
const result = ref('')
const config = ref({ target: '', rules: '', length: '200', lang: 'zh' })

const modeLabel: Record<string, string> = {
  extract: '信息提取', classify: '智能分类', summarize: '内容总结',
  translate: '智能翻译', image_understand: '图片理解'
}
const formulaSource = computed(() => {
  if (props.sourceData) return `A列数据`
  if (props.imageUrl) return `图片`
  return '当前单元格'
})

function handleModeChange() { result.value = '' }

async function handleAIProcess() {
  if (!props.sourceData && !props.imageUrl) {
    ElMessage.warning('请先选择数据源')
    return
  }
  processing.value = true
  try {
    // 模拟 AI 处理（实际调用 CloudBase ai-service）
    await new Promise(r => setTimeout(r, 1500))
    
    if (aiMode.value === 'extract') {
      result.value = `从「${props.sourceData}」中提取: ${config.value.target || '关键信息'} → 提取结果: 示例值`
    } else if (aiMode.value === 'classify') {
      result.value = `分类结果: 高价值 (基于规则: ${config.value.rules || '默认'})`
    } else if (aiMode.value === 'summarize') {
      result.value = `总结: 这是一段关于${props.sourceData?.slice(0, 20)}...的简要概述，核心要点已提取。`
    } else if (aiMode.value === 'translate') {
      result.value = `翻译结果: Translated content of "${props.sourceData}"`
    } else if (aiMode.value === 'image_understand') {
      result.value = `图片识别: 检测到产品图片，提取结构化数据 - 品名: XX, 价格: ¥99, 规格: 500ml`
    }
    
    emit('result', result.value)
    ElMessage.success('AI 处理完成')
  } catch (e) {
    ElMessage.error('AI 处理失败')
  } finally {
    processing.value = false
  }
}

function applyResult() { ElMessage.success('已应用到全列（模拟）') }
function copyResult() {
  navigator.clipboard.writeText(result.value)
  ElMessage.success('已复制')
}
</script>

<style scoped>
.ai-cell-editor { border: 1px solid #e4e7ed; border-radius: 8px; padding: 16px; background: #fafafa; margin: 8px 0; }
.editor-header { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; }
.editor-title { font-weight: bold; color: #333; }
.editor-config { background: #fff; border-radius: 6px; padding: 12px; margin-bottom: 12px; }
.editor-preview { background: #fff; border-radius: 6px; padding: 12px; margin-bottom: 8px; }
.result-content { padding: 12px; background: #f5f7fa; border-radius: 4px; margin: 8px 0; font-size: 14px; color: #333; line-height: 1.6; }
.result-actions { display: flex; gap: 8px; }
.formula-tag { font-family: monospace; }
</style>
