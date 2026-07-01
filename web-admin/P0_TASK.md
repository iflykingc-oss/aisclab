# P0 紧急修复任务

## 任务 1: Employee 角色路由权限修复
**目标**: 为 Employee 角色添加正确的路由访问权限

**需要修改的文件**:
1. `src/router/modules/system.ts` - 更新路由 roles 配置
2. `src/router/index.ts` - 检查路由守卫逻辑
3. `src/stores/modules/user.ts` - 检查用户角色处理

**要求**:
- Employee 可访问路由:
  - `/dashboard/index` - 数据看板（只读）
  - `/material/index` - 素材库（只读）
  - `/material/templates` - 模板库
  - `/system/training` - 培训中心
  - `/system/knowledge-base` - 知识库（只读）
  - `/system/course-learn` - 课程学习
  - `/system/ai-practice` - AI 陪练
  - `/system/report-center` - 报表中心（只读）
  - `/system/my-training` - 我的学习（新增）
  - `/system/my-records` - 学习记录（新增）

- Employee 不可访问路由:
  - `/system/quota-allocation`
  - `/system/audit-logs`
  - `/system/announcements`
  - `/system/package-plan`
  - `/system/plan-manage`
  - `/system/industry-prompts`
  - `/system/audit-manage`
  - `/system/role`
  - `/ai-manage/model`
  - `/user-manage`

**角色标识**:
- admin: 超级管理员
- shop_admin / boss: 店长/老板
- employee: 员工

## 任务 2: shopId 数据隔离
**目标**: 在 Axios 请求拦截器中自动注入 shopId

**需要修改的文件**:
1. `src/utils/request.ts` 或等效的请求封装文件
2. `src/stores/modules/user.ts` - 确保 shopId 存储在用户信息中

**要求**:
- 所有 API 请求自动携带 shopId 参数
- 从用户信息中获取 shopId 并注入到请求头或参数中
- 如果用户信息中没有 shopId，记录警告但不阻断请求

## 任务 3: 403 权限拒绝页面完善
**目标**: 完善无权访问时的用户体验

**需要修改的文件**:
1. `src/views/error/403.vue` - 优化 403 页面
2. `src/router/index.ts` - 完善路由守卫

**要求**:
- 403 页面显示友好的权限不足提示
- 提供返回首页或上一页的按钮
- 路由守卫在检测到无权访问时跳转到 403 页面
- 显示用户当前角色和所需角色

## 验收标准
1. `pnpm build` 0 errors
2. 三角色路由权限正确过滤
3. shopId 自动注入生效
4. 403 页面正常显示
