<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="page-header">
          <h2>课程学习</h2>
          <el-button type="success" @click="exportNotes">导出笔记</el-button>
        </div>
      </template>

      <!-- 学习大纲 -->
      <el-row :gutter="16">
        <el-col :span="8">
          <el-card shadow="never" class="outline-card">
            <template #header><span>学习大纲</span></template>
            <el-timeline>
              <el-timeline-item
                v-for="(item, index) in outline"
                :key="index"
                :type="item.completed ? 'success' : (item.current ? 'primary' : '')"
                :hollow="!item.completed && !item.current"
              >
                <div class="timeline-item" @click="selectChapter(item)">
                  <strong>{{ item.title }}</strong>
                  <p>{{ item.duration }}</p>
                  <el-tag v-if="item.completed" type="success" size="small">已完成</el-tag>
                  <el-tag v-else-if="item.current" size="small">学习中</el-tag>
                  <el-tag v-else type="info" size="small">未开始</el-tag>
                </div>
              </el-timeline-item>
            </el-timeline>
          </el-card>
        </el-col>

        <!-- 学习内容 + 笔记 -->
        <el-col :span="16">
          <el-card shadow="never" class="content-card">
            <template #header>
              <div class="content-header">
                <span>{{ currentChapter?.title || '选择章节开始学习' }}</span>
                <el-button v-if="currentChapter && !currentChapter.completed" type="primary" size="small" @click="completeChapter">
                  标记完成
                </el-button>
              </div>
            </template>
            <div v-if="currentChapter" class="chapter-content">
              <p>{{ currentChapter.description }}</p>
              <div class="video-area">
                <el-icon :size="48" color="#909399"><VideoPlay /></el-icon>
                <span>视频播放区域</span>
              </div>
            </div>
            <el-empty v-else description="请从左侧大纲选择章节" />
          </el-card>

          <!-- 笔记区 -->
          <el-card shadow="never" class="notes-card">
            <template #header>
              <div class="content-header">
                <span>学习笔记</span>
                <el-button size="small" @click="addNote">+ 添加笔记</el-button>
              </div>
            </template>
            <div v-for="(note, i) in notes" :key="i" class="note-item">
              <div class="note-time">{{ note.time }}</div>
              <div class="note-text">{{ note.content }}</div>
              <el-button link type="danger" size="small" @click="deleteNote(i)">删除</el-button>
            </div>
            <el-empty v-if="notes.length === 0" description="暂无笔记" :image-size="60" />
          </el-card>
        </el-col>
      </el-row>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { VideoPlay } from '@element-plus/icons-vue'

const outline = ref([
  { title: '第一章：AI基础概念', duration: '30分钟', completed: true, current: false, description: '了解人工智能的基本概念、发展历程和主要应用领域。' },
  { title: '第二章：生成式AI入门', duration: '45分钟', completed: false, current: true, description: '学习生成式AI的工作原理，包括大语言模型的基本架构。' },
  { title: '第三章：提示词工程', duration: '40分钟', completed: false, current: false, description: '掌握编写高效提示词的技巧，提升AI输出质量。' },
  { title: '第四章：AI工具实操', duration: '60分钟', completed: false, current: false, description: '实际操作各类AI工具，完成素材生成任务。' },
  { title: '第五章：实战案例', duration: '50分钟', completed: false, current: false, description: '通过真实案例学习AI在工作场景中的应用。' },
  { title: '第六章：考核与认证', duration: '30分钟', completed: false, current: false, description: '完成课程考核，获取学习证书。' }
])

const currentChapter = ref(outline.value.find(c => c.current) || outline.value[0])
const notes = ref([
  { time: '2026-05-07 14:30', content: 'GPT模型的 Transformer 架构是核心，需要注意注意力机制的计算方式。' },
  { time: '2026-05-07 15:10', content: '提示词的上下文长度会影响输出质量，建议控制在合理范围内。' }
])

onMounted(() => { ElMessage.info('课程已加载，共 6 章') })

function selectChapter(item: any) {
  outline.value.forEach(c => { c.current = false })
  item.current = true
  currentChapter.value = item
  ElMessage.info(`已切换到: ${item.title}`)
}

function completeChapter() {
  if (currentChapter.value) {
    currentChapter.value.completed = true
    currentChapter.value.current = false
    // 自动跳到下一章
    const idx = outline.value.indexOf(currentChapter.value)
    if (idx < outline.value.length - 1 && !outline.value[idx + 1].completed) {
      outline.value[idx + 1].current = true
      currentChapter.value = outline.value[idx + 1]
    }
    ElMessage.success('章节已标记完成')
  }
}

function addNote() {
  const now = new Date()
  const time = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  notes.value.unshift({ time, content: '新笔记内容（编辑占位）' })
  ElMessage.success('笔记已添加')
}

function deleteNote(index: number) {
  notes.value.splice(index, 1)
  ElMessage.success('笔记已删除')
}

function exportNotes() {
  ElMessage.success('笔记导出成功（模拟）')
}
</script>

<style scoped>
.page-container { padding: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; }
.page-header h2 { margin: 0; font-size: 18px; color: #303133; }
.content-header { display: flex; justify-content: space-between; align-items: center; }
.timeline-item { cursor: pointer; padding: 4px 0; }
.timeline-item strong { display: block; }
.timeline-item p { margin: 4px 0; font-size: 12px; color: #909399; }
.video-area { display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 200px; background: #f5f7fa; border-radius: 8px; margin-top: 16px; color: #909399; }
.notes-card { margin-top: 16px; }
.note-item { display: flex; align-items: flex-start; gap: 12px; padding: 8px 0; border-bottom: 1px solid #f0f0f0; }
.note-time { font-size: 12px; color: #909399; white-space: nowrap; min-width: 140px; }
.note-text { flex: 1; }
.outline-card { max-height: 600px; overflow-y: auto; }
</style>
