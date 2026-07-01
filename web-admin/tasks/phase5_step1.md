# Phase 5 Step 1: 核心业务页面 API 对接

## 任务
将以下 8 个核心业务页面的 Mock 数据替换为真实 CloudBase 云函数调用。

## 优先级 P0 页面
1. **src/views/login/index.vue** - 登录页主组件
2. **src/views/login/components/LoginPhone.vue** - 手机号登录
3. **src/views/login/components/LoginRegist.vue** - 注册
4. **src/views/welcome/index.vue** - 首页看板（已导入 dashboard, usage API）
5. **src/views/material/index.vue** - 素材列表（已导入 material API）
6. **src/views/material/category.vue** - 素材分类（已导入 category API）
7. **src/views/order/index.vue** - 订单列表（已导入 order API）
8. **src/views/system/quota.vue** - 配额管理（已导入 quota API）

## 要求
1. 每个页面查找 Mock 数据（mockData, const xxx = [{...}] 等模式）
2. 替换为 async/await + callFunction 调用
3. 添加 loading 状态和错误处理（try/catch + ElMessage.error）
4. 保持现有 UI 布局不变
5. TypeScript 类型安全
6. 修改后确保 npx tsc --noEmit 0 错误

## 参考
- 已有真实 API 调用示例：src/views/chatai/index.vue
- 云函数调用方式：import { callFunction } from "@/utils/cloudbase"
- API 定义文件：src/api/ 目录下各 .ts 文件

## 验证
修改完成后执行：cd C:\ai-material-manager-web\web-admin && npx tsc --noEmit

## 工作目录
C:\ai-material-manager-web\web-admin
