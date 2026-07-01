# Phase 5 Step 1: Web Admin API 联调 - P0 核心页面

## 背景
Web 端 Phase 1-4 页面已全部完成，但多数页面仍使用 Mock 数据。
需要将 Mock 数据替换为真实 CloudBase 云函数调用。

## 当前状态审计
- 登录流程 ✅ 已对接 auth-service
- Dashboard API ✅ 已对接 product-service (getDashboardStats 等)
- Material API ✅ 已定义 (material.ts)
- Category API ✅ 已定义 (category.ts)
- Order API ✅ 已定义 (order.ts)
- Quota API ✅ 已定义 (quota.ts)
- 云函数已部署：auth-service, product-service, ai-service

## 任务清单

### Task 1: src/views/material/index.vue - 素材列表
- 当前状态：导入 material API 但未使用 callFunction
- 需要：替换 Mock 数据为 callFunction("product-service", { action: "listProducts" })
- 添加分页、loading、错误处理

### Task 2: src/views/material/category.vue - 素材分类
- 当前状态：导入 category API 但仍用 Mock
- 需要：替换为真实 API 调用

### Task 3: src/views/order/index.vue - 订单列表
- 当前状态：导入 order API 但仍用 Mock
- 需要：替换为 callFunction 调用

### Task 4: src/views/system/quota.vue - 配额管理
- 当前状态：导入 quota API 但仍用 Mock
- 需要：替换为 callFunction("product-service", { action: "getQuotaList" })

### Task 5: src/views/system/audit.vue - 操作日志
- 当前状态：导入 audit API 但仍用 Mock
- 需要：替换为 callFunction("product-service", { action: "getAuditLogs" })

## 实现规范
1. 使用 `import { callFunction } from "@/utils/cloudbase"`
2. async/await + try/catch + ElMessage.error 错误处理
3. 添加 ref loading 状态
4. 保持现有 UI 布局不变
5. TypeScript 类型安全
6. 每改完一个文件，运行 `npx tsc --noEmit` 验证

## 工作目录
C:\ai-material-manager-web\web-admin
