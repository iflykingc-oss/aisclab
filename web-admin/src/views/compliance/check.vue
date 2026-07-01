<script setup lang="ts">
import { ref, reactive } from "vue"
import { ElMessage, ElMessageBox } from "element-plus"
import {
  Document,
  Upload,
  CircleCheck,
  CircleClose,
  Warning,
  Search,
  CopyDocument
} from "@element-plus/icons-vue"
import {
  checkDuplicate,
  scanText,
  scanImage,
  createReview,
  type DuplicateResult,
  type TextScanResult
} from "@/api/compliance"

defineOptions({ name: "ComplianceCheck" })

const activeTab = ref("text")
const checking = ref(false)

// Text scan state
const textContent = ref("")
const textResult = ref<TextScanResult | null>(null)

// Image scan state
const imagePreview = ref("")
const imageBase64 = ref("")
const imageFileName = ref("")
const imageResult = ref<TextScanResult | null>(null)

// Duplicate check state
const dupImagePreview = ref("")
const dupImageBase64 = ref("")
const dupResult = ref<DuplicateResult | null>(null)

// --- Text scan ---
async function handleTextScan() {
  if (!textContent.value.trim()) {
    ElMessage.warning("请输入需要检测的文案内容")
    return
  }
  checking.value = true
  try {
    const res = await scanText({ text: textContent.value })
    textResult.value = res
    res.passed
      ? ElMessage.success("文案检测通过")
      : ElMessage.warning("发现敏感内容")
  } catch (e: any) {
    ElMessage.error(e?.message || "检测失败")
  } finally {
    checking.value = false
  }
}

// --- Image scan ---
function handleImageSelect(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file || !file.type.startsWith("image/")) return
  imageFileName.value = file.name
  const reader = new FileReader()
  reader.onload = (ev) => {
    imagePreview.value = ev.target?.result as string
    imageBase64.value = (ev.target?.result as string).split(",")[1] || ""
  }
  reader.readAsDataURL(file)
}

async function handleImageScan() {
  if (!imageBase64.value) {
    ElMessage.warning("请先上传图片")
    return
  }
  checking.value = true
  try {
    const res = await scanImage({ imageBase64: imageBase64.value })
    imageResult.value = res
    res.passed
      ? ElMessage.success("图片检测通过")
      : ElMessage.warning("图片存在合规风险")
  } catch (e: any) {
    ElMessage.error(e?.message || "检测失败")
  } finally {
    checking.value = false
  }
}

// --- Duplicate check ---
function handleDupImageSelect(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file || !file.type.startsWith("image/")) return
  const reader = new FileReader()
  reader.onload = (ev) => {
    dupImagePreview.value = ev.target?.result as string
    dupImageBase64.value = (ev.target?.result as string).split(",")[1] || ""
  }
  reader.readAsDataURL(file)
}

async function handleDuplicateCheck() {
  if (!dupImageBase64.value) {
    ElMessage.warning("请先上传图片")
    return
  }
  checking.value = true
  try {
    const res = await checkDuplicate({ imageBase64: dupImageBase64.value })
    dupResult.value = res
    if (res.isDuplicate) {
      ElMessage.warning(res.message)
    } else {
      ElMessage.success("未发现重复素材")
    }
  } catch (e: any) {
    ElMessage.error(e?.message || "查重失败")
  } finally {
    checking.value = false
  }
}

function clearImage(type: "scan" | "dup") {
  if (type === "scan") {
    imagePreview.value = ""
    imageBase64.value = ""
    imageFileName.value = ""
    imageResult.value = null
  } else {
    dupImagePreview.value = ""
    dupImageBase64.value = ""
    dupResult.value = null
  }
}

function sevColor(s: string) {
  if (s === "high") return "danger"
  if (s === "medium") return "warning"
  return "info"
}

function sevIcon(s: string) {
  if (s === "high") return CircleClose
  if (s === "medium") return Warning
  return CircleCheck
}

function typeLabel(t: string) {
  const map: Record<string, string> = {
    advertising: "广告违禁词",
    political: "涉政敏感",
    violent: "暴力恐怖",
    gambling: "涉赌",
    drugs: "涉毒",
    privacy: "隐私信息",
    link: "外部链接",
    pricing: "价格信息",
    duplicate: "重复素材",
    quality: "图片质量"
  }
  return map[t] || t
}

async function triggerReview() {
  const text = textContent.value || "图片素材"
  try {
    await createReview({
      materialId: "manual_" + Date.now(),
      materialName: "手动提交审核",
      materialType: textContent.value ? "text" : "image",
      content: text.substring(0, 500)
    })
    ElMessage.success("已提交至审核池")
  } catch {
    ElMessage.error("提交审核失败")
  }
}
</script>

<template>
  <div class="compliance-page">
    <div class="page-header">
      <h2><el-icon><Search /></el-icon> 版权 & 内容合规检测</h2>
      <span class="sub">素材查重、敏感词扫描、图片安全检测 — 上传即检</span>
    </div>

    <el-card>
      <el-tabs v-model="activeTab">
        <!-- Text scan -->
        <el-tab-pane label="文案敏感词检测" name="text">
          <el-input name="field"
            v-model="textContent"
            type="textarea"
            :rows="8"
            placeholder="粘贴需要检测的文案内容，支持广告法违禁词、涉政涉黄等敏感词检测..."
            style="margin-bottom: 16px"
          />
          <div class="action-bar">
            <el-button type="primary" :loading="checking" @click="handleTextScan">
              <el-icon><Search /></el-icon> 开始检测
            </el-button>
            <el-button
              v-if="textResult && !textResult.passed"
              type="warning"
              @click="triggerReview"
            >
              <el-icon><CopyDocument /></el-icon> 提交人工审核
            </el-button>
          </div>

          <!-- Text result -->
          <div v-if="textResult" class="result-section">
            <el-alert
              :type="textResult.passed ? 'success' : 'error'"
              :title="textResult.passed ? '检测通过' : '发现敏感内容'"
              :description="textResult.summary"
              :closable="false"
              show-icon
            />
            <div v-if="textResult.issues?.length" class="issues-list">
              <el-table :data="textResult.issues" border stripe size="small">
                <el-table-column label="类型" width="120">
                  <template #default="{ row }">
                    <el-tag :type="sevColor(row.severity)" size="small">{{ typeLabel(row.type) }}</el-tag>
                  </template>
                </el-table-column>
                <el-table-column prop="word" label="匹配内容" />
                <el-table-column label="风险等级" width="100">
                  <template #default="{ row }">
                    <el-tag :type="sevColor(row.severity)" size="small">{{ row.severity === 'high' ? '高' : row.severity === 'medium' ? '中' : '低' }}</el-tag>
                  </template>
                </el-table-column>
              </el-table>
            </div>
            <div class="score-bar">
              <span>合规评分</span>
              <el-progress
                :percentage="textResult.score"
                :stroke-width="14"
                :color="textResult.score >= 80 ? '#67C23A' : textResult.score >= 50 ? '#E6A23C' : '#F56C6C'"
              />
            </div>
          </div>
        </el-tab-pane>

        <!-- Image scan -->
        <el-tab-pane label="图片安全检测" name="image">
          <div class="image-area">
            <div v-if="imagePreview" class="img-prev">
              <img :src="imagePreview" :alt="imageFileName" />
              <div class="img-actions">
                <el-button type="danger" text size="small" @click="clearImage('scan')">
                  清除图片
                </el-button>
              </div>
            </div>
            <div v-else class="upload-hint">
              <el-icon :size="40"><Upload /></el-icon>
              <p>上传需要检测的图片</p>
              <input type="file" accept="image/*" hidden @change="handleImageSelect" />
              <el-button type="primary" @click="($event.target as HTMLElement)?.parentElement?.querySelector('input')?.click()">
                选择图片
              </el-button>
            </div>
            <el-button
              type="primary"
              :loading="checking"
              :disabled="!imageBase64"
              @click="handleImageScan"
            >
              <el-icon><Search /></el-icon> 开始检测
            </el-button>
          </div>

          <!-- Image result -->
          <div v-if="imageResult" class="result-section">
            <el-alert
              :type="imageResult.passed ? 'success' : 'error'"
              :title="imageResult.passed ? '图片检测通过' : '图片存在风险'"
              :description="imageResult.summary"
              :closable="false"
              show-icon
            />
            <div v-if="imageResult.issues?.length" class="issues-list">
              <el-timeline>
                <el-timeline-item
                  v-for="(issue, i) in imageResult.issues"
                  :key="i"
                  :type="sevColor(issue.severity)"
                  :icon="sevIcon(issue.severity)"
                >
                  <p><strong>[{{ typeLabel(issue.type) }}]</strong> {{ issue.description }}</p>
                  <p v-if="issue.suggestion" class="suggestion">建议: {{ issue.suggestion }}</p>
                </el-timeline-item>
              </el-timeline>
            </div>
            <div class="score-bar">
              <span>合规评分</span>
              <el-progress
                :percentage="imageResult.score"
                :stroke-width="14"
                :color="imageResult.score >= 80 ? '#67C23A' : imageResult.score >= 50 ? '#E6A23C' : '#F56C6C'"
              />
            </div>
          </div>
        </el-tab-pane>

        <!-- Duplicate check -->
        <el-tab-pane label="素材查重" name="duplicate">
          <el-alert
            title="基于感知哈希算法 (pHash) 检测重复素材"
            description="上传图片后自动比对素材库，相似度 > 90% 将提示重复风险"
            type="info"
            :closable="false"
            show-icon
            style="margin-bottom: 16px"
          />
          <div class="image-area">
            <div v-if="dupImagePreview" class="img-prev">
              <img :src="dupImagePreview" alt="查重图片" />
              <div class="img-actions">
                <el-button type="danger" text size="small" @click="clearImage('dup')">
                  清除图片
                </el-button>
              </div>
            </div>
            <div v-else class="upload-hint">
              <el-icon :size="40"><Upload /></el-icon>
              <p>上传需要查重的图片素材</p>
              <input type="file" accept="image/*" hidden @change="handleDupImageSelect" />
              <el-button type="primary" @click="($event.target as HTMLElement)?.parentElement?.querySelector('input')?.click()">
                选择图片
              </el-button>
            </div>
            <el-button
              type="primary"
              :loading="checking"
              :disabled="!dupImageBase64"
              @click="handleDuplicateCheck"
            >
              <el-icon><Search /></el-icon> 开始查重
            </el-button>
          </div>

          <!-- Duplicate result -->
          <div v-if="dupResult" class="result-section">
            <el-alert
              :type="dupResult.isDuplicate ? 'warning' : 'success'"
              :title="dupResult.isDuplicate ? '发现重复素材' : '未发现重复'"
              :description="dupResult.message"
              :closable="false"
              show-icon
            />
            <div v-if="dupResult.isDuplicate" class="dup-list">
              <el-table :data="dupResult.duplicates" border stripe size="small" style="margin-top: 12px">
                <el-table-column prop="material_name" label="素材名称" />
                <el-table-column prop="material_id" label="素材ID" width="220" />
                <el-table-column label="相似度" width="120">
                  <template #default="{ row }">
                    <el-tag :type="row.similarity >= 95 ? 'danger' : 'warning'" size="small">
                      {{ row.similarity }}%
                    </el-tag>
                  </template>
                </el-table-column>
              </el-table>
              <div v-if="dupResult.blocked" class="block-notice">
                <el-alert type="error" title="重复上传已被拦截" description="系统已配置拦截重复上传，请联系管理员或选择覆盖" :closable="false" show-icon />
              </div>
            </div>
          </div>
        </el-tab-pane>
      </el-tabs>
    </el-card>
  </div>
</template>

<style scoped lang="scss">
.compliance-page {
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
.action-bar {
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
}
.image-area {
  text-align: center;
  padding: 20px 0;
}
.img-prev {
  margin-bottom: 16px;
  img {
    max-width: 100%;
    max-height: 400px;
    border-radius: 8px;
  }
  .img-actions {
    margin-top: 8px;
  }
}
.upload-hint {
  color: #909399;
  padding: 40px 0;
}
.result-section {
  margin-top: 24px;
}
.issues-list {
  margin-top: 16px;
}
.score-bar {
  margin-top: 16px;
  display: flex;
  align-items: center;
  gap: 12px;
  font-weight: 600;
  .el-progress {
    flex: 1;
  }
}
.suggestion {
  color: #606266;
  font-size: 13px;
  margin: 4px 0 0;
}
.dup-list {
  margin-top: 12px;
}
.block-notice {
  margin-top: 12px;
}
</style>
