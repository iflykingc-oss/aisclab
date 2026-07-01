<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="page-header">
          <h2>认证中心</h2>
          <el-button type="primary" @click="startExam">开始考试</el-button>
        </div>
      </template>

      <!-- 我的证书 -->
      <div class="section-title">我的证书</div>
      <el-row :gutter="16" class="cert-grid">
        <el-col :span="6" v-for="cert in certificates" :key="cert.id">
          <el-card shadow="hover" class="cert-card">
            <div class="cert-badge">
              <el-icon :size="40"><Medal /></el-icon>
            </div>
            <h4>{{ cert.name }}</h4>
            <p>{{ cert.issueDate }}</p>
            <el-tag :type="cert.status === 'valid' ? 'success' : 'info'" size="small">
              {{ cert.status === 'valid' ? '有效' : '已过期' }}
            </el-tag>
            <div class="cert-actions">
              <el-button link type="primary" @click="viewCert(cert)">查看</el-button>
              <el-button link type="info" @click="downloadCert(cert)">下载</el-button>
            </div>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card shadow="hover" class="cert-card empty-cert" @click="startExam">
            <el-icon :size="40" color="#c0c4cc"><Plus /></el-icon>
            <p>考取新证书</p>
          </el-card>
        </el-col>
      </el-row>

      <!-- 可参加认证考试 -->
      <div class="section-title" style="margin-top: 24px">可参加的认证考试</div>
      <el-table :data="exams" stripe>
        <el-table-column prop="name" label="考试名称" min-width="200" />
        <el-table-column prop="category" label="类别" width="120">
          <template #default="{ row }"><el-tag size="small">{{ row.category }}</el-tag></template>
        </el-table-column>
        <el-table-column prop="questions" label="题数" width="80" />
        <el-table-column prop="duration" label="时长" width="80" />
        <el-table-column prop="passScore" label="及格分" width="80" />
        <el-table-column prop="attempts" label="剩余次数" width="100">
          <template #default="{ row }">
            <el-tag :type="row.attempts > 0 ? 'success' : 'danger'" size="small">{{ row.attempts }}次</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100">
          <template #default="{ row }">
            <el-button type="primary" size="small" :disabled="row.attempts === 0" @click="startSpecificExam(row)">
              开始考试
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Medal, Plus } from '@element-plus/icons-vue'

const certificates = ref([
  { id: 1, name: 'AI基础认证', issueDate: '2026-03-15', status: 'valid' },
  { id: 2, name: '产品知识认证', issueDate: '2026-02-20', status: 'valid' },
  { id: 3, name: '客服技能认证', issueDate: '2025-12-10', status: 'expired' }
])

const exams = ref([
  { id: 1, name: 'AI进阶认证考试', category: 'AI', questions: 50, duration: '60min', passScore: 80, attempts: 3 },
  { id: 2, name: '销售精英认证', category: '销售', questions: 40, duration: '45min', passScore: 75, attempts: 2 },
  { id: 3, name: '服务专家认证', category: '服务', questions: 35, duration: '40min', passScore: 70, attempts: 0 },
  { id: 4, name: '管理技能认证', category: '管理', questions: 45, duration: '50min', passScore: 80, attempts: 3 }
])

onMounted(() => { ElMessage.info('认证中心已加载') })

function viewCert(cert: any) {
  ElMessage.info(`查看证书: ${cert.name}`)
}

function downloadCert(cert: any) {
  ElMessage.success(`证书下载: ${cert.name}`)
}

function startExam() {
  ElMessage.info('请选择要参加的考试')
}

function startSpecificExam(row: any) {
  if (row.attempts <= 0) { ElMessage.warning('暂无考试次数'); return }
  ElMessage.info(`开始考试: ${row.name} (${row.questions}题, ${row.duration})`)
}
</script>

<style scoped>
.page-container { padding: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; }
.page-header h2 { margin: 0; font-size: 18px; color: #303133; }
.section-title { font-size: 16px; font-weight: 600; color: #303133; margin-bottom: 12px; padding-left: 12px; border-left: 3px solid #409eff; }
.cert-grid { margin-bottom: 8px; }
.cert-card { text-align: center; cursor: default; }
.cert-badge { width: 64px; height: 64px; border-radius: 50%; background: linear-gradient(135deg, #f5af19, #f12711); margin: 0 auto 12px; display: flex; align-items: center; justify-content: center; color: #fff; }
.cert-card h4 { margin: 0 0 4px; font-size: 14px; }
.cert-card p { margin: 0 0 8px; font-size: 12px; color: #909399; }
.cert-actions { margin-top: 8px; }
.empty-cert { cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 200px; border: 2px dashed #dcdfe6; background: #fafafa; }
.empty-cert:hover { border-color: #409eff; background: #ecf5ff; }
</style>
