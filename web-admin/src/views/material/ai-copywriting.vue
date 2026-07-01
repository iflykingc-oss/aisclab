<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="page-header">
          <h2>AI 文案生成</h2>
          <el-breadcrumb separator="/">
            <el-breadcrumb-item :to="{ path: '/material' }">素材管理</el-breadcrumb-item>
            <el-breadcrumb-item>AI 文案</el-breadcrumb-item>
          </el-breadcrumb>
        </div>
      </template>

      <div class="copy-layout">
        <!-- Left: input + parameters -->
        <div class="copy-left">
          <!-- 输入区 -->
          <el-form :model="form" label-position="top" class="input-section">
            <el-form-item label="文案主题">
              <el-input v-model="form.topic" placeholder="请输入文案主题，如：春季促销、新品发布" clearable />
            </el-form-item>
            <el-form-item label="关键词">
              <el-select v-model="form.keywords" multiple filterable allow-create placeholder="输入关键词后回车" style="width: 100%">
                <el-option label="促销" value="促销" />
                <el-option label="新品" value="新品" />
                <el-option label="限时折扣" value="限时折扣" />
                <el-option label="会员专享" value="会员专享" />
                <el-option label="满减" value="满减" />
                <el-option label="爆款" value="爆款" />
                <el-option label="清仓" value="清仓" />
              </el-select>
            </el-form-item>
            <el-form-item label="产品描述（可选）">
              <el-input
                v-model="form.description"
                type="textarea"
                :rows="3"
                placeholder="简要描述产品特点、优势，帮助 AI 生成更精准的文案"
              />
            </el-form-item>
          </el-form>

          <!-- 参数调节面板 -->
          <div class="params-panel">
            <h4 class="panel-title">⚙️ 参数调节</h4>
            <el-form label-position="left" label-width="60px">
              <el-form-item label="语气">
                <el-radio-group v-model="form.tone">
                  <el-radio-button value="professional">🎩 专业</el-radio-button>
                  <el-radio-button value="humorous">😄 幽默</el-radio-button>
                  <el-radio-button value="friendly">🤗 亲切</el-radio-button>
                </el-radio-group>
              </el-form-item>
              <el-form-item label="长度">
                <el-radio-group v-model="form.length">
                  <el-radio-button value="short">短</el-radio-button>
                  <el-radio-button value="medium">中</el-radio-button>
                  <el-radio-button value="long">长</el-radio-button>
                </el-radio-group>
              </el-form-item>
              <el-form-item label="数量">
                <el-input-number v-model="form.count" :min="1" :max="10" size="small" style="width: 120px" />
              </el-form-item>
            </el-form>
          </div>

          <!-- 操作按钮 -->
          <div class="action-buttons">
            <el-button type="primary" :loading="generating" @click="handleGenerate" style="flex: 1">
              <el-icon><MagicStick /></el-icon> {{ generating ? '生成中...' : '生成文案' }}
            </el-button>
            <el-button @click="resetForm">重置</el-button>
          </div>

          <!-- 生成步骤条 -->
          <div v-if="generating" class="steps-section">
            <el-steps :active="currentStep" finish-status="success" direction="vertical" size="small">
              <el-step title="正在构思" description="分析主题与关键词，确定文案方向" />
              <el-step title="正在撰写" description="根据参数生成多版本文案" />
              <el-step title="正在润色" description="优化表达，调整语气和风格" />
              <el-step title="完成" description="文案已生成完毕" />
            </el-steps>
          </div>
        </div>

        <!-- Right: results -->
        <div class="copy-right">
          <div v-if="results.length > 0" class="results-section">
            <div class="results-header">
              <h3>生成结果（{{ results.length }} 条）</h3>
              <div class="results-actions">
                <el-button size="small" @click="copyAll">
                  <el-icon><CopyDocument /></el-icon> 全部复制
                </el-button>
                <el-button size="small" @click="handleGenerate">
                  <el-icon><RefreshRight /></el-icon> 重新生成
                </el-button>
                <el-button size="small" type="success" @click="saveAllToLibrary">
                  <el-icon><Download /></el-icon> 保存到素材库
                </el-button>
              </div>
            </div>
            <el-card v-for="(item, index) in results" :key="index" class="result-card" shadow="hover">
              <div class="result-header">
                <div class="result-tags">
                  <el-tag type="primary" size="small">#{{ index + 1 }}</el-tag>
                  <el-tag :type="toneType(item.tone)" size="small">{{ toneLabel(item.tone) }}</el-tag>
                  <el-tag v-if="item.length" size="small">{{ lengthLabel(item.length) }}</el-tag>
                </div>
                <div class="result-actions">
                  <el-button link type="primary" size="small" @click="copySingle(item.content)">
                    <el-icon><CopyDocument /></el-icon> 复制
                  </el-button>
                  <el-button link type="warning" size="small" @click="saveToLibrary(item.content)">
                    <el-icon><Download /></el-icon> 保存
                  </el-button>
                  <el-button link type="danger" size="small" @click="deleteResult(index)">
                    <el-icon><Delete /></el-icon> 删除
                  </el-button>
                </div>
              </div>
              <div class="result-content">
                <p v-for="(para, pi) in splitParagraphs(item.content)" :key="pi">{{ para }}</p>
              </div>
            </el-card>
          </div>

          <el-empty v-else-if="!generating" description="请输入主题和关键词，点击生成按钮开始创作">
            <template #image>
              <el-icon :size="80" color="#C0C4CC"><MagicStick /></el-icon>
            </template>
          </el-empty>

          <!-- Generating skeleton -->
          <div v-if="generating" class="generating-skeleton">
            <el-card v-for="i in form.count" :key="i" class="result-card skeleton-card">
              <div class="skeleton-header">
                <el-tag size="small">#{{ i }}</el-tag>
                <span class="skeleton-line short"></span>
              </div>
              <div class="skeleton-line"></div>
              <div class="skeleton-line"></div>
              <div class="skeleton-line long"></div>
            </el-card>
          </div>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { MagicStick, CopyDocument, Delete, RefreshRight, Download } from '@element-plus/icons-vue'

interface CopywritingResult {
  content: string
  tone: string
  length: string
}

const form = reactive({
  topic: '',
  keywords: [] as string[],
  description: '',
  tone: 'professional',
  length: 'medium',
  count: 3
})

const generating = ref(false)
const currentStep = ref(0)
const results = ref<CopywritingResult[]>([])

const toneMap: Record<string, string> = {
  professional: '专业',
  humorous: '幽默',
  friendly: '亲切'
}

const lengthMap: Record<string, string> = {
  short: '短',
  medium: '中',
  long: '长'
}

function toneLabel(tone: string) { return toneMap[tone] || tone }
function lengthLabel(length: string) { return lengthMap[length] || length }
function toneType(tone: string) {
  const map: Record<string, any> = { professional: 'info', humorous: 'warning', friendly: 'success' }
  return map[tone] || ''
}

function splitParagraphs(content: string) {
  return content.split('\n').filter(p => p.trim())
}

// Mock templates with variations based on parameters
function generateMockContent(topic: string, keywords: string[], description: string, tone: string, length: string): string {
  const kw = keywords.length > 0 ? keywords.join('、') : '精选好物'
  const desc = description ? ` — ${description}` : ''

  const tonePrefixes: Record<string, string[]> = {
    professional: [
      `【${topic}】${kw}专题推荐${desc}。基于市场调研与用户画像分析，我们为您精选以下方案：`,
      `尊敬的客户，关于「${topic}」的专项方案已就绪${desc}。核心内容如下：`,
      `📋 ${topic}专业报告${desc}。经过深度分析，我们提供以下推荐方案：`
    ],
    humorous: [
      `🔥 ${topic}来啦！${kw}全都安排上了${desc}！钱包准备好了吗？没有的话...先看看也行 😏`,
      `震惊！${topic}居然${desc}！${kw}低至骨折价，老板说再不卖就要自己用了 😂`,
      `⚠️ 前方高能！${topic}专场${desc}，${kw}价格低到怀疑人生！别问为什么，问就是开心 💃`
    ],
    friendly: [
      `嗨～${topic}活动开始啦 🌸 ${kw}都已经为你准备好了${desc}，来看看有没有你喜欢的吧！`,
      `亲爱的，${topic}专场来咯 ✨ ${kw}每一件都是用心挑选的${desc}，希望你能找到心仪的那一个 💝`,
      `小提醒～${topic}正在进行中 🎉 ${kw}的优惠力度很大哦${desc}，快来看看吧！`
    ]
  }

  const lengthSuffixes: Record<string, string[]> = {
    short: [
      `点击立即查看详情 →`,
      `数量有限，先到先得！`,
      `马上行动，不错过好机会～`
    ],
    medium: [
      `本次活动限时 ${3 + Math.floor(Math.random() * 3)} 天，全场 ${5 + Math.floor(Math.random() * 5)} 折起。${kw}均有优惠，会员额外享受折上折。别犹豫了，快来选购吧！`,
      `即日起至本月底，${topic}全场特惠。精选 ${kw} 等多款热门商品，价格直降 ${20 + Math.floor(Math.random() * 30)}%。新老用户均可参与，分享还有额外奖励哦！`,
      `限时活动进行中！${kw}专属优惠通道已开启${desc}。完成购买还可获得积分奖励，积分可兑换下次购物优惠券。推荐给朋友还能获得额外折扣！`
    ],
    long: [
      `🌟 活动亮点：\n\n1️⃣ ${kw} 全线参与，最低 ${3} 折起\n2️⃣ 会员专属额外 ${5 + Math.floor(Math.random() * 10)}% 优惠\n3️⃣ 满 ${100 + Math.floor(Math.random() * 2) * 100} 减 ${30 + Math.floor(Math.random() * 2) * 10}\n4️⃣ 前 ${100 + Math.floor(Math.random() * 200)} 名下单送限定礼品\n\n⏰ 活动时间：即日起至本月 ${15 + Math.floor(Math.random() * 10)} 日\n📍 参与方式：登录 App → 首页 → ${topic}专区\n\n还在等什么？赶紧叫上朋友一起来抢购吧！分享给好友还能获得额外优惠券哦 💌`,
      `📣 ${topic}重磅来袭！\n\n这次我们为大家准备了超丰富的${desc}：\n\n🎁 **限时折扣** — ${kw} 全部参与，最高立省 ${50 + Math.floor(Math.random() * 30)}%\n🎁 **满减优惠** — 每满 ${200 + Math.floor(Math.random() * 200)} 减 ${50 + Math.floor(Math.random() * 50)}\n🎁 **新用户礼** — 首次下单额外 ${10 + Math.floor(Math.random() * 10)}% OFF\n🎁 **分享有奖** — 邀请好友下单各得优惠券\n\n💡 小贴士：\n- 建议先加入购物车再下单，可以凑单满减\n- 会员用户记得勾选会员折扣\n- 活动库存有限，先到先得\n\n👉 立即前往 ${topic} 专场，开启你的购物之旅！`,
      `🎊 一年一度${topic}盛典！\n\n感谢大家一直以来的支持，这次我们准备了前所未有的优惠力度${desc}：\n\n**第一波** 📅 即日起至第 ${3 + Math.floor(Math.random() * 3)} 天\n→ 早鸟价：全场 ${4} 折，${kw} 优先抢购\n\n**第二波** 📅 第 ${4 + Math.floor(Math.random() * 3)} 天至第 ${7 + Math.floor(Math.random() * 3)} 天\n→ 主力促销：满减叠加、${kw} 热销推荐\n\n**第三波** 📅 最后 ${2 + Math.floor(Math.random() * 2)} 天\n→ 清仓特价：最后一波，错过等明年\n\n🔔 设置提醒，第一时间获取优惠信息！\n💬 有问题随时咨询在线客服～`
    ]
  }

  const prefixes = tonePrefixes[tone] || tonePrefixes.professional
  const suffixes = lengthSuffixes[length] || lengthSuffixes.medium
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)]
  const suffix = suffixes[Math.floor(Math.random() * suffixes.length)]

  return `${prefix}\n\n${suffix}`
}

async function handleGenerate() {
  if (!form.topic) {
    ElMessage.warning('请输入文案主题')
    return
  }

  generating.value = true
  currentStep.value = 0
  results.value = []

  // Step 1: 构思
  await new Promise(r => setTimeout(r, 800))
  currentStep.value = 1

  // Step 2: 撰写
  await new Promise(r => setTimeout(r, 1200))
  currentStep.value = 2

  // Step 3: 润色
  await new Promise(r => setTimeout(r, 800))
  currentStep.value = 3

  // Generate results
  results.value = []
  for (let i = 0; i < form.count; i++) {
    const content = generateMockContent(form.topic, form.keywords, form.description, form.tone, form.length)
    results.value.push({ content, tone: form.tone, length: form.length })
  }

  await new Promise(r => setTimeout(r, 400))
  generating.value = false
  ElMessage.success(`成功生成 ${form.count} 条文案`)
}

function resetForm() {
  form.topic = ''
  form.keywords = []
  form.description = ''
  form.tone = 'professional'
  form.length = 'medium'
  form.count = 3
  results.value = []
  currentStep.value = 0
}

function copySingle(text: string) {
  navigator.clipboard.writeText(text).then(() => {
    ElMessage.success('已复制到剪贴板')
  }).catch(() => {
    ElMessage.error('复制失败，请手动选择复制')
  })
}

function copyAll() {
  const allText = results.value.map((r, i) => `【${i + 1}】[${toneLabel(r.tone)}] ${r.content}`).join('\n\n---\n\n')
  navigator.clipboard.writeText(allText).then(() => {
    ElMessage.success(`已复制全部 ${results.value.length} 条文案`)
  }).catch(() => {
    ElMessage.error('复制失败，请手动选择复制')
  })
}

function saveToLibrary(content: string) {
  // Mock: save to localStorage as material library
  let library = []; try { library = JSON.parse(localStorage.getItem('material-library') || '[]'); } catch { library = []; }
  library.push({
    id: Date.now(),
    type: 'copywriting',
    content,
    topic: form.topic,
    createdAt: new Date().toISOString()
  })
  localStorage.setItem('material-library', JSON.stringify(library))
  ElMessage.success('已保存到素材库')
}

function saveAllToLibrary() {
  let library = []; try { library = JSON.parse(localStorage.getItem('material-library') || '[]'); } catch { library = []; }
  results.value.forEach(r => {
    library.push({
      id: Date.now() + Math.random(),
      type: 'copywriting',
      content: r.content,
      topic: form.topic,
      tone: r.tone,
      length: r.length,
      createdAt: new Date().toISOString()
    })
  })
  localStorage.setItem('material-library', JSON.stringify(library))
  ElMessage.success(`已将 ${results.value.length} 条文案保存到素材库`)
}

function deleteResult(index: number) {
  results.value.splice(index, 1)
  ElMessage.success('已删除')
}
</script>

<style scoped>
.page-container { padding: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; }
.page-header h2 { margin: 0; font-size: 18px; color: #303133; }

.copy-layout { display: flex; gap: 20px; }
.copy-left { width: 400px; flex-shrink: 0; }
.copy-right { flex: 1; min-width: 0; }

.input-section { margin-bottom: 12px; }

.params-panel {
  background: #F5F7FA;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 12px;
}
.panel-title {
  margin: 0 0 12px;
  font-size: 14px;
  color: #303133;
  font-weight: 600;
}

.action-buttons { display: flex; gap: 8px; margin-bottom: 12px; }

.steps-section {
  background: #FAFAFA;
  border: 1px solid #EBEEF5;
  border-radius: 8px;
  padding: 16px;
}

.results-section { margin-top: 0; }
.results-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; flex-wrap: wrap; gap: 8px; }
.results-header h3 { margin: 0; font-size: 16px; color: #303133; }
.results-actions { display: flex; gap: 8px; }

.result-card { margin-bottom: 12px; }
.result-header { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; flex-wrap: wrap; }
.result-tags { display: flex; gap: 6px; }
.result-actions { margin-left: auto; }
.result-content { line-height: 1.8; color: #606266; font-size: 14px; white-space: pre-wrap; }
.result-content p { margin: 4px 0; }

/* Skeleton loading */
.skeleton-card { opacity: 0.7; }
.skeleton-header { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; }
.skeleton-line {
  height: 14px;
  background: linear-gradient(90deg, #F0F0F0 25%, #E8E8E8 50%, #F0F0F0 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
  border-radius: 4px;
  margin-bottom: 8px;
}
.skeleton-line.short { width: 80px; }
.skeleton-line.long { width: 90%; }
@keyframes shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

@media (max-width: 900px) {
  .copy-layout { flex-direction: column; }
  .copy-left { width: 100%; }
}
</style>
