<script setup lang="ts">
import { ref } from "vue";
import { ElMessage } from "element-plus";
import { sendReminder } from "@/api/trainingAssignment";

defineOptions({ name: "ReminderDialog" });

const props = defineProps<{
  assignmentId: string;
  assignmentTitle: string;
  uncompletedUserIds?: string[];
}>();

const visible = defineModel<boolean>("visible", { default: false });
const loading = ref(false);

async function handleSend() {
  loading.value = true;
  try {
    const res = await sendReminder({
      assignmentId: props.assignmentId,
      userIds: props.uncompletedUserIds
    });
    ElMessage.success(`催办成功，已通知 ${res?.sentCount || 0} 人`);
    visible.value = false;
  } catch (e: any) {
    ElMessage.error(e?.message || "催办失败");
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <el-dialog
    v-model="visible"
    title="一键催办"
    width="440px"
    destroy-on-close
  >
    <div class="reminder-content">
      <p>确定向以下未完成学员发送培训催办通知？</p>
      <el-descriptions :column="1" border size="small">
        <el-descriptions-item label="培训任务">{{ assignmentTitle }}</el-descriptions-item>
        <el-descriptions-item label="催办人数">
          {{ uncompletedUserIds?.length || "全部未完成" }} 人
        </el-descriptions-item>
      </el-descriptions>
      <p class="reminder-tip">系统将通过消息中心发送「培训任务即将过期」通知。</p>
    </div>

    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="loading" @click="handleSend">
        确认催办
      </el-button>
    </template>
  </el-dialog>
</template>

<style scoped lang="scss">
.reminder-content {
  p {
    margin: 0 0 12px;
    color: #606266;
    line-height: 1.6;
  }

  .reminder-tip {
    margin-top: 12px;
    font-size: 12px;
    color: #909399;
  }
}
</style>
