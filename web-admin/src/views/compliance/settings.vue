<script setup lang="ts">
import { ref, reactive, onMounted } from "vue"
import { ElMessage, ElMessageBox } from "element-plus"
import { Setting, Plus, Delete, Warning } from "@element-plus/icons-vue"
import {
  getComplianceSettings,
  updateComplianceSettings,
  getSensitiveWords,
  addSensitiveWord,
  removeSensitiveWord,
  type ComplianceSettings
} from "@/api/compliance"

defineOptions({ name: "ComplianceSettings" })

const loading = ref(false)
const saving = ref(false)

const settings = reactive<ComplianceSettings>({
  blockDuplicate: false,
  aiSecondReview: true,
  sensitiveWordScan: true,
  autoRejectHighRisk: false,
  customSensitiveWords: []
})

// Sensitive words management
const builtinWords = ref<string[]>([])
const newWord = ref("")
const addingWord = ref(false)

async function fetchSettings() {
  loading.value = true
  try {
    const [settingsRes, wordsRes] = await Promise.all([
      getComplianceSettings(),
      getSensitiveWords()
    ])
    if (settingsRes) {
      Object.assign(settings, settingsRes)
    }
    if (wordsRes) {
      builtinWords.value = wordsRes.builtin || []
      settings.customSensitiveWords = wordsRes.custom || []
    }
  } catch (e: any) {
    ElMessage.error(e?.message || "加载设置失败")
  } finally {
    loading.value = false
  }
}

async function handleSave() {
  saving.value = true
  try {
    await updateComplianceSettings({
      blockDuplicate: settings.blockDuplicate,
      aiSecondReview: settings.aiSecondReview,
      sensitiveWordScan: settings.sensitiveWordScan,
      autoRejectHighRisk: settings.autoRejectHighRisk
    })
    ElMessage.success("设置已保存")
  } catch (e: any) {
    ElMessage.error(e?.message || "保存失败")
  } finally {
    saving.value = false
  }
}

async function handleAddWord() {
  const word = newWord.value.trim()
  if (!word) {
    ElMessage.warning("请输入敏感词")
    return
  }
  if (settings.customSensitiveWords.includes(word)) {
    ElMessage.warning("该词已存在")
    return
  }
  addingWord.value = true
  try {
    await addSensitiveWord(word)
    settings.customSensitiveWords.push(word)
    newWord.value = ""
    ElMessage.success("添加成功")
  } catch (e: any) {
    ElMessage.error(e?.message || "添加失败")
  } finally {
    addingWord.value = false
  }
}

async function handleRemoveWord(word: string) {
  try {
    await ElMessageBox.confirm(`确定删除敏感词「${word}」？`, "确认删除", { type: "warning" })
    await removeSensitiveWord(word)
    settings.customSensitiveWords = settings.customSensitiveWords.filter(w => w !== word)
    ElMessage.success("删除成功")
  } catch (e: any) {
    if (e !== "cancel") ElMessage.error(e?.message || "删除失败")
  }
}

onMounted(fetchSettings)
</script>

<template>
  <div class="settings-page" v-loading="loading">
    <div class="page-header">
      <h2><el-icon><Setting /></el-icon> 合规规则配置</h2>
      <span class="sub">配置素材查重拦截、AI 内容二审开关、敏感词库管理</span>
    </div>

    <!-- Main settings -->
    <el-card>
      <template #header>
        <span style="font-weight: 600">合规策略</span>
      </template>

      <el-form label-width="200px" label-position="left">
        <el-form-item>
          <template #label>
            <div>
              <div style="font-weight: 500">重复素材拦截</div>
              <div style="color: #909399; font-size: 12px">开启后相似度 > 90% 的素材将被拦截上传</div>
            </div>
          </template>
          <el-switch v-model="settings.blockDuplicate" />
        </el-form-item>

        <el-divider />

        <el-form-item>
          <template #label>
            <div>
              <div style="font-weight: 500">AI 内容人工二审</div>
              <div style="color: #909399; font-size: 12px">AI 生成的海报/文案必须经过人工审核后才能发布</div>
            </div>
          </template>
          <el-switch v-model="settings.aiSecondReview" />
        </el-form-item>

        <el-divider />

        <el-form-item>
          <template #label>
            <div>
              <div style="font-weight: 500">敏感词自动扫描</div>
              <div style="color: #909399; font-size: 12px">上传素材时自动扫描文本敏感词</div>
            </div>
          </template>
          <el-switch v-model="settings.sensitiveWordScan" />
        </el-form-item>

        <el-divider />

        <el-form-item>
          <template #label>
            <div>
              <div style="font-weight: 500">高风险自动驳回</div>
              <div style="color: #909399; font-size: 12px">发现高风险敏感词时自动驳回，不进入人工审核</div>
            </div>
          </template>
          <el-switch v-model="settings.autoRejectHighRisk" />
        </el-form-item>

        <el-divider />

        <el-form-item>
          <el-button type="primary" :loading="saving" @click="handleSave">
            保存设置
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- Sensitive words management -->
    <el-card style="margin-top: 20px">
      <template #header>
        <div style="display: flex; justify-content: space-between; align-items: center">
          <span style="font-weight: 600">敏感词库管理</span>
          <el-tag type="info" size="small">内置 {{ builtinWords.length }} 词 + 自定义 {{ settings.customSensitiveWords.length }} 词</el-tag>
        </div>
      </template>

      <!-- Add word -->
      <div class="add-word-bar">
        <el-input name="field"
          v-model="newWord"
          placeholder="输入敏感词后回车添加"
          style="width: 300px"
          @keyup.enter="handleAddWord"
        >
          <template #append>
            <el-button :loading="addingWord" @click="handleAddWord">
              <el-icon><Plus /></el-icon> 添加
            </el-button>
          </template>
        </el-input>
      </div>

      <!-- Builtin words (readonly) -->
      <div class="word-section">
        <h4>内置敏感词库（广告法违禁词、涉政涉黄涉暴涉毒涉赌）</h4>
        <div class="word-tags">
          <el-tag
            v-for="word in builtinWords"
            :key="word"
            type="danger"
            size="small"
            effect="plain"
            class="word-tag"
          >
            {{ word }}
          </el-tag>
        </div>
      </div>

      <el-divider />

      <!-- Custom words -->
      <div class="word-section">
        <h4>自定义敏感词</h4>
        <div v-if="settings.customSensitiveWords.length" class="word-tags">
          <el-tag
            v-for="word in settings.customSensitiveWords"
            :key="word"
            type="warning"
            size="small"
            closable
            class="word-tag"
            @close="handleRemoveWord(word)"
          >
            {{ word }}
          </el-tag>
        </div>
        <el-empty v-else description="暂无自定义敏感词" :image-size="60" />
      </div>

      <el-alert
        style="margin-top: 16px"
        type="info"
        :closable="false"
        show-icon
      >
        <template #title>
          <span style="font-size: 13px">
            提示：自定义敏感词会与内置词库合并使用。点击标签上的 × 可删除自定义词。
          </span>
        </template>
      </el-alert>
    </el-card>
  </div>
</template>

<style scoped lang="scss">
.settings-page {
  padding: 20px;
}
.page-header {
  margin-bottom: 20px;
  h2 {
    margin: 0 0 8px;
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .sub {
    color: #909399;
    font-size: 13px;
  }
}
.add-word-bar {
  margin-bottom: 20px;
}
.word-section {
  h4 {
    margin: 0 0 12px;
    color: #303133;
    font-size: 14px;
  }
}
.word-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.word-tag {
  cursor: default;
}
</style>
