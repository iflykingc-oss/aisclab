<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="page-header">
          <h2>套餐计划</h2>
          <div>
            <el-button @click="renewPlan">续订当前套餐</el-button>
          </div>
        </div>
      </template>

      <!-- 当前套餐状态 -->
      <el-alert
        :title="`当前套餐：${currentPlan.name} | 到期时间：${currentPlan.expireDate} | 剩余天数：${currentPlan.remainingDays}天`"
        type="info"
        :closable="false"
        show-icon
        style="margin-bottom: 20px"
      />

      <!-- 套餐卡片对比 -->
      <el-row :gutter="20">
        <el-col :xs="24" :sm="12" :md="8" v-for="plan in packages" :key="plan.id">
          <el-card
            shadow="hover"
            class="plan-card"
            :class="{ active: plan.id === currentPlan.id, recommended: plan.recommended }"
          >
            <div v-if="plan.recommended" class="recommended-badge">推荐</div>
            <div v-if="plan.id === currentPlan.id" class="current-badge">当前</div>
            <h3 class="plan-name">{{ plan.name }}</h3>
            <div class="plan-price">
              <span class="currency">¥</span>
              <span class="amount">{{ plan.price }}</span>
              <span class="period">/月</span>
            </div>
            <el-divider />
            <ul class="plan-features">
              <li v-for="(feat, idx) in plan.features" :key="idx">
                <el-icon :color="feat.included ? '#67c23a' : '#c0c4cc'">
                  <Check v-if="feat.included" />
                  <Close v-else />
                </el-icon>
                <span :class="{ 'text-disabled': !feat.included }">{{ feat.text }}</span>
              </li>
            </ul>
            <el-button
              :type="plan.id === currentPlan.id ? 'info' : 'primary'"
              :disabled="plan.id === currentPlan.id"
              class="plan-action-btn"
              @click="handleUpgrade(plan)"
            >
              {{ plan.id === currentPlan.id ? '当前套餐' : '升级到此' }}
            </el-button>
          </el-card>
        </el-col>
      </el-row>

      <!-- 使用量对比 -->
      <el-card shadow="never" style="margin-top: 20px">
        <template #header><span>当前套餐使用量</span></template>
        <el-row :gutter="20">
          <el-col :span="8" v-for="usage in usageStats" :key="usage.label">
            <div class="usage-item">
              <div class="usage-label">{{ usage.label }}</div>
              <div class="usage-bar">
                <el-progress
                  :percentage="Math.round(usage.used / usage.limit * 100)"
                  :color="usage.color"
                  :stroke-width="16"
                />
              </div>
              <div class="usage-text">{{ usage.used }} / {{ usage.limit }}</div>
            </div>
          </el-col>
        </el-row>
      </el-card>
    </el-card>

    <!-- 升级确认弹窗 -->
    <el-dialog v-model="upgradeVisible" title="确认升级套餐" width="450px">
      <div v-if="targetPlan" class="upgrade-confirm">
        <p>确定要从 <strong>{{ currentPlan.name }}</strong> 升级到 <strong>{{ targetPlan.name }}</strong> 吗？</p>
        <p>价格：<strong>¥{{ targetPlan.price }}/月</strong></p>
        <p>差价将按剩余天数折算。</p>
      </div>
      <template #footer>
        <el-button @click="upgradeVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmUpgrade">确认升级</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Check, Close } from '@element-plus/icons-vue'

const upgradeVisible = ref(false)
const targetPlan = ref<any>(null)
const loading = ref(false)

const currentPlan = reactive({
  id: 'basic',
  name: '基础版',
  expireDate: '2026-06-07',
  remainingDays: 31
})

const packages = ref([
  {
    id: 'basic',
    name: '基础版',
    price: 99,
    recommended: false,
    features: [
      { text: 'API 调用 1,000 次/月', included: true },
      { text: '存储空间 10GB', included: true },
      { text: '基础模型访问', included: true },
      { text: '高级模型', included: false },
      { text: '优先技术支持', included: false },
      { text: '自定义提示词库', included: false }
    ]
  },
  {
    id: 'pro',
    name: '专业版',
    price: 299,
    recommended: true,
    features: [
      { text: 'API 调用 10,000 次/月', included: true },
      { text: '存储空间 100GB', included: true },
      { text: '基础模型访问', included: true },
      { text: '高级模型', included: true },
      { text: '优先技术支持', included: true },
      { text: '自定义提示词库', included: false }
    ]
  },
  {
    id: 'enterprise',
    name: '企业版',
    price: 999,
    recommended: false,
    features: [
      { text: 'API 调用不限次数', included: true },
      { text: '存储空间 1TB', included: true },
      { text: '基础模型访问', included: true },
      { text: '高级模型', included: true },
      { text: '7×24 专属支持', included: true },
      { text: '自定义提示词库', included: true }
    ]
  }
])

const usageStats = ref([
  { label: 'API调用次数', used: 856, limit: 1000, color: '#409eff' },
  { label: '存储空间(GB)', used: 6.8, limit: 10, color: '#67c23a' },
  { label: '生成任务数', used: 420, limit: 500, color: '#e6a23c' }
])

onMounted(() => { ElMessage.info('套餐数据已加载') })

function handleUpgrade(plan: any) {
  if (plan.id === currentPlan.id) return
  targetPlan.value = plan
  upgradeVisible.value = true
}

async function confirmUpgrade() {
  if (!targetPlan.value) return
  try {
    await ElMessageBox.confirm(
      `确定要从「${currentPlan.name}」升级到「${targetPlan.value.name}」吗？价格：¥${targetPlan.value.price}/月，差价将按剩余天数折算。`,
      '确认升级套餐',
      { type: 'warning', confirmButtonText: '确认升级', cancelButtonText: '取消' }
    )
    loading.value = true
    setTimeout(() => {
      currentPlan.id = targetPlan.value!.id
      currentPlan.name = targetPlan.value!.name
      upgradeVisible.value = false
      loading.value = false
      ElMessage.success(`已升级到 ${targetPlan.value!.name} 套餐`)
    }, 800)
  } catch {
    // User cancelled
  }
}

function renewPlan() {
  ElMessage.success('续订请求已提交，请联系管理员处理')
}
</script>

<style scoped>
.page-container { padding: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; }
.page-header h2 { margin: 0; font-size: 18px; color: #303133; }
.plan-card { position: relative; text-align: center; min-height: 420px; transition: all 0.3s; }
.plan-card.active { border-color: #409eff; box-shadow: 0 4px 20px rgba(64, 158, 255, 0.25); }
.plan-card.recommended { border-color: #e6a23c; }
.recommended-badge, .current-badge {
  position: absolute; top: -1px; right: 20px;
  padding: 4px 12px; font-size: 12px; color: #fff;
  border-radius: 0 0 8px 8px;
}
.recommended-badge { background: #e6a23c; }
.current-badge { background: #409eff; }
.plan-name { font-size: 20px; margin: 16px 0 8px; color: #303133; }
.plan-price { margin: 12px 0; }
.plan-price .currency { font-size: 18px; color: #909399; vertical-align: top; }
.plan-price .amount { font-size: 36px; font-weight: bold; color: #303133; }
.plan-price .period { font-size: 14px; color: #909399; }
.plan-features { list-style: none; padding: 0; margin: 0 0 16px; text-align: left; }
.plan-features li { display: flex; align-items: center; gap: 8px; padding: 6px 0; font-size: 14px; color: #606266; }
.plan-features .text-disabled { color: #c0c4cc; }
.plan-action-btn { width: 100%; }
.usage-item { text-align: center; }
.usage-label { font-size: 14px; color: #606266; margin-bottom: 8px; }
.usage-bar { margin-bottom: 4px; }
.usage-text { font-size: 12px; color: #909399; }
</style>
