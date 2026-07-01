# AI 素材管家 - 开发强制约束 (Quality Gates)

## 开发强制约束
任何页面改动后，开发者（Claude Code）**必须**验证以下内容：

### 1. 构建验证
- [ ] `npm run build:mp-weixin` 构建成功（无 error）
- [ ] EventTarget polyfill 已注入 `vendor.js` 和 `app.js`（前 5 行包含 `EventTarget`）
- [ ] 构建产物存在于 `dist/build/mp-weixin/`

### 2. 字段契约检查
- [ ] 页面 `data()` 中定义的字段 ↔ `cloud.js` 存储/读取字段一致
- [ ] 表单提交字段 ↔ 云函数接收字段一致
- [ ] 新增字段已在 `cloud.js` 的 `saveProduct()`/`updateProduct()` 中处理

### 3. 路由完整性
- [ ] 新建页面已在 `pages.json` 的 `pages` 数组中注册
- [ ] `pages.json` 中注册的路径对应的 `.vue` 文件存在
- [ ] TabBar 页面配置正确（非 `custom: true`）

### 4. 集成完整性（系统性漏项防护）
- [ ] 新创建的 `src/utils/xxx-engine.js` 已被至少一个页面 import 并调用
- [ ] 新增事件同步：页面有 `uni.$on` 且有对应页面 `uni.$emit`
- [ ] 新增 TabBar 组件已在页面中引用 `<custom-tabbar>`（如使用自定义 TabBar）

### 5. 权限与安全
- [ ] AI 功能受账号级 `aiEnabled` 开关控制
- [ ] 删除/导出/批量操作有权限检查（`can(userRole, action)`）
- [ ] 无硬编码 Secret Key（API Key 从 Settings 页读取）
- [ ] 无 `console.log` 调试信息残留（生产环境）

### 6. 存储一致性
- [ ] `uni.setStorageSync` 使用的 key 遵循 `app:xxx` 或 `user:xxx` 命名规范
- [ ] 同一数据不在不同文件中用不同 key 存储

---

## QA 流程（Hermes 执行）
1. Claude 完成开发 → 标记 `[开发]✅`
2. Claude 执行自检 → 标记 `[自检]✅`
3. Hermes 运行 `qa-integration-pass` skill → 生成 QA 报告
4. 新建独立 Review Session → AI Review 代码 + 需求完整性
5. Hermes 审阅 Review 报告 → 决定通过或打回

## 禁止事项
- ❌ 禁止未经验证的代码提交到 `dist/`
- ❌ 禁止 Mock 数据冒充真实 API 调用
- ❌ 禁止跳过 EventTarget polyfill 注入
- ❌ 禁止在小程序前端硬编码 CloudBase Secret Key
