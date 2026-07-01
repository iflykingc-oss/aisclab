# Phase 5: Web Admin 端到端联调

## 目标
Web 端所有页面对接真实 CloudBase 云函数，验证从登录到数据展示的完整数据流。

## 当前状态
- Phase 1-4 页面和路由已全部完成 ✅
- .env.production 编码已修复（VITE_PUBLIC_PATH=/, VITE_ROUTER_HISTORY=hash）✅
- 云函数调用框架 cloudbase.ts 已搭建 ✅
- 小程序端云函数：ai-service, auth-service, image-service, ocr, product-service, python-ocr
- Web 端云函数：auth-service, product-service

## 执行步骤

### Step 1: 检查各页面 API 调用状态
遍历以下页面，确认每个页面的数据源是 Mock 还是真实 API：
- src/views/welcome/index.vue (看板首页)
- src/views/material/index.vue (素材列表)
- src/views/material/category.vue (素材分类)
- src/views/material/poster.vue (海报生成)
- src/views/order/index.vue (订单管理)
- src/views/chatai/index.vue (AI 助手)
- src/views/system/quota.vue (配额管理)
- src/views/system/model-config.vue (模型配置)
- src/views/system/audit.vue (操作日志)
- src/views/system/user/index.vue (用户管理)

### Step 2: 修复 Mock 数据为真实 API 调用
对仍使用 Mock 数据的页面，替换为 callFunction 调用。
参考已有实现：src/api/ 下的文件定义。

### Step 3: 验证登录流程
确认 src/views/login/ 下的登录组件能正确调用 auth-service 云函数，
获取用户信息并存储到 localStorage。

### Step 4: 验证权限路由
登录后根据角色（admin/shop_admin/employee）动态加载对应路由。

### Step 5: 构建部署
cd C:\ai-material-manager-web\web-admin
pnpm run build
cloudbase hosting:deploy dist -e cloudbase-8gq37b77786d5313

## 重要规则
1. 不修改云函数代码（云函数由小程序端管理）
2. 不破坏已有页面布局
3. TypeScript 类型安全
4. API 调用失败时显示友好错误提示
5. 构建成功后部署

## 工作目录
C:\ai-material-manager-web\web-admin
