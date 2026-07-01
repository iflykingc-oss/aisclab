<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="page-header">
          <h2>主题设置</h2>
          <div>
            <el-button @click="resetTheme">恢复默认</el-button>
            <el-button type="primary" @click="saveTheme">保存主题</el-button>
          </div>
        </div>
      </template>

      <el-row :gutter="24">
        <!-- 左侧：设置面板 -->
        <el-col :span="14">
          <el-card shadow="never" class="settings-panel">
            <template #header><span>主题配置</span></template>

            <el-form label-width="100px">
              <el-form-item label="主题名称">
                <el-input v-model="themeForm.name" placeholder="自定义主题名称" />
              </el-form-item>

              <el-form-item label="主色调">
                <el-color-picker v-model="themeForm.primaryColor" show-alpha />
                <span class="color-value">{{ themeForm.primaryColor }}</span>
              </el-form-item>

              <el-form-item label="成功色">
                <el-color-picker v-model="themeForm.successColor" />
              </el-form-item>

              <el-form-item label="警告色">
                <el-color-picker v-model="themeForm.warningColor" />
              </el-form-item>

              <el-form-item label="危险色">
                <el-color-picker v-model="themeForm.dangerColor" />
              </el-form-item>

              <el-form-item label="背景色">
                <el-color-picker v-model="themeForm.bgColor" show-alpha />
              </el-form-item>

              <el-form-item label="圆角大小">
                <el-slider v-model="themeForm.borderRadius" :min="0" :max="20" show-input input-size="small" style="width: 300px" />
              </el-form-item>

              <el-form-item label="字体大小">
                <el-select v-model="themeForm.fontSize" style="width: 150px">
                  <el-option label="小 (12px)" value="small" />
                  <el-option label="中 (14px)" value="medium" />
                  <el-option label="大 (16px)" value="large" />
                </el-select>
              </el-form-item>

              <el-form-item label="侧栏风格">
                <el-radio-group v-model="themeForm.sidebarStyle">
                  <el-radio-button value="dark">深色</el-radio-button>
                  <el-radio-button value="light">浅色</el-radio-button>
                  <el-radio-button value="gradient">渐变</el-radio-button>
                </el-radio-group>
              </el-form-item>
            </el-form>
          </el-card>

          <!-- 预设主题 -->
          <el-card shadow="never" style="margin-top: 16px">
            <template #header><span>预设主题</span></template>
            <div class="preset-themes">
              <div v-for="preset in presets" :key="preset.name" class="preset-card" :class="{ active: activePreset === preset.name }" @click="applyPreset(preset)">
                <div class="preset-colors">
                  <span v-for="c in preset.colors" :key="c" :style="{ background: c }"></span>
                </div>
                <span>{{ preset.name }}</span>
              </div>
            </div>
          </el-card>
        </el-col>

        <!-- 右侧：预览区域 -->
        <el-col :span="10">
          <el-card shadow="never">
            <template #header><span>实时预览</span></template>
            <div class="preview-area" :style="{ '--preview-primary': themeForm.primaryColor, '--preview-radius': themeForm.borderRadius + 'px' }">
              <div class="preview-sidebar" :class="themeForm.sidebarStyle">
                <div class="preview-logo">Logo</div>
                <div class="preview-menu-item active">首页</div>
                <div class="preview-menu-item">管理</div>
                <div class="preview-menu-item">设置</div>
              </div>
              <div class="preview-content">
                <h4>预览标题</h4>
                <p>这是一段预览文本，展示主题效果。</p>
                <div class="preview-buttons">
                  <el-button type="primary" size="small">主按钮</el-button>
                  <el-button type="success" size="small">成功</el-button>
                  <el-button type="warning" size="small">警告</el-button>
                  <el-button type="danger" size="small">危险</el-button>
                </div>
                <el-card shadow="never" class="preview-inner-card">
                  <span>卡片内容区域</span>
                </el-card>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'

const activePreset = ref('科技蓝')

const themeForm = reactive({
  name: '自定义主题',
  primaryColor: '#409eff',
  successColor: '#67c23a',
  warningColor: '#e6a23c',
  dangerColor: '#f56c6c',
  bgColor: '#ffffff',
  borderRadius: 4,
  fontSize: 'medium',
  sidebarStyle: 'dark'
})

const presets = ref([
  { name: '科技蓝', colors: ['#409eff', '#ecf5ff', '#333'] },
  { name: '墨绿', colors: ['#67c23a', '#f0f9eb', '#333'] },
  { name: '暖橙', colors: ['#e6a23c', '#fdf6ec', '#333'] },
  { name: '玫红', colors: ['#f56c6c', '#fef0f0', '#333'] },
  { name: '深空灰', colors: ['#303133', '#606266', '#f5f7fa'] }
])

onMounted(() => { ElMessage.info('主题设置已加载') })

function applyPreset(preset: any) {
  activePreset.value = preset.name
  const colorMap: Record<string, string> = { '科技蓝': '#409eff', '墨绿': '#67c23a', '暖橙': '#e6a23c', '玫红': '#f56c6c', '深空灰': '#303133' }
  themeForm.primaryColor = colorMap[preset.name] || '#409eff'
  ElMessage.success(`已应用预设主题: ${preset.name}`)
}

function resetTheme() {
  Object.assign(themeForm, {
    name: '默认主题', primaryColor: '#409eff', successColor: '#67c23a',
    warningColor: '#e6a23c', dangerColor: '#f56c6c', bgColor: '#ffffff',
    borderRadius: 4, fontSize: 'medium', sidebarStyle: 'dark'
  })
  activePreset.value = '科技蓝'
  ElMessage.info('已恢复默认主题')
}

function saveTheme() {
  ElMessage.success('主题设置已保存')
}
</script>

<style scoped>
.page-container { padding: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; }
.page-header h2 { margin: 0; font-size: 18px; color: #303133; }
.color-value { margin-left: 12px; font-size: 13px; color: #909399; font-family: monospace; }
.preset-themes { display: flex; gap: 12px; flex-wrap: wrap; }
.preset-card { padding: 12px 16px; border: 2px solid #ebeef5; border-radius: 8px; cursor: pointer; text-align: center; transition: all 0.2s; }
.preset-card:hover, .preset-card.active { border-color: #409eff; background: #ecf5ff; }
.preset-colors { display: flex; gap: 4px; margin-bottom: 6px; justify-content: center; }
.preset-colors span { width: 20px; height: 20px; border-radius: 50%; display: inline-block; border: 1px solid #ddd; }
.preview-area { display: flex; height: 400px; border: 1px solid #ebeef5; border-radius: 8px; overflow: hidden; }
.preview-sidebar { width: 120px; padding: 16px 0; }
.preview-sidebar.dark { background: #304156; }
.preview-sidebar.light { background: #fff; border-right: 1px solid #ebeef5; }
.preview-sidebar.gradient { background: linear-gradient(180deg, #409eff, #66b1ff); }
.preview-logo { color: #fff; font-weight: bold; padding: 0 12px 16px; text-align: center; }
.preview-sidebar.light .preview-logo { color: #303133; }
.preview-sidebar.gradient .preview-logo { color: #fff; }
.preview-menu-item { padding: 8px 12px; font-size: 13px; cursor: pointer; }
.preview-sidebar.dark .preview-menu-item { color: #bfcbd9; }
.preview-sidebar.dark .preview-menu-item.active { color: #409eff; background: #263445; }
.preview-sidebar.light .preview-menu-item { color: #606266; }
.preview-sidebar.light .preview-menu-item.active { color: #409eff; background: #ecf5ff; }
.preview-sidebar.gradient .preview-menu-item { color: rgba(255,255,255,0.8); }
.preview-sidebar.gradient .preview-menu-item.active { color: #fff; background: rgba(255,255,255,0.2); }
.preview-content { flex: 1; padding: 16px; background: #f5f7fa; }
.preview-content h4 { margin: 0 0 8px; }
.preview-content p { color: #606266; margin-bottom: 12px; }
.preview-buttons { display: flex; gap: 8px; margin-bottom: 12px; }
.preview-inner-card { background: #fff; }
</style>
