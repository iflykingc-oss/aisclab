# Web 端菜单结构重构任务

## 项目路径
`C:\ai-material-manager-web\web-admin`

## 背景
当前菜单结构混乱，"系统管理"塞了 36 个功能（占总量 52%），AI 功能分散在 4 个顶级菜单，用户找不到功能在哪。需要按业务流重新组织。

## 目标
将当前 9 个顶级分类重构成 **6 个**，每个 ≤ 12 个子项，按业务流组织。

## 新菜单结构

### 1. 🏠 工作台 (rank: 0)
**入口**: `/workspace`（替代当前 `/` 下的分散页面）
| 页面 | 路径 | 角色 | 说明 |
|------|------|------|------|
| 经营看板 | `/dashboard/index` | 全部 | |
| 欢迎页 | `/welcome/index` | 全部 | |
| 消息中心 | `/notifications/index` | 全部 | 从独立顶级菜单移入 |

### 2. 📦 素材中心 (rank: 1)
**入口**: `/material`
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

**内部建议分 Tab**: "素材库"（列表/上传/模板/市场）、"协作"（审核/营销/跨店/共享市场）、"管理"（分类/标签/回收站/版本/收藏/日志）

### 3. 🤖 AI 中心 (rank: 2)
**入口**: `/ai`（新建）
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

### 4. 🎓 培训中心 (rank: 3)
**入口**: `/training`（新建）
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

### 5. 📊 数据中心 (rank: 4)
**入口**: `/reports`（保持）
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

### 6. ⚙️ 系统设置 (rank: 5)
**入口**: `/system`
| 页面 | 路径 | 角色 | 说明 |
|------|------|------|------|
| 用户管理 | `/user-manage/index` | admin/boss/shop_admin | 从独立顶级菜单移入 |
| 角色管理 | `/system/role` | admin | |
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

### 步骤 1：重路由模块文件
1. 修改 `src/router/index.ts` 中的路由分组
2. 将路由从旧的顶级路径移到新的分组下
3. 更新 `meta.title` 和 `meta.icon` 匹配新分类
4. 确保 `meta.rank` 正确排序（工作台:0, 素材中心:1, AI中心:2, 培训中心:3, 数据中心:4, 系统设置:5）

### 步骤 2：更新 layout 菜单生成逻辑
1. 检查 `src/layout/` 中的菜单渲染逻辑
2. 确保新路由分组能正确生成侧边栏菜单
3. 删除 layout 中所有硬编码的 `<el-menu-item>`

### 步骤 3：更新页面内部路由跳转
1. 搜索所有 `$router.push` 和 `<router-link>` 中引用旧路径的地方
2. 如果路径改变（如从 `/system/report-center` 移到 `/reports/report-center`），更新引用
3. 注意：大部分路由 path 不变，只是分组变了，只有少数需要改 path

### 步骤 4：更新权限路由生成
1. 检查 `src/api/routes.ts` 中的角色路由映射
2. 确保新的顶级分组在角色路由中正确配置

### 步骤 5：验证
1. `pnpm build` 必须 0 errors
2. `vue-tsc --noEmit` 必须 0 errors
3. 检查所有角色（admin/boss/employee）的菜单是否正确显示

## 重要约束

1. **不改变路由 path**（除非必要）：大部分页面保持原有 path，只是重新分组到不同的顶级菜单下
2. **不改变权限**：每个页面的 roles 保持不变
3. **不删除任何页面**：只是重新组织
4. **保持 backward compatible**：如果有外部链接引用旧 path，确保 redirect 或保持兼容
5. **菜单 icon 更新**：使用有意义的 icon（见下方 icon 映射）

## Icon 映射

| 顶级菜单 | Icon |
|---------|------|
| 工作台 | `ri/home-fill` |
| 素材中心 | `ri/image-edit-line` |
| AI 中心 | `ri/sparkling-2-line` |
| 培训中心 | `ri/book-read-line` |
| 数据中心 | `ri/bar-chart-grouped-line` |
| 系统设置 | `ri/settings-3-line` |

## 交付要求

1. 列出所有修改的文件
2. `pnpm build` 通过
3. `vue-tsc --noEmit` 通过
4. 如果有页面 path 需要改变（不只是分组变化），列出具体变化
