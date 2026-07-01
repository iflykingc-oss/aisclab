# AI 素材管家 - 全量优化任务

## 任务目标
修复走查发现的问题并补充缺失功能，达到商业级交付标准。

## P0 紧急修复

### 1. Employee 角色路由缺失
**问题**: 代码中无 Employee 专属路由，员工无法访问学习中心/陪练功能
**要求**:
- 在 `src/router/modules/system.ts` 中为 Employee 角色添加专属路由
- Employee 可访问: `/system/training`, `/system/knowledge-base`, `/system/course-learn`, `/system/ai-practice`, `/system/report-center`
- Employee 不可访问: `/system/quota-allocation`, `/system/audit-logs`, `/system/announcements`, `/system/package-plan`, `/system/plan-manage`, `/system/industry-prompts`, `/system/audit-manage`, `/system/role`
- 更新路由守卫逻辑，确保 Employee 角色正确过滤

### 2. shopId 数据隔离
**问题**: 前端请求未自动注入 shopId，存在跨店数据泄露风险
**要求**:
- 在 Axios 请求拦截器中自动注入当前用户的 shopId
- 所有数据库查询必须携带 shopId 过滤
- 在 `src/utils/request.ts` 或等效文件中实现

### 3. 403 权限拒绝页面完善
**问题**: 403 页面存在但路由守卫逻辑不完整
**要求**:
- 完善路由守卫，无权访问时正确跳转到 403 页面
- 403 页面显示友好提示和返回按钮

## P1 功能补充

### 4. 员工学习中心
**问题**: Employee 无专属学习中心页面
**要求**:
- 创建 `/system/my-training` 页面（员工专属）
- 显示: 我的课程列表、学习进度、已完成课程、待学习课程
- 支持: 继续学习、查看学习记录、错题本
- 数据从 CloudBase 云函数获取（shopId 隔离）

### 5. 培训记录与错题本
**问题**: 缺少培训记录和错题本功能
**要求**:
- 创建 `/system/my-records` 页面
- 显示: 历史培训记录、考试成绩、错题列表
- 支持: 错题重做、查看解析、导出记录
- 使用 CloudBase 数据库存储

### 6. 小程序端权限逻辑对齐
**问题**: 小程序端权限逻辑可能与 Web 端不一致
**要求**:
- 检查 `C:\ai-material-manager-uni\src\` 下的权限相关代码
- 确保三角色（admin/shop_admin/employee）在小程序端的路由过滤与 Web 端一致
- 补充小程序端的权限守卫逻辑

## P2 优化

### 7. 全局错误边界
**要求**:
- 添加 Vue 全局错误处理器
- 网络请求错误统一处理
- 401 自动跳转登录，403 显示权限不足

### 8. 加载状态优化
**要求**:
- 页面级加载状态统一
- 按钮级 loading 状态
- 数据加载空状态提示

## 验收标准
1. `pnpm build` 0 errors
2. 三角色登录测试通过（Admin/Shop Admin/Employee）
3. 路由权限正确过滤
4. shopId 数据隔离生效
5. 新增功能可正常使用
6. 小程序端 `npm run build:mp-weixin` 0 errors

## 执行顺序
1. 先修复 P0 问题（路由权限 + shopId 隔离）
2. 再补充 P1 功能（学习中心 + 培训记录）
3. 最后优化 P2（错误边界 + 加载状态）
4. 全量构建验证
