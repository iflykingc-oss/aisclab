<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="page-header">
          <h2>行业提示词管理</h2>
          <div>
            <el-button @click="batchImport">批量导入</el-button>
            <el-button type="primary" @click="showCreate">新建提示词</el-button>
          </div>
        </div>
      </template>

      <!-- 分类筛选 -->
      <div class="filter-bar">
        <el-input v-model="searchText" placeholder="搜索提示词内容..." clearable style="width: 240px" prefix-icon="Search">
        </el-input>
        <el-select v-model="industryFilter" placeholder="行业分类" clearable style="width: 140px" @change="loadPrompts">
          <el-option label="全部行业" value="" />
          <el-option v-for="ind in industries" :key="ind" :label="ind" :value="ind" />
        </el-select>
        <el-select v-model="sortField" placeholder="排序" style="width: 120px">
          <el-option label="使用最多" value="usage" />
          <el-option label="最新创建" value="created" />
          <el-option label="名称排序" value="name" />
        </el-select>
      </div>

      <!-- 提示词列表 -->
      <el-table :data="filteredPrompts" v-loading="loading" stripe>
        <el-table-column prop="title" label="标题" min-width="160" />
        <el-table-column prop="industry" label="行业" width="110">
          <template #default="{ row }">
            <el-tag size="small" :type="industryTagMap[row.industry]?.type || ''">{{ row.industry }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="content" label="内容预览" min-width="220" show-overflow-tooltip />
        <el-table-column prop="usageCount" label="使用次数" width="100" sortable>
          <template #default="{ row }">
            <span class="usage-highlight">{{ row.usageCount }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="creator" label="创建人" width="100" />
        <el-table-column prop="createdAt" label="创建时间" width="160" />
        <el-table-column label="操作" width="150">
          <template #default="{ row }">
            <el-button link type="primary" @click="viewPrompt(row)">查看</el-button>
            <el-button link type="warning" @click="editPrompt(row)">编辑</el-button>
            <el-button link type="danger" @click="deletePrompt(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-pagination
        class="pagination"
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :total="total"
        layout="total, sizes, prev, pager, next"
      />
    </el-card>

    <!-- 新建/编辑弹窗 -->
    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="600px">
      <el-form :model="promptForm" label-width="90px">
        <el-form-item label="标题">
          <el-input v-model="promptForm.title" placeholder="请输入提示词标题" />
        </el-form-item>
        <el-form-item label="行业分类">
          <el-select v-model="promptForm.industry" style="width: 100%">
            <el-option v-for="ind in industries" :key="ind" :label="ind" :value="ind" />
          </el-select>
        </el-form-item>
        <el-form-item label="提示词内容">
          <el-input v-model="promptForm.content" type="textarea" :rows="6" placeholder="请输入完整的提示词模板" />
        </el-form-item>
        <el-form-item label="使用场景">
          <el-input v-model="promptForm.scene" placeholder="例如：文案生成、代码辅助" />
        </el-form-item>
        <el-form-item label="标签">
          <el-select v-model="promptForm.tags" multiple filterable allow-create style="width: 100%">
            <el-option label="高效" value="高效" />
            <el-option label="通用" value="通用" />
            <el-option label="专业" value="专业" />
            <el-option label="创意" value="创意" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitPrompt">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'

const loading = ref(false)
const searchText = ref('')
const industryFilter = ref('')
const sortField = ref('usage')
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)
const dialogVisible = ref(false)
const dialogTitle = ref('新建提示词')

const industries = ['金融', '医疗', '教育', '电商', '制造', '法律', '科技']
const industryTagMap: Record<string, { type: string }> = {
  '金融': { type: 'warning' }, '医疗': { type: 'danger' }, '教育': { type: '' },
  '电商': { type: 'success' }, '制造': { type: 'info' }, '法律': { type: 'warning' }, '科技': { type: '' }
}

const prompts = ref([
  { id: 1, title: '金融合规报告生成器', industry: '金融', content: '请根据以下财务数据，生成一份符合监管要求的合规分析报告...', usageCount: 342, creator: '管理员', createdAt: '2026-04-20 10:00', scene: '报告生成', tags: ['专业', '高效'] },
  { id: 2, title: '医疗诊断辅助提示', industry: '医疗', content: '基于患者症状描述和检查数据，请给出初步诊断建议并列出可能的鉴别诊断...', usageCount: 256, creator: '医疗组', createdAt: '2026-04-18 14:30', scene: '诊断辅助', tags: ['专业'] },
  { id: 3, title: '课程大纲设计模板', industry: '教育', content: '请为{学科}设计一份面向{年级}学生的课程大纲，包含教学目标、课时安排和评估方式...', usageCount: 189, creator: '教研部', createdAt: '2026-04-15 09:00', scene: '课程设计', tags: ['通用'] },
  { id: 4, title: '电商商品文案生成', industry: '电商', content: '请根据商品信息生成吸引消费者的文案，包括标题、卖点描述和促销语...', usageCount: 528, creator: '运营部', createdAt: '2026-04-12 16:00', scene: '文案生成', tags: ['创意', '高效'] },
  { id: 5, title: '生产流程优化建议', industry: '制造', content: '分析以下生产流程数据，识别瓶颈并提出优化建议...', usageCount: 98, creator: '生产部', createdAt: '2026-04-10 11:00', scene: '流程分析', tags: ['专业'] },
  { id: 6, title: '法律合同审查提示', industry: '法律', content: '请审查以下合同条款，识别潜在法律风险并提供修改建议...', usageCount: 167, creator: '法务部', createdAt: '2026-04-08 08:30', scene: '合同审查', tags: ['专业'] },
  { id: 7, title: '技术方案评审模板', industry: '科技', content: '请对以下技术方案进行评审，从架构合理性、性能、安全性等维度给出评价...', usageCount: 213, creator: '技术部', createdAt: '2026-04-05 15:00', scene: '技术评审', tags: ['专业', '高效'] }
])

const promptForm = reactive({ id: 0, title: '', industry: '', content: '', scene: '', tags: [] as string[] })

const filteredPrompts = computed(() => {
  let result = [...prompts.value]
  if (industryFilter.value) result = result.filter(p => p.industry === industryFilter.value)
  if (searchText.value) {
    const kw = searchText.value.toLowerCase()
    result = result.filter(p => p.title.toLowerCase().includes(kw) || p.content.toLowerCase().includes(kw))
  }
  if (sortField.value === 'usage') result.sort((a, b) => b.usageCount - a.usageCount)
  else if (sortField.value === 'name') result.sort((a, b) => a.title.localeCompare(b.title))
  return result
})

onMounted(() => {
  loadPrompts()
  ElMessage.info('提示词数据已加载')
})

function loadPrompts() {
  loading.value = true
  setTimeout(() => {
    total.value = filteredPrompts.value.length
    loading.value = false
  }, 200)
}

function showCreate() {
  dialogTitle.value = '新建提示词'
  Object.assign(promptForm, { id: 0, title: '', industry: '', content: '', scene: '', tags: [] })
  dialogVisible.value = true
}

function editPrompt(row: any) {
  dialogTitle.value = '编辑提示词'
  Object.assign(promptForm, { ...row })
  dialogVisible.value = true
}

function submitPrompt() {
  if (!promptForm.title) { ElMessage.warning('请填写标题'); return }
  if (!promptForm.content) { ElMessage.warning('请填写提示词内容'); return }
  if (promptForm.id) {
    const idx = prompts.value.findIndex(p => p.id === promptForm.id)
    if (idx !== -1) Object.assign(prompts.value[idx], promptForm)
    ElMessage.success('提示词已更新')
  } else {
    prompts.value.unshift({
      ...promptForm, id: Date.now(), usageCount: 0, creator: '当前用户', createdAt: new Date().toLocaleString('zh-CN')
    })
    ElMessage.success('提示词已创建')
  }
  dialogVisible.value = false
}

function viewPrompt(row: any) { ElMessage.info(`查看提示词: ${row.title}`) }

function deletePrompt(row: any) {
  ElMessageBox.confirm(`确定删除「${row.title}」？`, '确认').then(() => {
    const idx = prompts.value.findIndex(p => p.id === row.id)
    if (idx !== -1) prompts.value.splice(idx, 1)
    ElMessage.success('提示词已删除')
  }).catch(() => {})
}

function batchImport() { ElMessage.info('批量导入功能开发中，支持 Excel/CSV 格式') }
</script>

<style scoped>
.page-container { padding: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; }
.page-header h2 { margin: 0; font-size: 18px; color: #303133; }
.filter-bar { display: flex; gap: 12px; margin-bottom: 16px; align-items: center; }
.usage-highlight { font-weight: bold; color: #409eff; font-size: 16px; }
.pagination { margin-top: 16px; justify-content: flex-end; }
</style>
