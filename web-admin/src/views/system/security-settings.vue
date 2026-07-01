<template>
  <div class="security-settings-page">
    <el-card class="header-card">
      <div class="page-header">
        <h2>账号安全</h2>
        <p class="desc">管理您的账号安全设置，保护账号安全</p>
      </div>
    </el-card>

    <el-row :gutter="16">
      <!-- Left Column: Security Settings -->
      <el-col :span="14">
        <!-- Change Password -->
        <el-card class="setting-card" shadow="hover">
          <template #header>
            <div class="card-header">
              <el-icon><Lock /></el-icon>
              <span>修改密码</span>
            </div>
          </template>

          <el-form
            ref="passwordFormRef"
            :model="passwordForm"
            :rules="passwordRules"
            label-width="100px"
            @submit.prevent="handleChangePassword"
          >
            <el-form-item label="旧密码" prop="old_password">
              <el-input name="field"
                v-model="passwordForm.old_password"
                type="password"
                show-password
                placeholder="请输入旧密码"
              />
            </el-form-item>
            <el-form-item label="新密码" prop="new_password">
              <el-input name="field"
                v-model="passwordForm.new_password"
                type="password"
                show-password
                placeholder="请输入新密码"
                @input="onPasswordInput"
              />
              <div class="password-strength" v-if="passwordStrength">
                <div class="strength-bar">
                  <div
                    class="strength-fill"
                    :class="strengthClass"
                    :style="{ width: strengthPercent + '%' }"
                  ></div>
                </div>
                <span class="strength-text" :class="strengthClass">
                  {{ passwordStrength.message }}
                </span>
              </div>
            </el-form-item>
            <el-form-item label="确认密码" prop="confirm_password">
              <el-input name="field"
                v-model="passwordForm.confirm_password"
                type="password"
                show-password
                placeholder="请再次输入新密码"
              />
            </el-form-item>
            <el-form-item>
              <el-button
                type="primary"
                :loading="passwordLoading"
                @click="handleChangePassword"
              >
                修改密码
              </el-button>
            </el-form-item>
          </el-form>
        </el-card>

        <!-- Phone Binding -->
        <el-card class="setting-card" shadow="hover">
          <template #header>
            <div class="card-header">
              <el-icon><Iphone /></el-icon>
              <span>手机绑定</span>
              <el-tag v-if="securitySettings?.phone_bound" type="success" size="small" class="ml-auto">
                已绑定
              </el-tag>
              <el-tag v-else type="warning" size="small" class="ml-auto">
                未绑定
              </el-tag>
            </div>
          </template>

          <div v-if="securitySettings?.phone_bound" class="bound-info">
            <p>已绑定手机号: {{ securitySettings.phone }}</p>
            <el-button type="primary" plain @click="showPhoneBindDialog = true">
              更换手机号
            </el-button>
          </div>
          <div v-else class="unbind-info">
            <p>绑定手机号可以增强账号安全性</p>
            <el-button type="primary" @click="showPhoneBindDialog = true">
              立即绑定
            </el-button>
          </div>
        </el-card>
      </el-col>

      <!-- Right Column: Security Status & Logs -->
      <el-col :span="10">
        <!-- Security Status -->
        <el-card class="setting-card" shadow="hover">
          <template #header>
            <div class="card-header">
              <el-icon><Setting /></el-icon>
              <span>安全状态</span>
            </div>
          </template>

          <div class="security-status">
            <div class="status-item">
              <span class="status-label">密码强度</span>
              <el-tag :type="passwordStrengthTagType" size="small">
                {{ passwordStrengthTagText }}
              </el-tag>
            </div>
            <div class="status-item">
              <span class="status-label">手机验证</span>
              <el-tag :type="securitySettings?.phone_bound ? 'success' : 'warning'" size="small">
                {{ securitySettings?.phone_bound ? '已验证' : '未验证' }}
              </el-tag>
            </div>
            <div class="status-item">
              <span class="status-label">账号锁定</span>
              <el-tag :type="securitySettings?.account_locked ? 'danger' : 'success'" size="small">
                {{ securitySettings?.account_locked ? '已锁定' : '正常' }}
              </el-tag>
            </div>
            <div class="status-item">
              <span class="status-label">上次登录IP</span>
              <span class="status-value">{{ securitySettings?.last_login_ip || '无' }}</span>
            </div>
            <div class="status-item">
              <span class="status-label">上次登录时间</span>
              <span class="status-value">
                {{ securitySettings?.last_login_time ? formatTime(securitySettings.last_login_time) : '无' }}
              </span>
            </div>
          </div>
        </el-card>

        <!-- Login Logs -->
        <el-card class="setting-card" shadow="hover">
          <template #header>
            <div class="card-header">
              <el-icon><Document /></el-icon>
              <span>登录日志</span>
            </div>
          </template>

          <el-table :data="loginLogs" stripe size="small" max-height="400">
            <el-table-column prop="login_time" label="时间" width="160">
              <template #default="{ row }">
                {{ formatTime(row.login_time) }}
              </template>
            </el-table-column>
            <el-table-column prop="ip" label="IP地址" width="130" />
            <el-table-column prop="device" label="设备" width="80" />
            <el-table-column prop="status" label="状态" width="80">
              <template #default="{ row }">
                <el-tag :type="row.status === 'success' ? 'success' : 'danger'" size="small">
                  {{ row.status === 'success' ? '成功' : '失败' }}
                </el-tag>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>

    <!-- Phone Bind Dialog -->
    <el-dialog
      v-model="showPhoneBindDialog"
      title="绑定手机号"
      width="400px"
      :close-on-click-modal="false"
    >
      <el-form ref="phoneFormRef" :model="phoneForm" :rules="phoneRules" label-width="80px">
        <el-form-item label="手机号" prop="phone">
          <el-input name="field" v-model="phoneForm.phone" placeholder="请输入手机号" maxlength="11" />
        </el-form-item>
        <el-form-item label="验证码" prop="code">
          <div class="code-input-row">
            <el-input name="field" v-model="phoneForm.code" placeholder="请输入验证码" maxlength="6" />
            <el-button
              type="primary"
              :disabled="codeCooldown > 0"
              :loading="sendingCode"
              @click="handleSendCode"
            >
              {{ codeCooldown > 0 ? `${codeCooldown}s` : '获取验证码' }}
            </el-button>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showPhoneBindDialog = false">取消</el-button>
        <el-button type="primary" :loading="bindingPhone" @click="handleBindPhone">
          确认绑定
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, onUnmounted } from "vue";
import { ElMessage } from "element-plus";
import type { FormInstance, FormRules } from "element-plus";
import { Lock, Iphone, Setting, Document } from "@element-plus/icons-vue";
import {
  changePassword,
  checkPasswordStrength,
  sendVerifyCode,
  bindPhone,
  getSecuritySettings,
  getLoginLogs,
} from "@/api/security";
import type { SecuritySettings, LoginLog, PasswordStrengthResult } from "@/types/security";

// Security settings state
const securitySettings = ref<SecuritySettings | null>(null);
const loginLogs = ref<LoginLog[]>([]);

// Password change
const passwordFormRef = ref<FormInstance>();
const passwordLoading = ref(false);
const passwordStrength = ref<PasswordStrengthResult | null>(null);
const passwordForm = reactive({
  old_password: "",
  new_password: "",
  confirm_password: "",
});

const validateConfirmPassword = (_rule: any, value: string, callback: any) => {
  if (value !== passwordForm.new_password) {
    callback(new Error("两次输入的密码不一致"));
  } else {
    callback();
  }
};

const passwordRules = reactive<FormRules>({
  old_password: [{ required: true, message: "请输入旧密码", trigger: "blur" }],
  new_password: [
    { required: true, message: "请输入新密码", trigger: "blur" },
    { min: 8, message: "密码长度不能少于8位", trigger: "blur" },
  ],
  confirm_password: [
    { required: true, message: "请确认新密码", trigger: "blur" },
    { validator: validateConfirmPassword, trigger: "blur" },
  ],
});

const strengthPercent = computed(() => {
  if (!passwordStrength.value) return 0;
  return (passwordStrength.value.score / 5) * 100;
});

const strengthClass = computed(() => {
  if (!passwordStrength.value) return "";
  const score = passwordStrength.value.score;
  if (score <= 1) return "weak";
  if (score <= 3) return "medium";
  return "strong";
});

const passwordStrengthTagType = computed(() => {
  if (!passwordStrength.value) return "info";
  const score = passwordStrength.value.score;
  if (score <= 1) return "danger";
  if (score <= 3) return "warning";
  return "success";
});

const passwordStrengthTagText = computed(() => {
  if (!passwordStrength.value) return "未检测";
  const score = passwordStrength.value.score;
  if (score <= 1) return "弱";
  if (score <= 3) return "中";
  return "强";
});

let passwordCheckTimer: any = null;
function onPasswordInput(val: string) {
  if (passwordCheckTimer) clearTimeout(passwordCheckTimer);
  if (!val || val.length < 4) {
    passwordStrength.value = null;
    return;
  }
  passwordCheckTimer = setTimeout(async () => {
    try {
      passwordStrength.value = await checkPasswordStrength(val);
    } catch {
      passwordStrength.value = null;
    }
  }, 300);
}

async function handleChangePassword() {
  if (!passwordFormRef.value) return;
  await passwordFormRef.value.validate(async (valid) => {
    if (!valid) return;
    passwordLoading.value = true;
    try {
      const res = await changePassword({
        old_password: passwordForm.old_password,
        new_password: passwordForm.new_password,
      });
      if (res.code === 0) {
        ElMessage.success("密码修改成功，请重新登录");
        passwordForm.old_password = "";
        passwordForm.new_password = "";
        passwordForm.confirm_password = "";
        passwordStrength.value = null;
      } else {
        ElMessage.error(res.message || "修改失败");
      }
    } catch (err: any) {
      ElMessage.error(err.message || "修改密码失败");
    } finally {
      passwordLoading.value = false;
    }
  });
}

// Phone binding
const showPhoneBindDialog = ref(false);
const phoneFormRef = ref<FormInstance>();
const sendingCode = ref(false);
const bindingPhone = ref(false);
const codeCooldown = ref(0);
const phoneForm = reactive({
  phone: "",
  code: "",
});

const phoneRules = reactive<FormRules>({
  phone: [
    { required: true, message: "请输入手机号", trigger: "blur" },
    { pattern: /^1[3-9]\d{9}$/, message: "手机号格式不正确", trigger: "blur" },
  ],
  code: [
    { required: true, message: "请输入验证码", trigger: "blur" },
    { len: 6, message: "验证码为6位", trigger: "blur" },
  ],
});

async function handleSendCode() {
  if (!phoneFormRef.value) return;
  try {
    await phoneFormRef.value.validateField("phone");
  } catch {
    return;
  }
  sendingCode.value = true;
  try {
    const res = await sendVerifyCode(phoneForm.phone);
    if (res.code === 0) {
      ElMessage.success(res.data?.hint || "验证码已发送");
      codeCooldown.value = 60;
      const timer = setInterval(() => {
        codeCooldown.value--;
        if (codeCooldown.value <= 0) clearInterval(timer);
      }, 1000);
    } else {
      ElMessage.error(res.message || "发送失败");
    }
  } catch (err: any) {
    ElMessage.error(err.message || "发送验证码失败");
  } finally {
    sendingCode.value = false;
  }
}

async function handleBindPhone() {
  if (!phoneFormRef.value) return;
  await phoneFormRef.value.validate(async (valid) => {
    if (!valid) return;
    bindingPhone.value = true;
    try {
      const res = await bindPhone(phoneForm.phone, phoneForm.code);
      if (res.code === 0) {
        ElMessage.success("手机号绑定成功");
        showPhoneBindDialog.value = false;
        phoneForm.phone = "";
        phoneForm.code = "";
        await loadSecuritySettings();
      } else {
        ElMessage.error(res.message || "绑定失败");
      }
    } catch (err: any) {
      ElMessage.error(err.message || "绑定手机号失败");
    } finally {
      bindingPhone.value = false;
    }
  });
}

// Load data
async function loadSecuritySettings() {
  try {
    securitySettings.value = await getSecuritySettings();
  } catch (err: any) {
    console.error("Failed to load security settings:", err);
  }
}

async function loadLoginLogs() {
  try {
    const res = await getLoginLogs({ pageSize: 20, currentPage: 1 });
    loginLogs.value = res.list || [];
  } catch (err: any) {
    console.error("Failed to load login logs:", err);
  }
}

function formatTime(ts: number) {
  if (!ts) return "";
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

onMounted(() => {
  loadSecuritySettings();
  loadLoginLogs();
});

onUnmounted(() => {
  if (passwordCheckTimer) clearTimeout(passwordCheckTimer);
});
</script>

<style scoped>
.security-settings-page {
  padding: 16px;
}

.header-card {
  margin-bottom: 16px;
}

.page-header h2 {
  margin: 0 0 4px 0;
  font-size: 20px;
  font-weight: 600;
}

.page-header .desc {
  margin: 0;
  color: #909399;
  font-size: 13px;
}

.setting-card {
  margin-bottom: 16px;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
}

.ml-auto {
  margin-left: auto;
}

/* Password strength */
.password-strength {
  margin-top: 8px;
  width: 100%;
}

.strength-bar {
  height: 4px;
  background: #e4e7ed;
  border-radius: 2px;
  overflow: hidden;
  margin-bottom: 4px;
}

.strength-fill {
  height: 100%;
  transition: width 0.3s ease, background 0.3s ease;
  border-radius: 2px;
}

.strength-fill.weak {
  background: #f56c6c;
}

.strength-fill.medium {
  background: #e6a23c;
}

.strength-fill.strong {
  background: #67c23a;
}

.strength-text {
  font-size: 12px;
}

.strength-text.weak {
  color: #f56c6c;
}

.strength-text.medium {
  color: #e6a23c;
}

.strength-text.strong {
  color: #67c23a;
}

/* Phone binding */
.bound-info,
.unbind-info {
  text-align: center;
  padding: 16px 0;
}

.bound-info p,
.unbind-info p {
  margin: 0 0 12px 0;
  color: #606266;
}

.code-input-row {
  display: flex;
  gap: 8px;
  width: 100%;
}

.code-input-row .el-input {
  flex: 1;
}

/* Security status */
.security-status {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.status-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid #f0f0f0;
}

.status-item:last-child {
  border-bottom: none;
}

.status-label {
  font-size: 14px;
  color: #606266;
}

.status-value {
  font-size: 13px;
  color: #303133;
  font-family: monospace;
}
</style>
