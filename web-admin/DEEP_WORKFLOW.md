# 智能工作流引擎 - 自动化审批 + 智能分发 + 触发器

## 任务目标
构建**智能工作流引擎**，实现业务流程自动化，减少人工操作，提升运营效率。

## 核心功能

### 1. 自动化审批流
**文件**: 新建 `src/views/system/workflow-engine.vue` + 云函数

**功能要求**:
- **审批规则配置**: 可视化配置审批规则
  - 素材发布审批：AI 合规检测通过 → 自动发布 / 未通过 → 人工审核
  - 活动上线审批：预算 < 阈值 → 自动通过 / >= 阈值 → 主管审批
  - 培训计划审批：参与人数 < 阈值 → 自动通过 / 涉及外部讲师 → 人工审核
- **条件分支**: 支持复杂条件组合（AND/OR/NOT）
- **审批链**: 支持多级审批（初审 → 复审 → 终审）
- **超时自动处理**: 审批超时自动升级或默认通过

**工作流定义**:
```typescript
interface WorkflowDefinition {
  id: string;
  name: string;
  triggerType: 'material_publish' | 'campaign_launch' | 'training_plan' | 'custom';
  conditions: Array<{
    field: string;
    operator: 'eq' | 'gt' | 'lt' | 'contains' | 'matches';
    value: any;
  }>;
  logic: 'AND' | 'OR';
  actions: Array<{
    type: 'auto_approve' | 'manual_review' | 'escalate' | 'notify';
    assignee?: string;  // 审批人角色/用户
    timeout?: number;   // 超时时间（分钟）
    onTimeout?: 'approve' | 'reject' | 'escalate';
  }>;
  enabled: boolean;
}
```

### 2. 智能分发系统
**文件**: 新建 `src/utils/smartDistribution.ts`

**功能要求**:
- **基于角色的分发**: 根据员工角色自动推送相关内容
  - 销售岗 → 产品知识/销售话术/客户案例
  - 客服岗 → 服务规范/常见问题/情绪管理
  - 管理岗 → 团队管理/数据分析/决策案例
- **基于能力的分发**: 根据能力薄弱点推送针对性内容
  - 沟通技巧薄弱 → 推送沟通类课程和练习
  - 产品知识不足 → 推送产品培训资料
- **基于行为的分发**: 根据学习行为调整推送策略
  - 高参与度 → 推送进阶内容
  - 低参与度 → 推送简短/互动性强的内容
  - 连续未完成 → 推送提醒 + 简化版本
- **时间优化**: 在员工活跃时段推送，提升打开率

**分发策略**:
```typescript
interface DistributionStrategy {
  id: string;
  shopId: string;
  name: string;
  targetAudience: {
    roles?: string[];
    competencyRange?: { min: number; max: number };
    engagementLevel?: 'high' | 'medium' | 'low';
    customCondition?: string;
  };
  contentFilters: {
    types?: string[];
    difficulty?: number;
    tags?: string[];
    excludeLearned?: boolean;
  };
  schedule: {
    frequency: 'daily' | 'weekly' | 'monthly' | 'on_demand';
    timeSlot?: { start: string; end: string };  // 推送时段
    maxItems: number;
  };
  enabled: boolean;
}
```

### 3. 触发器机制
**文件**: 新建 `src/utils/triggerEngine.ts` + 云函数

**功能要求**:
- **事件驱动**: 基于特定事件自动执行动作
  - 事件：员工连续 3 次未通过考核
  - 动作：自动安排辅导 + 通知主管 + 推送补充资料
  - 事件：素材使用量达到阈值
  - 动作：自动扩容 + 通知管理员
  - 事件：客户满意度低于阈值
  - 动作：自动触发服务改进培训
- **定时触发**: 支持 Cron 表达式定时执行
  - 每周一 9:00 → 生成本周学习计划
  - 每月 1 日 → 生成上月培训报告
  - 每天 18:00 → 发送未完成提醒
- **条件触发**: 满足条件时自动执行
  - 如果培训完成率 < 70% → 自动发送提醒
  - 如果 AI 陪练参与度 > 80% → 自动解锁进阶内容

**触发器定义**:
```typescript
interface TriggerDefinition {
  id: string;
  shopId: string;
  name: string;
  eventType: 'user_action' | 'system_metric' | 'time_based' | 'custom';
  condition: {
    metric?: string;
    operator: string;
    threshold: number;
    window?: string;  // 时间窗口（如 "24h", "7d"）
  } | {
    cronExpression?: string;
  } | {
    eventName?: string;
  };
  actions: Array<{
    type: 'send_notification' | 'assign_task' | 'update_status' | 'run_workflow' | 'call_api';
    params: Record<string, any>;
  }>;
  enabled: boolean;
  executionCount: number;
  lastExecuted?: Date;
}
```

### 4. 工作流监控面板
**文件**: 新建 `src/views/system/workflow-monitor.vue`

**功能要求**:
- **工作流执行日志**: 记录每次触发和执行结果
- **成功率统计**: 工作流执行成功率、平均耗时
- **异常处理**: 失败工作流自动重试 + 人工干预入口
- **性能监控**: 工作流执行耗时分布、资源占用
- **可视化编排**: 拖拽式工作流设计器（简化版）

## 数据库 Schema 更新

### kb_workflows 集合
```json
{
  "_id": "wf_001",
  "shopId": "shop_456",
  "name": "素材发布自动审批",
  "triggerType": "material_publish",
  "conditions": [{"field": "compliance_score", "operator": "gt", "value": 85}],
  "logic": "AND",
  "actions": [{"type": "auto_approve"}],
  "enabled": true,
  "createdAt": "2026-05-04T10:00:00Z"
}
```

### kb_distributions 集合
```json
{
  "_id": "dist_001",
  "shopId": "shop_456",
  "name": "销售岗每周学习计划",
  "targetAudience": {"roles": ["sales"], "engagementLevel": "medium"},
  "contentFilters": {"types": ["course", "practice"], "difficulty": 2},
  "schedule": {"frequency": "weekly", "timeSlot": {"start": "09:00", "end": "10:00"}, "maxItems": 3},
  "enabled": true
}
```

### kb_triggers 集合
```json
{
  "_id": "trigger_001",
  "shopId": "shop_456",
  "name": "连续未通过自动辅导",
  "eventType": "user_action",
  "condition": {"metric": "consecutive_failures", "operator": "gte", "threshold": 3},
  "actions": [
    {"type": "assign_task", "params": {"taskType": "remedial_training"}},
    {"type": "send_notification", "params": {"recipient": "manager", "template": "remedial_alert"}}
  ],
  "enabled": true
}
```

### kb_workflow_logs 集合
```json
{
  "_id": "log_001",
  "workflowId": "wf_001",
  "shopId": "shop_456",
  "triggeredAt": "2026-05-04T10:00:00Z",
  "status": "success" | "failed" | "pending",
  "executionTime": 1200,  // 毫秒
  "result": {...},
  "error?: string
}
```

## UI/UX 设计

### 工作流配置页
- 左侧：工作流列表（启用/禁用状态）
- 中间：可视化配置面板（条件构建器 + 动作配置）
- 右侧：执行预览和测试按钮

### 智能分发配置页
- 目标受众选择器（角色/能力/行为标签）
- 内容过滤器（类型/难度/标签）
- 调度设置（频率/时段/数量限制）
- 预览推送效果

### 触发器管理页
- 触发器列表（按类型分组）
- 条件配置器（指标/阈值/时间窗口）
- 动作链编辑器
- 执行历史和成功率

### 监控面板
- 实时执行状态看板
- 成功率趋势图
- 异常工作流列表（可重试/编辑）
- 性能指标（平均耗时、P95、P99）

## 验收标准
1. 工作流规则配置直观，支持复杂条件
2. 智能分发准确匹配目标受众和内容
3. 触发器及时响应事件，执行准确
4. 监控面板实时显示执行状态和性能
5. 所有新功能 `pnpm build` 0 errors
6. 云函数部署成功

## 执行顺序
1. 创建工作流引擎云函数
2. 实现智能分发逻辑
3. 开发触发器系统
4. 创建工作流配置 UI
5. 开发监控面板
6. 更新路由配置
7. 全量构建验证
