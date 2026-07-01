<template>
  <el-dialog
    v-model="visible"
    title="确认删除"
    width="400px"
    :close-on-click-modal="false"
  >
    <div class="delete-confirm-content">
      <el-icon class="warn-icon" color="#e6a23c" :size="40">
        <WarningFilled />
      </el-icon>
      <p class="warn-text">{{ message || '确定要删除此项目吗？此操作不可恢复。' }}</p>
      <el-checkbox v-model="confirmChecked" v-if="multiple">
        我确认要删除选中的 {{ count }} 项
      </el-checkbox>
    </div>
    <template #footer>
      <el-button @click="handleCancel">取消</el-button>
      <el-button type="danger" :disabled="multiple && !confirmChecked" @click="handleConfirm">
        确定删除
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { WarningFilled } from '@element-plus/icons-vue'

const props = defineProps<{
  modelValue: boolean
  message?: string
  multiple?: boolean
  count?: number
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  confirm: []
  cancel: []
}>()

const visible = ref(props.modelValue)
const confirmChecked = ref(false)

watch(
  () => props.modelValue,
  (val) => {
    visible.value = val
    if (val) confirmChecked.value = false
  }
)

watch(visible, (val) => {
  emit('update:modelValue', val)
})

const handleConfirm = () => {
  emit('confirm')
  visible.value = false
}

const handleCancel = () => {
  emit('cancel')
  visible.value = false
}
</script>

<style scoped>
.delete-confirm-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 20px 0;
}
.warn-icon {
  margin-bottom: 16px;
}
.warn-text {
  font-size: 14px;
  color: #606266;
  margin: 0 0 16px;
  text-align: center;
}
</style>
