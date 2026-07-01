<template>
  <div class="chat-container">
    <!-- Sidebar -->
    <div class="chat-sidebar">
      <div class="sidebar-header">
        <el-button type="primary" icon="Plus" @click="newChat" style="width: 100%">新建对话</el-button>
      </div>
      <div class="chat-history">
        <div 
          v-for="(chat, index) in chatHistory" 
          :key="index"
          :class="['history-item', { active: currentChatIndex === index }]"
          @click="switchChat(index)"
        >
          <el-icon><ChatDotRound /></el-icon>
          <span class="chat-title">{{ chat.title || '新对话' }}</span>
          <el-icon class="delete-icon" @click.stop="deleteChat(index)"><Delete /></el-icon>
        </div>
      </div>
    </div>

    <!-- Main Chat Area -->
    <div class="chat-main">
      <div class="chat-messages" ref="messageListRef">
        <div v-if="currentChat.messages.length === 0" class="empty-chat">
          <el-icon :size="60" color="#909399"><ChatDotRound /></el-icon>
          <h3>有什么可以帮您的吗？</h3>
          <div class="quick-prompts">
            <el-tag v-for="q in quickPrompts" :key="q" @click="sendQuickPrompt(q)" style="cursor: pointer; margin: 5px;">{{ q }}</el-tag>
          </div>
        </div>
        <template v-else>
          <div 
            v-for="(msg, idx) in currentChat.messages" 
            :key="idx" 
            :class="['message-row', msg.role]"
          >
            <div class="avatar">
              <el-avatar v-if="msg.role === 'user'" :size="36" :style="{ backgroundColor: '#409EFF' }">我</el-avatar>
              <el-avatar v-else :size="36" :style="{ backgroundColor: '#67C23A' }">AI</el-avatar>
            </div>
            <div class="message-content">
              <div v-if="msg.loading" class="typing-indicator">
                <span class="dot"></span><span class="dot"></span><span class="dot"></span>
              </div>
              <div v-else class="message-text markdown-body" v-html="renderMarkdown(msg.content)"></div>
            </div>
          </div>
        </template>
      </div>
      <div class="chat-input-area">
        <el-input
          v-model="inputText"
          type="textarea"
          :rows="3"
          placeholder="输入消息... (Shift+Enter 换行)"
          @keydown.enter.exact="sendMessage"
          :disabled="isGenerating"
        />
        <div class="input-actions">
          <el-button :loading="isGenerating" type="primary" icon="Promotion" @click="sendMessage" :disabled="!inputText.trim() || isGenerating">发送</el-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, onMounted, onUnmounted, watch } from 'vue'
import { ChatDotRound, Plus, Delete, Promotion } from '@element-plus/icons-vue'
import { marked } from 'marked'

interface Message { role: 'user' | 'assistant'; content: string; loading?: boolean }
interface ChatSession { title: string; messages: Message[] }

const chatHistory = ref<ChatSession[]>([])
const currentChatIndex = ref(0)
const inputText = ref('')
const isGenerating = ref(false)
const messageListRef = ref<HTMLDivElement | null>(null)
const quickPrompts = ['帮我写个小红书文案', '分析这张图片的风格', '生成一段 Python 代码', '写个活动策划方案']

const currentChat = computed(() => chatHistory.value[currentChatIndex.value] || { title: '', messages: [] })

const renderMarkdown = (text: string) => {
  try {
    return marked.parse(text)
  } catch {
    return text
  }
}

// Load history from localStorage
onMounted(() => {
  const saved = localStorage.getItem('ai-chat-history')
  if (saved) {
    try {
      chatHistory.value = JSON.parse(saved)
    } catch {
      chatHistory.value = [{ title: '新对话', messages: [] }]
    }
  } else {
    chatHistory.value = [{ title: '新对话', messages: [] }]
  }
})

// Save history
watch(chatHistory, (val) => {
  localStorage.setItem('ai-chat-history', JSON.stringify(val))
}, { deep: true })

// Cleanup on unmount
onUnmounted(() => {
  if (generationTimeout) clearTimeout(generationTimeout);
  isGenerating.value = false; if (timeoutId) clearTimeout(timeoutId);
})

const newChat = () => {
  chatHistory.value.unshift({ title: '新对话', messages: [] })
  currentChatIndex.value = 0
}

const switchChat = (index: number) => {
  currentChatIndex.value = index
}

const deleteChat = (index: number) => {
  chatHistory.value.splice(index, 1)
  if (currentChatIndex.value >= chatHistory.value.length) {
    currentChatIndex.value = Math.max(0, chatHistory.value.length - 1)
  }
}

const sendQuickPrompt = (text: string) => {
  inputText.value = text
  sendMessage()
}

const scrollToBottom = async () => {
  await nextTick()
  if (messageListRef.value) {
    messageListRef.value.scrollTop = messageListRef.value.scrollHeight
  }
}

let generationTimeout: ReturnType<typeof setTimeout> | null = null;

const simulateAIResponse = async (userText: string) => {
  isGenerating.value = true
  const assistantMsg: Message = { role: 'assistant', content: '', loading: true }
  currentChat.value.messages.push(assistantMsg)
  await scrollToBottom()

  // Mock response based on keywords
  let response = "这是一个模拟的 AI 回复。由于当前处于演示模式，我无法连接真实的 LLM 模型。\n\n**演示功能：**\n1. 支持 Markdown 渲染\n2. 支持流式打字机效果\n3. 聊天记录本地持久化\n\n您可以尝试发送包含 `代码` 或 `表格` 的消息测试渲染效果。"
  if (userText.includes('代码') || userText.includes('python')) {
    response = "这是为您生成的 Python 代码：\n\n```python\ndef hello_ai():\n    print('Hello from AI Material Manager!')\n    return True\n```\n\n您可以直接复制使用。"
  } else if (userText.includes('表格')) {
    response = "这是为您生成的表格数据：\n\n| 功能模块 | 状态 | 负责人 |\n| --- | --- | --- |\n| 素材管理 | ✅ 完成 | 开发组 A |\n| AI 引擎 | 🚧 开发中 | AI 组 |\n| 数据看板 | ✅ 完成 | 前端组 |"
  }

  // Typing effect
  assistantMsg.loading = false
  const chars = response.split('')
  let currentText = ''
  
  for (const char of chars) {
    currentText += char
    assistantMsg.content = currentText
    await new Promise(resolve => setTimeout(resolve, 20)) // Typing speed
    await scrollToBottom()
  }
  
  // Update title if it's the first message
  if (currentChat.value.messages.length === 2) {
    currentChat.value.title = userText.slice(0, 15) + (userText.length > 15 ? '...' : '')
  }
  
  if (generationTimeout) clearTimeout(generationTimeout);
  generationTimeout = null;
  isGenerating.value = false; if (timeoutId) clearTimeout(timeoutId);
}

const sendMessage = async () => {
  if (!inputText.value.trim() || isGenerating.value) return
  const text = inputText.value
  inputText.value = ''
  
  currentChat.value.messages.push({ role: 'user', content: text })
  await scrollToBottom()

  try {
    await simulateAIResponse(text);
  } catch (e) {
    isGenerating.value = false; if (timeoutId) clearTimeout(timeoutId);
    console.error('AI response failed:', e);
  }
}
</script>

<style scoped>
.chat-container { display: flex; height: calc(100vh - 60px); background: #f5f7fa; }
.chat-sidebar { width: 260px; background: #fff; border-right: 1px solid #e4e7ed; display: flex; flex-direction: column; }
.sidebar-header { padding: 15px; border-bottom: 1px solid #e4e7ed; }
.chat-history { flex: 1; overflow-y: auto; padding: 10px; }
.history-item { display: flex; align-items: center; padding: 10px; margin-bottom: 5px; border-radius: 6px; cursor: pointer; color: #606266; transition: all 0.2s; }
.history-item:hover { background: #ecf5ff; }
.history-item.active { background: #409EFF; color: #fff; }
.history-item .chat-title { flex: 1; margin: 0 8px; font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.history-item .delete-icon { opacity: 0; font-size: 14px; }
.history-item:hover .delete-icon { opacity: 1; }
.history-item.active .delete-icon:hover { color: #fff; }

.chat-main { flex: 1; display: flex; flex-direction: column; background: #fff; }
.chat-messages { flex: 1; overflow-y: auto; padding: 20px; }
.empty-chat { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; color: #909399; }
.quick-prompts { margin-top: 20px; display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; }

.message-row { display: flex; margin-bottom: 20px; align-items: flex-start; }
.message-row.user { flex-direction: row-reverse; }
.message-row .avatar { margin: 0 10px; }
.message-content { max-width: 70%; background: #f4f4f5; padding: 12px 16px; border-radius: 12px; font-size: 14px; line-height: 1.6; word-break: break-word; }
.message-row.user .message-content { background: #409EFF; color: #fff; border-bottom-right-radius: 4px; }
.message-row.assistant .message-content { border-bottom-left-radius: 4px; }

.typing-indicator .dot { display: inline-block; width: 6px; height: 6px; background: #909399; border-radius: 50%; margin: 0 2px; animation: bounce 1.4s infinite ease-in-out; }
.typing-indicator .dot:nth-child(1) { animation-delay: -0.32s; }
.typing-indicator .dot:nth-child(2) { animation-delay: -0.16s; }
@keyframes bounce { 0%, 80%, 100% { transform: scale(0); } 40% { transform: scale(1); } }

.chat-input-area { padding: 20px; border-top: 1px solid #e4e7ed; background: #fff; }
.input-actions { display: flex; justify-content: flex-end; margin-top: 10px; }

/* Markdown Styles */
:deep(.markdown-body) { font-size: 14px; line-height: 1.6; }
:deep(.markdown-body p) { margin: 0 0 10px; }
:deep(.markdown-body code) { background: rgba(0,0,0,0.05); padding: 2px 4px; border-radius: 3px; font-family: monospace; }
:deep(.markdown-body pre) { background: #282c34; color: #abb2bf; padding: 10px; border-radius: 6px; overflow-x: auto; }
:deep(.markdown-body pre code) { background: none; color: inherit; padding: 0; }
:deep(.markdown-body table) { border-collapse: collapse; width: 100%; margin: 10px 0; }
:deep(.markdown-body th, :deep(.markdown-body td)) { border: 1px solid #ddd; padding: 8px; }
:deep(.markdown-body th) { background: #f2f2f2; color: #333; }
:deep(.message-row.user .markdown-body code) { background: rgba(255,255,255,0.2); }
</style>
