<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="page-header">
          <h2>微课程设计</h2>
          <div>
            <el-button type="primary" @click="saveDesign">保存设计</el-button>
            <el-button @click="previewCourse">预览</el-button>
          </div>
        </div>
      </template>

      <el-row :gutter="16">
        <!-- 章节列表（可拖拽排序） -->
        <el-col :span="7">
          <el-card shadow="never" class="chapter-panel">
            <template #header>
              <div class="panel-header">
                <span>章节列表</span>
                <el-button size="small" type="primary" @click="addChapter">+ 添加</el-button>
              </div>
            </template>
            <div class="chapter-list">
              <div
                v-for="(ch, i) in chapters"
                :key="ch.id"
                class="chapter-item"
                :class="{ active: activeChapter === ch.id }"
                draggable="true"
                @dragstart="dragStart(i)"
                @dragover.prevent
                @drop="dropChapter(i)"
                @click="selectChapter(ch)"
              >
                <span class="drag-handle">⠿</span>
                <span class="chapter-index">{{ i + 1 }}</span>
                <span class="chapter-title">{{ ch.title }}</span>
                <el-button link type="danger" size="small" @click.stop="removeChapter(i)">×</el-button>
              </div>
            </div>
          </el-card>
        </el-col>

        <!-- 内容编辑区 -->
        <el-col :span="17">
          <el-card shadow="never" class="editor-panel" v-if="activeChapterData">
            <template #header>
              <div class="panel-header">
                <span>编辑章节: {{ activeChapterData.title }}</span>
              </div>
            </template>
            <el-form :model="chapterForm" label-width="80px">
              <el-form-item label="章节标题"><el-input v-model="chapterForm.title" /></el-form-item>
              <el-form-item label="章节类型">
                <el-select v-model="chapterForm.type" style="width: 100%">
                  <el-option label="视频讲解" value="video" />
                  <el-option label="图文教程" value="article" />
                  <el-option label="互动练习" value="quiz" />
                  <el-option label="实战任务" value="task" />
                </el-select>
              </el-form-item>
              <el-form-item label="章节内容">
                <el-input v-model="chapterForm.content" type="textarea" :rows="10" placeholder="输入章节内容（富文本编辑器占位）" />
              </el-form-item>
              <el-form-item label="时长(分钟)"><el-input-number v-model="chapterForm.duration" :min="1" :max="120" /></el-form-item>
              <el-form-item label="是否必修">
                <el-switch v-model="chapterForm.required" />
              </el-form-item>
            </el-form>
          </el-card>
          <el-card shadow="never" class="editor-panel" v-else>
            <el-empty description="请选择或添加章节" />
          </el-card>
        </el-col>
      </el-row>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'

const activeChapter = ref(1)
const dragIndex = ref(-1)

const chapters = ref([
  { id: 1, title: '课程导论', type: 'video', content: '课程介绍和学习目标说明...', duration: 15, required: true },
  { id: 2, title: '基础知识', type: 'article', content: '核心概念和理论基础...', duration: 30, required: true },
  { id: 3, title: '实操演练', type: 'task', content: '动手实践环节...', duration: 45, required: true },
  { id: 4, title: '课后测验', type: 'quiz', content: '知识点巩固练习...', duration: 20, required: false }
])

const chapterForm = reactive({ title: '', type: 'video', content: '', duration: 30, required: true })

const activeChapterData = computed(() => chapters.value.find(c => c.id === activeChapter.value))

onMounted(() => { if (chapters.value.length > 0) selectChapter(chapters.value[0]); ElMessage.info('课程编辑器已就绪') })

function selectChapter(ch: any) {
  activeChapter.value = ch.id
  Object.assign(chapterForm, { title: ch.title, type: ch.type, content: ch.content, duration: ch.duration, required: ch.required })
}

function addChapter() {
  const newId = Math.max(...chapters.value.map(c => c.id), 0) + 1
  const newCh = { id: newId, title: `新章节 ${newId}`, type: 'video', content: '', duration: 30, required: false }
  chapters.value.push(newCh)
  selectChapter(newCh)
  ElMessage.success('章节已添加')
}

function removeChapter(index: number) {
  if (chapters.value.length <= 1) { ElMessage.warning('至少保留一个章节'); return }
  chapters.value.splice(index, 1)
  if (activeChapter.value === chapters.value[index]?.id || !chapters.value.find(c => c.id === activeChapter.value)) {
    activeChapter.value = chapters.value[0]?.id || 0
    if (activeChapterData.value) selectChapter(activeChapterData.value)
  }
  ElMessage.success('章节已删除')
}

function dragStart(index: number) { dragIndex.value = index }

function dropChapter(targetIndex: number) {
  if (dragIndex.value === -1 || dragIndex.value === targetIndex) return
  const item = chapters.value.splice(dragIndex.value, 1)[0]
  chapters.value.splice(targetIndex, 0, item)
  dragIndex.value = -1
  ElMessage.success('章节顺序已调整')
}

function saveDesign() {
  // 同步表单数据回章节
  if (activeChapterData.value) {
    const ch = activeChapterData.value
    ch.title = chapterForm.title
    ch.type = chapterForm.type
    ch.content = chapterForm.content
    ch.duration = chapterForm.duration
    ch.required = chapterForm.required
  }
  ElMessage.success('课程设计已保存')
}

function previewCourse() {
  ElMessage.info('课程预览功能（模拟）')
}
</script>

<style scoped>
.page-container { padding: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; }
.page-header h2 { margin: 0; font-size: 18px; color: #303133; }
.panel-header { display: flex; justify-content: space-between; align-items: center; }
.chapter-item { display: flex; align-items: center; gap: 8px; padding: 10px 12px; margin-bottom: 6px; border: 1px solid #ebeef5; border-radius: 6px; cursor: grab; transition: all 0.2s; }
.chapter-item:hover, .chapter-item.active { border-color: #409eff; background: #ecf5ff; }
.chapter-item:active { cursor: grabbing; }
.drag-handle { color: #c0c4cc; cursor: grab; }
.chapter-index { width: 24px; height: 24px; border-radius: 50%; background: #409eff; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 12px; }
.chapter-title { flex: 1; font-size: 13px; }
.editor-panel { min-height: 400px; }
</style>
