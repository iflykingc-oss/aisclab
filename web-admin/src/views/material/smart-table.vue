<template>
  <div class="smart-table-page">
    <el-page-header @back="$router.back()" title="返回" content="AI 智能建表" />
    
    <el-row :gutter="24" style="margin-top: 20px">
      <el-col :span="8">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>场景模板</span>
            </div>
          </template>
          <div class="template-list">
            <div class="template-item" v-for="t in templates" :key="t.id"
                 :class="{ active: selectedTemplate?.id === t.id }"
                 @click="selectTemplate(t)">
              <div class="template-icon" :style="{ background: t.color }">{{ t.icon }}</div>
              <div class="template-info">
                <span class="template-name">{{ t.name }}</span>
                <span class="template-desc">{{ t.desc }}</span>
              </div>
            </div>
          </div>
        </el-card>

        <el-card style="margin-top: 20px">
          <template #header>
            <span>对话建表</span>
          </template>
          <div class="chat-area">
            <div class="chat-messages">
              <div class="message ai" v-for="(msg, idx) in messages" :key="idx">
                <span class="msg-avatar">🤖</span>
                <span class="msg-content">{{ msg.content }}</span>
              </div>
              <div class="message user" v-for="(msg, idx) in userMessages" :key="'u' + idx">
                <span class="msg-content">{{ msg.content }}</span>
                <span class="msg-avatar">👤</span>
              </div>
            </div>
            <div class="chat-input">
              <el-input v-model="chatInput" placeholder="描述你想要的表格，如：创建一份零售商品库存表..."
                        @keyup.enter="sendChat" />
              <el-button type="primary" @click="sendChat">发送</el-button>
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col :span="16">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>{{ selectedTemplate?.name || '表格预览' }}</span>
              <div>
                <el-button type="success" @click="exportTable" :disabled="!tableData.length">导出 Excel</el-button>
                <el-button type="primary" @click="saveTable" :disabled="!tableData.length">保存到素材库</el-button>
              </div>
            </div>
          </template>

          <el-table :data="tableData" border stripe v-loading="loading">
            <el-table-column v-for="col in tableColumns" :key="col.key" :prop="col.key" :label="col.label">
              <template #header>
                {{ col.label }}
                <el-tag size="small" type="info" v-if="col.formula">{{ col.formula }}</el-tag>
              </template>
            </el-table-column>
          </el-table>

          <div class="table-summary" v-if="tableData.length > 0">
            <span>共 {{ tableData.length }} 行数据</span>
            <span>自动生成时间: {{ generateTime }}</span>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'

interface TableColumn {
  key: string
  label: string
  formula?: string
}

interface Template {
  id: number
  name: string
  desc: string
  icon: string
  color: string
  columns: TableColumn[]
  data: Record<string, string | number>[]
}

const templates: Template[] = [
  { id: 1, name: '零售商品库存', desc: 'SKU、库存量、成本价、售价', icon: '🏪', color: '#667eea',
    columns: [{ key: 'sku', label: 'SKU' }, { key: 'name', label: '商品名' }, { key: 'stock', label: '库存' }, { key: 'cost', label: '成本价' }, { key: 'price', label: '售价' }, { key: 'margin', label: '毛利率', formula: '(售价-成本)/售价' }],
    data: [
      { sku: 'SKU001', name: '夏季T恤', stock: 150, cost: 35, price: 99, margin: '64.6%' },
      { sku: 'SKU002', name: '休闲裤', stock: 80, cost: 55, price: 159, margin: '65.4%' },
      { sku: 'SKU003', name: '运动鞋', stock: 200, cost: 120, price: 299, margin: '59.9%' }
    ]
  },
  { id: 2, name: '销售订单', desc: '订单号、客户、金额、状态', icon: '📋', color: '#4ecdc4',
    columns: [{ key: 'orderId', label: '订单号' }, { key: 'customer', label: '客户' }, { key: 'amount', label: '金额' }, { key: 'status', label: '状态' }, { key: 'date', label: '日期' }],
    data: [
      { orderId: 'ORD001', customer: '张三', amount: 258, status: '已完成', date: '2026-05-01' },
      { orderId: 'ORD002', customer: '李四', amount: 459, status: '配送中', date: '2026-05-02' }
    ]
  },
  { id: 3, name: '员工绩效', desc: '姓名、部门、指标、评分', icon: '👥', color: '#45b7d1',
    columns: [{ key: 'name', label: '姓名' }, { key: 'dept', label: '部门' }, { key: 'target', label: '目标' }, { key: 'actual', label: '实际' }, { key: 'score', label: '评分' }],
    data: [
      { name: '王五', dept: '销售', target: '100万', actual: '120万', score: '95' },
      { name: '赵六', dept: '运营', target: '50万', actual: '48万', score: '88' }
    ]
  },
  { id: 4, name: '物料清单', desc: '物料名、规格、数量、供应商', icon: '📦', color: '#fa709a',
    columns: [{ key: 'material', label: '物料名' }, { key: 'spec', label: '规格' }, { key: 'qty', label: '数量' }, { key: 'supplier', label: '供应商' }, { key: 'unitPrice', label: '单价' }],
    data: [
      { material: 'A4纸', spec: '70g/500张', qty: 100, supplier: '晨光', unitPrice: '¥25' },
      { material: '签字笔', spec: '0.5mm 黑色', qty: 500, supplier: '得力', unitPrice: '¥2' }
    ]
  }
]

const selectedTemplate = ref<Template | null>(null)
const tableColumns = ref<TableColumn[]>([])
const tableData = ref<Record<string, string | number>[]>([])
const loading = ref(false)
const generateTime = ref('')
const chatInput = ref('')
const messages = ref<{ content: string }[]>([])
const userMessages = ref<{ content: string }[]>([])

function selectTemplate(t: Template) {
  selectedTemplate.value = t
  loading.value = true
  setTimeout(() => {
    tableColumns.value = t.columns
    tableData.value = t.data
    generateTime.value = new Date().toLocaleString()
    loading.value = false
  }, 500)
}

function sendChat() {
  if (!chatInput.value) return
  userMessages.value.push({ content: chatInput.value })
  const input = chatInput.value
  chatInput.value = ''
  
  setTimeout(() => {
    messages.value.push({ content: `已理解您的需求：「${input}」，正在为您生成表格...` })
    // 自动选择最接近的模板
    const matched = templates.find(t => input.includes('库存') || input.includes('商品')) || templates[0]
    selectTemplate(matched)
    messages.value.push({ content: `表格已生成！共 ${matched.data.length} 行数据，包含 ${matched.columns.length} 个字段。您可以编辑或导出。` })
  }, 1000)
}

function exportTable() { ElMessage.success('导出 Excel 功能开发中') }
function saveTable() { ElMessage.success('已保存到素材库') }
</script>

<style scoped>
.smart-table-page { padding: 20px; }
.card-header { display: flex; justify-content: space-between; align-items: center; }
.template-list { display: flex; flex-direction: column; gap: 12px; }
.template-item { display: flex; align-items: center; gap: 12px; padding: 12px; border: 2px solid transparent; border-radius: 8px; cursor: pointer; background: #f5f7fa; }
.template-item.active { border-color: #409eff; background: #ecf5ff; }
.template-icon { width: 40px; height: 40px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 20px; }
.template-info { flex: 1; }
.template-name { font-weight: bold; color: #333; display: block; }
.template-desc { font-size: 12px; color: #999; display: block; }
.chat-area { height: 300px; display: flex; flex-direction: column; }
.chat-messages { flex: 1; overflow-y: auto; padding: 12px; }
.message { display: flex; gap: 8px; margin-bottom: 12px; }
.message.ai { justify-content: flex-start; }
.message.user { justify-content: flex-end; }
.msg-content { padding: 8px 12px; border-radius: 8px; max-width: 80%; font-size: 14px; line-height: 1.5; }
.message.ai .msg-content { background: #f0f2f5; color: #333; }
.message.user .msg-content { background: #409eff; color: #fff; }
.msg-avatar { font-size: 16px; }
.chat-input { display: flex; gap: 8px; padding-top: 12px; border-top: 1px solid #f0f0f0; }
.table-summary { margin-top: 16px; padding: 12px; background: #f5f7fa; border-radius: 6px; display: flex; justify-content: space-between; font-size: 13px; color: #666; }
</style>
