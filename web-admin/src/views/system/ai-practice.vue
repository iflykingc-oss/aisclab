<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="page-header">
          <h2>AI陪练</h2>
          <el-button @click="clearChat">清空对话</el-button>
        </div>
      </template>

      <el-row :gutter="16">
        <!-- 对话场景选择 -->
        <el-col :span="5">
          <el-card shadow="never">
            <template #header><span>陪练场景</span></template>
            <div v-for="scene in scenes" :key="scene.id" class="scene-item" :class="{ active: activeScene === scene.id }" @click="selectScene(scene)">
              <el-icon><ChatDotRound /></el-icon>
              <div>
                <strong>{{ scene.name }}</strong>
                <p>{{ scene.desc }}</p>
              </div>
            </div>
          </el-card>
        </el-col>

        <!-- 聊天窗口 -->
        <el-col :span="12">
          <el-card shadow="never" class="chat-card">
            <div class="chat-messages" ref="chatRef">
              <div v-for="(msg, i) in messages" :key="i" :class="['message', msg.role]">
                <el-avatar :size="32" :style="{ background: msg.role === 'user' ? '#409eff' : '#67c23a' }">
                  {{ msg.role === 'user' ? '我' : 'AI' }}
                </el-avatar>
                <div class="bubble">{{ msg.content }}</div>
              </div>
            </div>
            <div class="chat-input">
              <el-input v-model="inputText" placeholder="输入消息开始陪练..." @keyup.enter="sendMessage" />
              <el-button type="primary" @click="sendMessage" :disabled="!inputText.trim()">发送</el-button>
            </div>
          </el-card>
        </el-col>

        <!-- 评分面板 -->
        <el-col :span="7">
          <el-card shadow="never">
            <template #header><span>评分面板</span></template>
            <el-descriptions :column="1" border v-if="scoreData">
              <el-descriptions-item label="综合评分">
                <el-rate v-model="scoreData.overall" disabled show-score text-color="#ff9900" />
              </el-descriptions-item>
              <el-descriptions-item label="表达流畅度">{{ scoreData.fluency }}/10</el-descriptions-item>
              <el-descriptions-item label="专业准确度">{{ scoreData.accuracy }}/10</el-descriptions-item>
              <el-descriptions-item label="应变能力">{{ scoreData.adaptability }}/10</el-descriptions-item>
            </el-descriptions>
            <el-empty v-else description="完成陪练后显示评分" :image-size="80" />

            <el-divider />
            <h4>改进建议</h4>
            <ul class="suggestions">
              <li v-for="(s, i) in suggestions" :key="i">{{ s }}</li>
            </ul>

            <el-button type="primary" style="width: 100%; margin-top: 12px" @click="submitScore">提交评分</el-button>
          </el-card>
        </el-col>
      </el-row>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, nextTick, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { ChatDotRound } from '@element-plus/icons-vue'

const activeScene = ref(1)
const inputText = ref('')
const chatRef = ref<HTMLElement>()

const scenes = ref([
  { id: 1, name: '客户咨询', desc: '模拟客户产品咨询场景' },
  { id: 2, name: '投诉处理', desc: '练习客户投诉应对技巧' },
  { id: 3, name: '销售谈判', desc: '提升销售沟通能力' },
  { id: 4, name: '产品演示', desc: 'AI辅助产品演示练习' }
])

const messages = ref([
  { role: 'ai', content: '你好！我是你的AI陪练助手。当前场景：客户咨询。请开始你的演练吧！' }
])

const scoreData = reactive({ overall: 4, fluency: 8, accuracy: 7, adaptability: 6 })
const suggestions = ref([
  '回答客户问题时可以增加具体数据支撑',
  '注意语速和语调的把控，保持专业亲切',
  '遇到不确定的问题可以先记录后回复'
])

onMounted(() => { ElMessage.info('AI陪练已就绪，选择场景开始练习') })

function selectScene(scene: any) {
  activeScene.value = scene.id
  messages.value = [{ role: 'ai', content: `场景已切换至「${scene.name}」。${scene.desc}，请开始练习！` }]
  ElMessage.info(`已切换至场景: ${scene.name}`)
}

async function sendMessage() {
  if (!inputText.value.trim()) return
  const userMsg = inputText.value.trim()
  messages.value.push({ role: 'user', content: userMsg })
  inputText.value = ''

  // 模拟AI回复
  setTimeout(() => {
    const replies = [
      '很好的回答！不过可以尝试更具体地介绍产品优势。',
      '你的应对方式不错，建议增加一些数据佐证。',
      '客户可能会有进一步追问，请准备更详细的信息。',
      '表达方式很好，继续保持这种专业的态度。'
    ]
    messages.value.push({ role: 'ai', content: replies[Math.floor(Math.random() * replies.length)] })
    nextTick(() => { if (chatRef.value) chatRef.value.scrollTop = chatRef.value.scrollHeight })
  }, 800)

  nextTick(() => { if (chatRef.value) chatRef.value.scrollTop = chatRef.value.scrollHeight })
}

function clearChat() {
  messages.value = [{ role: 'ai', content: '对话已清空，请重新开始陪练。' }]
  ElMessage.info('对话已清空')
}

function submitScore() {
  ElMessage.success('评分已提交，感谢参与！')
}
</script>

<style scoped>
.page-container { padding: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; }
.page-header h2 { margin: 0; font-size: 18px; color: #303133; }
.scene-item { display: flex; gap: 10px; padding: 10px; margin-bottom: 8px; border: 1px solid #ebeef5; border-radius: 6px; cursor: pointer; transition: all 0.2s; }
.scene-item:hover, .scene-item.active { border-color: #409eff; background: #ecf5ff; }
.scene-item strong { display: block; font-size: 13px; }
.scene-item p { margin: 2px 0 0; font-size: 11px; color: #909399; }
.chat-card { display: flex; flex-direction: column; }
.chat-messages { height: 400px; overflow-y: auto; padding: 12px; }
.message { display: flex; gap: 10px; margin-bottom: 16px; align-items: flex-start; }
.message.user { flex-direction: row-reverse; }
.bubble { max-width: 70%; padding: 10px 14px; border-radius: 12px; font-size: 14px; line-height: 1.6; }
.message.ai .bubble { background: #f0f9eb; color: #333; }
.message.user .bubble { background: #ecf5ff; color: #333; }
.chat-input { display: flex; gap: 8px; padding: 12px; border-top: 1px solid #ebeef5; }
.suggestions { margin: 8px 0; padding-left: 20px; }
.suggestions li { margin: 4px 0; font-size: 13px; color: #606266; }
</style>
