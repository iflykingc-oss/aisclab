# 小程序端 30 页面商业化打磨任务

## 项目信息
- 路径: `C:\ai-material-manager-uni`
- 框架: uni-app + Vue 3 + uview-plus + TypeScript
- 页面目录: `src/pages/`（注意不是 `pages/`）
- 构建: `npm run build:mp-weixin` → `dist/build/mp-weixin`
- CloudBase env: `cloudbase-8gq37b77786d5313`

## 30 个页面清单

### P0 核心页面（优先打磨）
1. `login/login.vue` - 登录
2. `index/index.vue` - 首页
3. `dashboard/index.vue` - 经营看板
4. `kanban/index.vue` - 看板
5. `library/index.vue` - 素材库

### P1 功能页面
6. `poster/index.vue` - 海报生成
7. `poster/nine-grid.vue` - 九宫格
8. `copywriting/index.vue` - AI 文案
9. `photo-recognition/index.vue` - AI 拍照识图
10. `compliance-check/index.vue` - AI 合规检测
11. `batch-capture/index.vue` - 批量拍摄
12. `nine-grid/index.vue` - 九宫格海报
13. `market/index.vue` - 素材市场
14. `share-market/index.vue` - 共享市场
15. `template-market/index.vue` - 模板市场
16. `cross-store-share/index.vue` - 跨店共享

### P2 管理与工具
17. `audit/index.vue` - 审核管理
18. `employee-quota/index.vue` - 配额管理
19. `notifications/index.vue` - 通知
20. `settings/settings.vue` - 设置
21. `verify/index.vue` - 验证
22. `publish-resource/index.vue` - 发布资源
23. `quote-sheet/index.vue` - 报价单
24. `plan-info/index.vue` - 套餐信息
25. `llm-assistant/index.vue` - LLM 助手

### P3 培训与报表
26. `training/index.vue` - AI 员工培训
27. `knowledge/index.vue` - 知识库
28. `practice/index.vue` - AI 陪练
29. `report/index.vue` - 数据报表
30. `dashboard-table/index.vue` - 数据报表表格

## 打磨标准（与 Web 端一致）

### 1. 加载态
- 所有异步数据加载必须有 loading 状态（u-loading-page 或 u-skeleton）
- 列表数据加载中显示骨架屏
- 按钮点击后防抖 + loading 反馈

### 2. 空状态
- 列表为空时显示 u-empty + 引导文案 + 操作按钮
- 不同场景用不同 empty mode（data/search/list/network）

### 3. 错误提示
- API 失败显示 u-toast 或 u-notice-bar
- 网络错误提供重试按钮
- 表单验证失败显示明确错误信息

### 4. 交互细节
- 列表项点击有 feedback（hover 效果）
- 长列表用 virtual-list 或分页加载
- 图片用 u-image + lazy-load + 错误占位
- 按钮尺寸、颜色统一（primary/success/warning/danger/info）

### 5. 性能优化
- 页面 onReachBottom 分页加载
- 图片压缩/懒加载
- 避免 v-if/v-show 滥用
- 合理使用 computed 缓存

### 6. 响应式
- 适配 iPhone SE ~ iPhone 15 Pro Max
- 安全区域适配（padding-bottom: env(safe-area-inset-bottom)）
- 字体大小单位统一（rpx）

## 执行步骤
1. **逐个页面检查**：读取每个页面，识别问题（缺少 loading/空状态/错误处理）
2. **修复问题**：按上述标准修复每个页面
3. **构建验证**：每修复 5 个页面运行一次 `npm run build:mp-weixin` 确保 0 error
4. **最终构建**：全部修复完成后完整构建验证

## ⚠️ 重要注意事项
- **单行注释 + 代码会导致 Vite 构建失败**：`<script>` 中不能有 `try { /* comment */ code }` 在同一行，必须分行
- 页面路径是 `src/pages/` 不是 `pages/`
- 使用 uview-plus 组件库（不是 Element Plus）
- uni-app 使用 `uni.showToast` 等 API（不是浏览器 API）
- 所有文件必须保持 UTF-8 编码
- 构建命令: `cd C:\ai-material-manager-uni && npm run build:mp-weixin`
- 构建成功标准: 0 errors（Sass deprecation warnings 可忽略）
