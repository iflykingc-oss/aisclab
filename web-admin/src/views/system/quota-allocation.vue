<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="page-header">
          <h2>配额分配</h2>
          <el-button type="primary" @click="showAllocate">分配配额</el-button>
        </div>
      </template>

      <!-- 总览 -->
      <el-row :gutter="16" class="overview-row">
        <el-col :span="8" v-for="item in quotaOverview" :key="item.label">
          <el-card shadow="hover" class="quota-overview-card">
            <div class="quota-label">{{ item.label }}</div>
            <div class="quota-value">{{ item.used }} / {{ item.total }}</div>
            <el-progress :percentage="item.total > 0 ? Math.round(item.used / item.total * 100) : 0" :color="item.color" />
          </el-card>
        </el-col>
      </el-row>

      <!-- 分配记录 -->
      <el-card shadow="never" style="margin-top: 16px">
        <template #header><span>分配记录</span></template>
        <el-table :data="allocationRecords" stripe>
          <el-table-column prop="target" label="目标用户" width="150" />
          <el-table-column prop="type" label="配额类型" width="120">
            <template #default="{ row }"><el-tag size="small">{{ row.type }}</el-tag></template>
          </el-table-column>
          <el-table-column prop="amount" label="分配额度" width="120" />
          <el-table-column prop="used" label="已使用" width="120">
            <template #default="{ row }">
              <span>{{ row.used }}</span>
              <el-progress :percentage="row.amount > 0 ? Math.round(row.used / row.amount * 100) : 0" :stroke-width="8" style="width: 80px; margin-left: 8px" />
            </template>
          </el-table-column>
          <el-table-column prop="operator" label="操作人" width="100" />
          <el-table-column prop="date" label="分配时间" width="160" />
          <el-table-column prop="status" label="状态" width="80">
            <template #default="{ row }">
              <el-tag :type="row.status === 'active' ? 'success' : 'info'" size="small">{{ row.status === 'active' ? '生效' : '已用完' }}</el-tag>
            </template>
          </el-table-column>
        </el-table>
      </el-card>
    </el-card>

    <!-- 分配配额对话框 -->
    <el-dialog v-model="allocateVisible" title="分配配额" width="500px">
      <el-form :model="allocForm" label-width="100px">
        <el-form-item label="目标用户">
          <el-select v-model="allocForm.target" style="width: 100%">
            <el-option label="张三" value="张三" />
            <el-option label="李四" value="李四" />
            <el-option label="王五" value="王五" />
          </el-select>
        </el-form-item>
        <el-form-item label="配额类型">
          <el-select v-model="allocForm.type" style="width: 100%">
            <el-option label="API调用次数" value="API调用" />
            <el-option label="存储容量(GB)" value="存储" />
            <el-option label="生成次数" value="生成" />
          </el-select>
        </el-form-item>
        <el-form-item label="分配额度">
          <el-input-number v-model="allocForm.amount" :min="1" :max="10000" style="width: 100%" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="allocForm.remark" type="textarea" :rows="3" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="allocateVisible = false">取消</el-button>
        <el-button type="primary" @click="submitAllocation">确认分配</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'

const allocateVisible = ref(false)
const allocForm = reactive({ target: '', type: 'API调用', amount: 1000, remark: '' })

const quotaOverview = ref([
  { label: 'API调用配额', used: 8520, total: 10000, color: '#409eff' },
  { label: '存储配额(GB)', used: 42, total: 100, color: '#67c23a' },
  { label: '生成配额', used: 3200, total: 5000, color: '#e6a23c' }
])

const allocationRecords = ref([
  { target: '张三', type: 'API调用', amount: 5000, used: 3200, operator: '管理员', date: '2026-05-01 10:30', status: 'active' },
  { target: '李四', type: '存储', amount: 50, used: 42, operator: '管理员', date: '2026-04-28 14:20', status: 'active' },
  { target: '王五', type: '生成', amount: 2000, used: 2000, operator: '管理员', date: '2026-04-25 09:15', status: 'used_up' },
  { target: '张三', type: '生成', amount: 3000, used: 1800, operator: '管理员', date: '2026-05-03 16:45', status: 'active' }
])

onMounted(() => { ElMessage.info('配额数据已加载') })

function showAllocate() {
  Object.assign(allocForm, { target: '', type: 'API调用', amount: 1000, remark: '' })
  allocateVisible.value = true
}

function submitAllocation() {
  if (!allocForm.target) { ElMessage.warning('请选择目标用户'); return }
  allocationRecords.value.unshift({
    target: allocForm.target, type: allocForm.type, amount: allocForm.amount,
    used: 0, operator: '管理员', date: new Date().toLocaleString('zh-CN'), status: 'active'
  })
  allocateVisible.value = false
  ElMessage.success('配额分配成功')
}
</script>

<style scoped>
.page-container { padding: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; }
.page-header h2 { margin: 0; font-size: 18px; color: #303133; }
.overview-row { margin-bottom: 8px; }
.quota-overview-card { text-align: center; }
.quota-label { font-size: 14px; color: #909399; margin-bottom: 8px; }
.quota-value { font-size: 28px; font-weight: bold; margin-bottom: 8px; }
</style>
