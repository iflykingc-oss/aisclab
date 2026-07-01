<script setup lang="ts">
import { ref, reactive, onMounted, computed } from "vue"
import { ElMessage, ElMessageBox } from "element-plus"
import { Plus, Search, Star, StarFilled, Edit, Delete, Share, DocumentCopy } from "@element-plus/icons-vue"
import { useAiToolboxStoreHook, type PromptTemplate } from "@/stores/ai-toolbox"

defineOptions({ name: "AiPromptLibrary" })

const store = useAiToolboxStoreHook()

const searchKeyword = ref("")
const filterCategory = ref("")
const filterMode = ref<"all" | "mine" | "favorites">("all")
const showDialog = ref(false)
const editingPrompt = ref<PromptTemplate | null>(null)

const form = reactive({
  title: "",
  content: "",
  category: "通用",
  tags: [] as string[],
  isPublic: false
})

const tagInput = ref("")

const categories = ["通用", "营销文案", "产品描述", "海报文案", "社交媒体", "SEO", "邮件", "其他"]

const prompts = computed(() => store.prompts)
const loading = computed(() => store.loading)
const total = computed(() => store.promptTotal)
const page = computed(() => store.promptPage)

async function fetchPrompts() {
  await store.fetchPrompts({
    keyword: searchKeyword.value || undefined,
    category: filterCategory.value || undefined,
    onlyFavorites: filterMode.value === "favorites",
    onlyMine: filterMode.value === "mine"
  })
}

function handleSearch() {
  store.promptPage = 1
  fetchPrompts()
}

function handleFilterChange() {
  store.promptPage = 1
  fetchPrompts()
}

function openCreateDialog() {
  editingPrompt.value = null
  form.title = ""
  form.content = ""
  form.category = "通用"
  form.tags = []
  form.isPublic = false
  showDialog.value = true
}

function openEditDialog(prompt: PromptTemplate) {
  editingPrompt.value = prompt
  form.title = prompt.title
  form.content = prompt.content
  form.category = prompt.category
  form.tags = [...prompt.tags]
  form.isPublic = prompt.isPublic
  showDialog.value = true
}

async function handleSave() {
  if (!form.title.trim()) {
    ElMessage.warning("请输入标题")
    return
  }
  if (!form.content.trim()) {
    ElMessage.warning("请输入提示词内容")
    return
  }

  if (editingPrompt.value) {
    const result = await store.editPrompt({
      id: editingPrompt.value._id,
      title: form.title,
      content: form.content,
      category: form.category,
      tags: form.tags,
      isPublic: form.isPublic
    })
    if (result) {
      ElMessage.success("更新成功")
      showDialog.value = false
    }
  } else {
    const result = await store.addPrompt({
      title: form.title,
      content: form.content,
      category: form.category,
      tags: form.tags,
      isPublic: form.isPublic
    })
    if (result) {
      ElMessage.success("创建成功")
      showDialog.value = false
    }
  }
}

async function handleDelete(prompt: PromptTemplate) {
  try {
    await ElMessageBox.confirm("确定删除该提示词？", "确认", { type: "warning" })
    const ok = await store.removePrompt(prompt._id)
    if (ok) ElMessage.success("已删除")
  } catch {
    // cancelled
  }
}

async function handleToggleFavorite(prompt: PromptTemplate) {
  const result = await store.togglePromptFavorite(prompt._id)
  if (result !== null) {
    ElMessage.success(result ? "已收藏" : "已取消收藏")
  }
}

async function handleShare(prompt: PromptTemplate) {
  const ok = await store.sharePromptToTeam(prompt._id)
  if (ok) ElMessage.success("已设为公开")
}

function handleCopy(prompt: PromptTemplate) {
  navigator.clipboard.writeText(prompt.content).then(() => {
    ElMessage.success("已复制到剪贴板")
  }).catch(() => {
    ElMessage.error("复制失败")
  })
}

function addTag() {
  const tag = tagInput.value.trim()
  if (tag && !form.tags.includes(tag)) {
    form.tags.push(tag)
  }
  tagInput.value = ""
}

function removeTag(tag: string) {
  form.tags = form.tags.filter(t => t !== tag)
}

function handlePageChange(p: number) {
  store.promptPage = p
  fetchPrompts()
}

function applyPrompt(prompt: PromptTemplate) {
  navigator.clipboard.writeText(prompt.content).then(() => {
    ElMessage.success("提示词已复制，可粘贴到 AI 对话中使用")
  }).catch(() => {
    ElMessage.error("复制失败")
  })
}

onMounted(() => {
  fetchPrompts()
})
</script>

<template>
  <div class="prompt-library-page">
    <div class="page-header">
      <div class="header-left">
        <h2>提示词库</h2>
        <p>管理和共享 AI 提示词模板</p>
      </div>
      <el-button type="primary" :icon="Plus" @click="openCreateDialog">
        新建提示词
      </el-button>
    </div>

    <!-- Filters -->
    <div class="filter-bar">
      <el-input name="field"
        v-model="searchKeyword"
        placeholder="搜索提示词..."
        :prefix-icon="Search"
        clearable
        style="width: 280px"
        @keyup.enter="handleSearch"
        @clear="handleSearch"
      />
      <el-select name="filterCategory" v-model="filterCategory" placeholder="分类" clearable style="width: 140px" @change="handleFilterChange">
        <el-option v-for="cat in categories" :key="cat" :label="cat" :value="cat" />
      </el-select>
      <el-radio-group v-model="filterMode" @change="handleFilterChange">
        <el-radio-button value="all">全部</el-radio-button>
        <el-radio-button value="mine">我的</el-radio-button>
        <el-radio-button value="favorites">收藏</el-radio-button>
      </el-radio-group>
    </div>

    <!-- Prompt List -->
    <div v-loading="loading" class="prompt-grid">
      <div v-if="prompts.length === 0 && !loading" class="empty-state">
        <p>暂无提示词</p>
        <el-button type="primary" :icon="Plus" @click="openCreateDialog">创建第一个</el-button>
      </div>

      <div
        v-for="prompt in prompts"
        :key="prompt._id"
        class="prompt-card"
      >
        <div class="card-header">
          <h4>{{ prompt.title }}</h4>
          <div class="card-actions">
            <el-button
              link
              :icon="prompt.isFavorite ? StarFilled : Star"
              :type="prompt.isFavorite ? 'warning' : 'default'"
              @click="handleToggleFavorite(prompt)"
            />
          </div>
        </div>
        <p class="card-category">
          <el-tag size="small" type="info">{{ prompt.category }}</el-tag>
          <el-tag v-if="prompt.isPublic" size="small" type="success">公开</el-tag>
        </p>
        <p class="card-content">{{ prompt.content }}</p>
        <div v-if="prompt.tags.length > 0" class="card-tags">
          <el-tag v-for="tag in prompt.tags" :key="tag" size="small" type="info" effect="plain">{{ tag }}</el-tag>
        </div>
        <div class="card-footer">
          <span class="author">{{ prompt.username }}</span>
          <div class="footer-actions">
            <el-button link :icon="DocumentCopy" @click="applyPrompt(prompt)">应用</el-button>
            <el-button link :icon="Edit" @click="openEditDialog(prompt)">编辑</el-button>
            <el-button v-if="!prompt.isPublic" link :icon="Share" @click="handleShare(prompt)">分享</el-button>
            <el-button link :icon="Delete" type="danger" @click="handleDelete(prompt)">删除</el-button>
          </div>
        </div>
      </div>
    </div>

    <!-- Pagination -->
    <div v-if="total > 20" class="pagination-wrap">
      <el-pagination
        :current-page="page"
        :page-size="20"
        :total="total"
        layout="prev, pager, next"
        @current-change="handlePageChange"
      />
    </div>

    <!-- Create/Edit Dialog -->
    <el-dialog
      v-model="showDialog"
      :title="editingPrompt ? '编辑提示词' : '新建提示词'"
      width="600px"
      destroy-on-close
    >
      <el-form label-position="top">
        <el-form-item label="标题" required>
          <el-input name="field" v-model="form.title" placeholder="输入提示词标题" maxlength="50" show-word-limit />
        </el-form-item>
        <el-form-item label="分类">
          <el-select name="category" v-model="form.category" style="width: 100%">
            <el-option v-for="cat in categories" :key="cat" :label="cat" :value="cat" />
          </el-select>
        </el-form-item>
        <el-form-item label="提示词内容" required>
          <el-input name="field"
            v-model="form.content"
            type="textarea"
            :rows="6"
            placeholder="输入提示词内容..."
            maxlength="2000"
            show-word-limit
          />
        </el-form-item>
        <el-form-item label="标签">
          <div class="tag-input-wrap">
            <el-tag
              v-for="tag in form.tags"
              :key="tag"
              closable
              @close="removeTag(tag)"
              class="mr-2 mb-2"
            >
              {{ tag }}
            </el-tag>
            <el-input name="field"
              v-model="tagInput"
              size="small"
              style="width: 120px"
              placeholder="输入标签"
              @keyup.enter="addTag"
            />
          </div>
        </el-form-item>
        <el-form-item label="公开设置">
          <el-switch v-model="form.isPublic" active-text="公开" inactive-text="私有" />
          <span class="ml-2 text-sm text-gray-400">公开后团队成员可见</span>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showDialog = false">取消</el-button>
        <el-button type="primary" @click="handleSave">
          {{ editingPrompt ? "保存" : "创建" }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.prompt-library-page {
  padding: 24px;
  max-width: 1400px;
  margin: 0 auto;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 24px;
}

.page-header h2 {
  margin: 0 0 4px;
  font-size: 24px;
  font-weight: 600;
}

.page-header p {
  margin: 0;
  color: var(--el-text-color-secondary);
  font-size: 14px;
}

.filter-bar {
  display: flex;
  gap: 12px;
  margin-bottom: 24px;
  flex-wrap: wrap;
  align-items: center;
}

.prompt-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
  gap: 16px;
  min-height: 200px;
}

.empty-state {
  grid-column: 1 / -1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: 60px;
  color: var(--el-text-color-secondary);
}

.prompt-card {
  padding: 16px;
  border-radius: 10px;
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-lighter);
  transition: all 0.2s;
  display: flex;
  flex-direction: column;
}

.prompt-card:hover {
  border-color: var(--el-color-primary-light-7);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 8px;
}

.card-header h4 {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-category {
  display: flex;
  gap: 6px;
  margin: 0 0 8px;
}

.card-content {
  margin: 0 0 8px;
  font-size: 13px;
  color: var(--el-text-color-secondary);
  line-height: 1.6;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  flex: 1;
}

.card-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-bottom: 12px;
}

.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 12px;
  border-top: 1px solid var(--el-border-color-lighter);
}

.author {
  font-size: 12px;
  color: var(--el-text-color-placeholder);
}

.footer-actions {
  display: flex;
  gap: 4px;
}

.tag-input-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  align-items: center;
}

.pagination-wrap {
  display: flex;
  justify-content: center;
  margin-top: 24px;
}

.mr-2 { margin-right: 8px; }
.mb-2 { margin-bottom: 8px; }
.ml-2 { margin-left: 8px; }
.text-sm { font-size: 13px; }
</style>
