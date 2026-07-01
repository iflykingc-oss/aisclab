# Web 端菜单结构重构 + 订单管理 API 接入

## 项目路径
`C:\ai-material-manager-web\web-admin`

## 背景
当前菜单结构混乱，需要重新组织。同时用户要求加入**订单管理 + 第三方 API 接入**能力（支持抖店/淘宝/京东等电商平台订单同步）。

## 目标
1. 将当前 9 个顶级分类重构成 **7 个**（新增订单中心）
2. 每个顶级菜单 ≤ 12 个子项
3. 订单管理支持第三方平台 API 接入（商家自己配置 API Key）
4. 权限模型：管理员开通能力 → 分配给店员

## 新菜单结构

### 1. 🏠 工作台 (rank: 0)
| 页面 | 路径 | 角色 | 说明 |
|------|------|------|------|
| 经营看板 | `/dashboard/index` | 全部 | |
| 欢迎页 | `/welcome/index` | 全部 | |
| 消息中心 | `/notifications/index` | 全部 | 从独立顶级菜单移入 |

### 2. 📦 素材中心 (rank: 1)
| 页面 | 路径 | 角色 | 说明 |
|------|------|------|------|
| 素材列表 | `/material/index` | 全部 | |
| 素材上传 | `/material/upload` | 全部 | |
| 模板市场 | `/material/templates` | 全部 | |
| 素材市场 | `/material/market` | 全部 | |
| 海报生成 | `/material/poster` | 全部 | |
| 素材工具 | `/material/tools` | admin/boss/shop_admin | |
| 审核工作流 | `/material/review-workflow` | admin/boss/shop_admin | |
| 批量营销 | `/material/batch-campaign` | admin/boss/shop_admin | |
| 跨店共享 | `/material/cross-store-share` | admin/boss/shop_admin | |
| 共享市场 | `/material/share-market` | admin/boss/shop_admin | |
| 分享链接 | `/material/share-links` | 全部 | |
| 分类管理 | `/material/category` | admin/boss/shop_admin | |
| 标签管理 | `/material/tag-manage` | admin/boss/shop_admin | |
| 回收站 | `/material/recycle-bin` | 全部 | |
| 版本历史 | `/material/version-history` | 全部 | |
| 我的收藏 | `/material/favorites` | 全部 | |
| 操作日志 | `/material/operation-logs` | admin/boss/shop_admin | |

### 3. 🛒 订单中心 (rank: 2) — 新增
| 页面 | 路径 | 角色 | 说明 |
|------|------|------|------|
| 订单列表 | `/order/index` | admin/boss/shop_admin | 查看所有订单，支持筛选/搜索/导出 |
| 订单同步 | `/order/sync` | admin/boss/shop_admin | 手动/自动同步第三方平台订单 |
| 平台配置 | `/order/platform-config` | admin | 配置抖店/淘宝/京东等平台 API Key |
| 订单分析 | `/order/analytics` | admin/boss/shop_admin | 订单趋势、转化率、热销商品分析 |

**第三方 API 接入架构**：
- 支持的电商平台：抖店（抖音电商）、淘宝/天猫、京东、拼多多、快手
- 商家在"平台配置"页面自行配置 API Key（AppKey/AppSecret/AccessToken）
- API Key 加密存储在数据库 `order_platform_config` 集合
- 云函数 `order-service` 负责调用各平台 API 拉取订单数据
- 权限模型：
  - admin：可以配置平台 API Key + 开通/关闭订单功能
  - boss/shop_admin：管理员开通后可使用订单列表/同步/分析
  - employee：默认不可见，管理员可单独授权

**数据库设计**（需创建集合）：
- `order_platform_config`：{ shopId, platform, appKey, appSecret, accessToken, refreshToken, enabled, createdAt }
- `orders`：{ orderId, shopId, platform, buyerInfo, items[], totalAmount, status, payTime, shipTime, syncTime }

**云函数设计**（order-service）：
- `syncOrders`：从配置的平台拉取订单
- `getOrderList`：查询本地订单数据
- `getOrderAnalytics`：订单分析统计
- 每个平台有独立的 API adapter（doudian.ts, taobao.ts, jd.ts 等）

### 4. 🤖 AI 中心 (rank: 3)
| 页面 | 路径 | 角色 | 来源 |
|------|------|------|------|
| AI 助手 | `/chatai/index` | admin/boss/shop_admin | 从独立顶级菜单移入 |
| AI 工具箱 | `/ai-toolbox/index` | 全部 | 从独立顶级菜单移入 |
| 智能抠图 | `/ai-toolbox/remove-bg` | 全部 | 同上 |
| 高清放大 | `/ai-toolbox/upscale` | 全部 | 同上 |
| 提示词库 | `/ai-toolbox/prompt-library` | 全部 | 同上 |
| AI 文案 | `/material/ai-copywriting` | admin/boss/shop_admin | 从素材管理移入 |
| 拍照识图 | `/material/photo-recognition` | admin/boss/shop_admin | 从素材管理移入 |
| AI 合规检测 | `/compliance/check` | admin/boss/shop_admin | 从系统管理移入 |
| 内容审核池 | `/compliance/review-pool` | admin/boss/shop_admin | 从系统管理移入 |
| 模型配置 | `/ai-manage/model` | admin/boss/shop_admin | 从独立顶级菜单移入 |
| 合规规则配置 | `/compliance/settings` | admin | 从系统管理移入 |

### 5. 🎓 培训中心 (rank: 4)
| 页面 | 路径 | 角色 | 说明 |
|------|------|------|------|
| 员工培训 | `/system/training` | 全部 | |
| 知识库管理 | `/system/knowledge-base` | 全部 | |
| 知识图谱 | `/system/knowledge-graph` | 全部 | |
| 微课程设计 | `/system/course-design` | admin/boss/shop_admin | |
| 课程学习 | `/system/course-learn` | 全部 | |
| 智能学习路径 | `/system/smart-learning-path` | 全部 | |
| AI 陪练 | `/system/ai-practice` | 全部 | |
| 认证中心 | `/system/certification` | 全部 | |
| 培训任务指派 | `/system/training/assignments` | admin/boss/shop_admin | |
| 我的培训任务 | `/system/training/my-tasks` | 全部 | |
| 我的学习 | `/system/my-training` | 全部 | |
| 学习记录 | `/system/my-records` | 全部 | |
| 培训统计 | `/system/training/stats` | admin/boss/shop_admin | |

### 6. 📊 数据中心 (rank: 5)
| 页面 | 路径 | 角色 | 来源 |
|------|------|------|------|
| 报表中心 | `/system/report-center` | 全部 | 从系统管理移入 |
| 导出中心 | `/reports/export-center` | 全部 | 已存在 |
| 自定义报表 | `/reports/custom-report` | admin/boss/shop_admin | 已存在 |
| 数据分析 | `/system/data-analysis` | admin/boss/shop_admin | 从系统管理移入 |
| 异常预警 | `/reports/anomaly-log` | admin/boss/shop_admin | 已存在 |
| A/B 测试 | `/system/ab-testing` | admin/boss/shop_admin | 从系统管理移入 |
| 行为分析 | `/system/behavior-analytics` | admin/boss/shop_admin | 从系统管理移入 |
| 效果归因 | `/system/attribution-analysis` | admin/boss/shop_admin | 从系统管理移入 |

### 7. ⚙️ 系统设置 (rank: 6)
| 页面 | 路径 | 角色 | 说明 |
|------|------|------|------|
| 用户管理 | `/user-manage/index` | admin/boss/shop_admin | 从独立顶级菜单移入 |
| 角色管理 | `/system/role` | admin | |
| 权限管理 | `/system/permission` | admin | 新增：功能权限开关（订单/AI/培训等） |
| 配额分配 | `/system/quota-allocation` | admin | |
| AI 配额管理 | `/system/quota-management` | admin | |
| 配额消耗日志 | `/system/quota-logs` | admin/boss/shop_admin | |
| 审计日志 | `/system/audit-logs` | admin | |
| 公告管理 | `/system/announcements` | admin | |
| 套餐计划 | `/system/package-plan` | admin | |
| 计划管理 | `/system/plan-manage` | admin | |
| 行业提示词 | `/system/industry-prompts` | admin | |
| 审核管理 | `/system/audit-manage` | admin | |
| 账号安全 | `/system/security-settings` | 全部 | |
| 主题设置 | `/system/theme-settings` | 全部 | |
| 站点配置 | `/system/config` | admin | |
| 定时任务 | `/system/tasks` | admin | |

## 执行步骤

### 步骤 1：创建订单中心页面文件
创建以下文件（商业级质量，带 Mock 数据 + ECharts）：
1. `src/views/order/index.vue` — 订单列表（表格 + 筛选 + 状态标签 + 分页 + 批量操作）
2. `src/views/order/sync.vue` — 订单同步（平台选择 + 同步状态 + 进度条 + 手动/自动开关）
3. `src/views/order/platform-config.vue` — 平台 API 配置（抖店/淘宝/京东/拼多多/快手卡片式配置页 + 加密存储提示）
4. `src/views/order/analytics.vue` — 订单分析（ECharts 折线图/饼图/柱状图 + 趋势分析）

### 步骤 2：创建订单 API 层
1. `src/api/order.ts` — 订单相关 API 调用（getOrderList, syncOrders, getPlatformConfig, savePlatformConfig, getOrderAnalytics）
2. `src/api/order.ts` 使用 `callFunction('order-service', { action, data })` 模式

### 步骤 3：创建云函数 order-service
1. `cloudfunctions/order-service/index.js` — 订单云函数骨架
2. 包含 actions：syncOrders, getOrderList, getPlatformConfig, savePlatformConfig, getOrderAnalytics
3. 预留平台 adapter 接口（不实现具体平台对接，留接口）

### 步骤 4：重路由模块文件
1. 修改 `src/router/index.ts` 中的路由分组
2. 添加订单中心路由
3. 更新 `meta.title` 和 `meta.icon` 匹配新分类
4. 确保 `meta.rank` 正确排序

### 步骤 5：添加权限管理功能
1. 在"系统设置"中添加"权限管理"页面
2. 功能权限开关：admin 可以开通/关闭各个模块（订单/AI/培训/数据分析等）
3. 二级授权：管理员开通后，boss/shop_admin 可以给 employee 分配子权限
4. 权限数据存储：扩展 `sys_permissions` 集合或使用 `tenant_industry_access`

### 步骤 6：更新 layout 菜单生成逻辑
1. 检查 `src/layout/` 中的菜单渲染逻辑
2. 确保新路由分组能正确生成侧边栏菜单
3. 删除 layout 中所有硬编码的 `<el-menu-item>`

### 步骤 7：更新页面内部路由跳转
1. 搜索所有 `$router.push` 和 `<router-link>` 中引用旧路径的地方
2. 更新路径引用
3. 检查权限路由生成 `src/api/routes.ts`

### 步骤 8：验证
1. `pnpm build` 必须 0 errors
2. `vue-tsc --noEmit` 必须 0 errors

## Icon 映射

| 顶级菜单 | Icon |
|---------|------|
| 工作台 | `ri/home-fill` |
| 素材中心 | `ri/image-edit-line` |
| 订单中心 | `ri/shopping-cart-2-line` |
| AI 中心 | `ri/sparkling-2-line` |
| 培训中心 | `ri/book-read-line` |
| 数据中心 | `ri/bar-chart-grouped-line` |
| 系统设置 | `ri/settings-3-line` |

## 交付要求

1. 列出所有修改的文件
2. `pnpm build` 通过
3. `vue-tsc --noEmit` 通过
4. 订单中心 4 个页面全部可用（Mock 数据 + 交互完整）
5. 权限管理页面可用（功能开关 + 二级授权 UI）
