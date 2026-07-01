# 数据驱动优化 - A/B 测试 + 行为分析 + 效果归因

## 任务目标
构建数据驱动的优化闭环，通过实验验证和内容分析，持续提升培训效果和素材质量。

## 核心功能

### 1. A/B 测试框架
**文件**: 新建 `src/views/system/ab-testing.vue` + 云函数

**功能要求**:
- **实验创建**: 
  - 实验名称、目标指标（转化率/完成率/满意度）
  - 变体 A（对照组）和变体 B（实验组）
  - 流量分配（50/50, 70/30, 80/20）
  - 实验时长和样本量计算
- **实时追踪**: 实验进行中时实时显示各变体表现
- **统计显著性**: 自动计算 p-value，判断结果是否可靠
- **自动决策**: 达到显著性后自动推荐最佳变体
- **实验模板**: 预置常用实验模板
  - 素材标题 A/B 测试
  - 课程时长 A/B 测试（5min vs 10min）
  - 陪练话术 A/B 测试
  - 推送时间 A/B 测试

**实验结构**:
```typescript
interface ABExperiment {
  id: string;
  name: string;
  metric: string;  // 目标指标
  variants: Array<{
    id: 'A' | 'B';
    name: string;
    trafficPercent: number;
    content: any;  // 变体内容
  }>;
  startDate: Date;
  endDate?: Date;
  sampleSize: number;
  currentResults: {
    A: { participants: number; conversions: number; rate: number };
    B: { participants: number; conversions: number; rate: number };
  };
  pValue?: number;
  significant: boolean;
  status: 'draft' | 'running' | 'completed' | 'stopped';
  winner?: 'A' | 'B' | 'none';
}
```

### 2. 用户行为分析
**文件**: 新建 `src/views/system/behavior-analytics.vue` + 云函数

**功能要求**:
- **学习路径追踪**: 记录用户在知识图谱中的导航路径
- **停留时间分析**: 各模块停留时间分布
- **互动模式**: 点击/滑动/暂停/回放等行为模式
- **流失分析**: 识别用户在哪个环节流失
- **热力图**: 页面元素点击热力图（简化版）
- **分群分析**: 按角色/能力/活跃度分群对比

**分析指标**:
```typescript
interface BehaviorMetrics {
  userId: string;
  session: {
    id: string;
    startTime: Date;
    endTime: Date;
    duration: number;  // 秒
    pages: Array<{
      path: string;
      enteredAt: Date;
      exitedAt: Date;
      interactions: number;
    }>;
  };
  patterns: {
    avgTimePerModule: number;
    completionRate: number;
    dropoffPoint?: string;  // 流失节点
    interactionFrequency: number;
    deviceType: string;
    timeOfDay: string;  // 学习时段偏好
  };
}
```

### 3. 效果归因分析
**文件**: 新建 `src/views/system/attribution-analysis.vue` + 云函数

**功能要求**:
- **培训效果归因**: 分析培训对业务指标的影响
  - 培训后 vs 培训前对比
  - 控制组（未培训）vs 实验组（已培训）
  - ROI 计算：(培训后收益 - 培训成本) / 培训成本
- **素材效果归因**: 分析各素材类型对目标达成的贡献
  - 首次触点归因
  - 末次触点归因
  - 线性归因（平均分配）
  - 时间衰减归因（近期触点权重更高）
- **渠道效果对比**: 不同培训渠道的效果对比
  - 线上课程 vs 线下培训 vs AI 陪练
  - 成本效益分析

**归因模型**:
```typescript
interface AttributionModel {
  id: string;
  name: string;
  type: 'first_touch' | 'last_touch' | 'linear' | 'time_decay' | 'position_based';
  touches: Array<{
    channel: string;
    timestamp: Date;
    contentId: string;
    weight: number;  // 归因权重
  }>;
  outcome: {
    metric: string;
    value: number;
    improvement: number;  // 提升百分比
  };
  roi: number;
}
```

### 4. 智能优化建议
**文件**: 更新决策建议系统

**功能要求**:
- **基于实验结果**: 自动推荐采用最佳变体
- **基于行为分析**: 识别优化点（流失节点、低效模块）
- **基于归因分析**: 推荐高 ROI 的内容和渠道
- **自动优化**: 对于明确的优化点，可一键应用

## UI/UX 设计

### A/B 测试页
- 顶部：实验列表（运行中/已完成/草稿）
- 中间：创建实验表单（变体配置 + 流量分配）
- 底部：运行中实验的实时结果对比图

### 行为分析页
- 左侧：用户分群选择器
- 中间：行为指标卡片（停留时间/完成率/流失点）
- 右侧：学习路径桑基图

### 效果归因页
- 顶部：归因模型选择器
- 中间：归因结果对比图（不同模型对比）
- 底部：ROI 分析和优化建议

## 验收标准
1. A/B 测试可创建、运行、查看结果，统计显著性计算正确
2. 行为分析展示用户学习路径和流失分析
3. 效果归因支持多种模型，ROI 计算准确
4. 所有新功能 `pnpm build` 0 errors
5. 云函数部署成功

## 执行顺序
1. 创建 A/B 测试组件和云函数
2. 实现行为分析模块
3. 创建效果归因分析页
4. 更新智能优化建议
5. 更新路由配置
6. 全量构建验证
