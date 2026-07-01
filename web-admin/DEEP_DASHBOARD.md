# 数据大屏深度优化 - 预测分析 + 异常检测 + 决策建议

## 任务目标
将数据大屏从"基础图表展示"升级为**商业智能决策中心**，提供预测分析、异常检测和 AI 决策建议。

## 核心功能深化

### 1. 预测分析引擎
**文件**: 新建 `src/utils/predictiveAnalytics.ts` + 更新云函数

**功能要求**:
- **业务趋势预测**: 基于历史数据预测未来 30 天关键指标
  - 素材使用量趋势
  - 员工培训完成率
  - AI 陪练参与度
  - 转化率/满意度
- **预测算法**: 使用时间序列分析（移动平均 + 指数平滑）
- **置信区间**: 显示预测的上下限，评估预测可靠性
- **多场景模拟**: 支持乐观/中性/悲观三种预测场景

**技术实现**:
```typescript
interface PredictionResult {
  metric: string;
  historical: Array<{ date: string; value: number }>;
  predicted: Array<{ date: string; value: number; lower: number; upper: number }>;
  trend: 'up' | 'down' | 'stable';
  confidence: number;  // 0-1 置信度
  scenario: 'optimistic' | 'neutral' | 'pessimistic';
}
```

**云函数**: `predictMetrics`
- 输入：shopId, metrics[], daysAhead
- 处理：
  1. 获取历史数据（过去 90 天）
  2. 清洗异常值
  3. 应用时间序列算法
  4. 生成多场景预测
  5. 计算置信区间
- 输出：预测结果 + 趋势分析

### 2. 异常检测系统
**文件**: 新建 `src/utils/anomalyDetection.ts`

**功能要求**:
- **实时异常检测**: 监控关键指标，识别异常波动
  - 转化率骤降 (>20%)
  - 培训参与度下降 (>30%)
  - AI 使用量异常波动
  - 用户流失率上升
- **根因分析**: AI 分析异常可能的原因
- **预警通知**: 异常时推送通知给管理员
- **历史异常库**: 记录历史异常事件和处理结果

**检测算法**:
- 统计方法：3-sigma 原则、IQR 异常检测
- 时间序列：季节性分解 + 残差分析
- 规则引擎：业务规则阈值（如：连续 3 天下降）

**异常输出**:
```typescript
interface AnomalyAlert {
  id: string;
  shopId: string;
  metric: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  detectedAt: Date;
  currentValue: number;
  expectedValue: number;
  deviation: number;  // 偏差百分比
  possibleCauses: string[];
  suggestedActions: string[];
  status: 'new' | 'investigating' | 'resolved' | 'ignored';
}
```

### 3. AI 决策建议
**文件**: 新建 `src/utils/decisionAdvisor.ts` + 更新云函数

**功能要求**:
- **数据洞察**: 自动识别数据中的关键发现
  - "本周素材使用量提升 25%，主要由 XX 类型驱动"
  - "员工培训完成率低于行业平均 15%"
  - "AI 陪练参与度与转化率呈正相关 (r=0.78)"
- **行动建议**: 基于洞察生成具体可操作的优化建议
  - "建议增加 XX 类型素材投放，预计提升转化率 10-15%"
  - "针对未完成培训的员工，推送提醒 + 简化课程"
  - "在销售高峰期前安排集中培训，提升实战能力"
- **ROI 预估**: 评估建议实施的预期回报
- **优先级排序**: 按影响力和实施难度排序建议

**建议输出**:
```typescript
interface DecisionRecommendation {
  id: string;
  shopId: string;
  category: 'material' | 'training' | 'ai_coach' | 'resource_allocation';
  insight: string;
  action: string;
  expectedImpact: {
    metric: string;
    improvement: number;  // 预期提升百分比
    confidence: number;
  };
  effort: 'low' | 'medium' | 'high';
  priority: number;  // 1-10
  deadline?: Date;
  status: 'pending' | 'adopted' | 'rejected' | 'completed';
}
```

### 4. 行业对标分析
**文件**: 新建 `src/utils/industryBenchmark.ts`

**功能要求**:
- **行业基准数据**: 内置各行业标准基准（匿名聚合数据）
- **对标分析**: 对比店铺表现与行业平均/Top 25%/Top 10%
- **差距识别**: 明确优势项和落后项
- **追赶路径**: 提供达到行业优秀的具体路径

**对标维度**:
- 素材使用效率（素材数 / 员工数）
- 培训完成率
- AI 工具采纳率
- 员工能力增长率
- 客户满意度

### 5. 智能报表生成
**文件**: 更新 `src/views/dashboard/data-screen.vue`

**功能要求**:
- **一键生成报告**: 自动生成周报/月报 PDF
- **自定义指标**: 用户可选择关注的核心指标
- **可视化优化**: 
  - 趋势图 + 预测线
  - 异常标记点
  - 行业基准线
  - 关键发现高亮
- **故事化呈现**: 用自然语言解读数据变化

**报表结构**:
```
📊 AI 素材管家 - 本周数据报告 (2026-05-04 ~ 2026-05-10)

📈 核心指标概览
• 素材使用量：1,245 (↑ 18% vs 上周)
• 培训完成率：82% (↑ 5% vs 上周)
• AI 陪练参与度：67% (↓ 3% vs 上周) ⚠️

🔍 关键发现
1. XX 类型素材使用量激增，建议加大投放
2. 客服团队培训完成率低于销售团队 20%
3. AI 陪练参与度下降，可能与工作高峰期重叠

💡 优化建议
1. 增加 XX 类型素材库存（预计提升转化率 12%）
2. 为客服团队安排专项培训（预计提升完成率 15%）
3. 调整 AI 陪练推送时间至工作低峰期

📅 下周预测
• 素材使用量：1,400-1,500（乐观场景）
• 培训完成率：85-88%
• AI 陪练参与度：70-75%（调整后）
```

## UI/UX 深化

### 智能决策大屏
- **顶部**: 核心 KPI 卡片（实际值 vs 目标值 vs 预测值）
- **左侧**: 趋势图 + 预测区间（支持多指标切换）
- **中间**: 异常检测面板（实时告警列表）
- **右侧**: AI 决策建议（按优先级排序）
- **底部**: 行业对标雷达图 + 关键发现时间轴

### 预测分析页
- 历史数据曲线 + 预测曲线（带置信区间）
- 多场景对比（乐观/中性/悲观）
- 关键影响因素分析（特征重要性）
- 预测准确度追踪（历史预测 vs 实际）

### 异常监控页
- 实时异常列表（按严重程度排序）
- 异常趋势图（近 7 天异常数量）
- 根因分析详情
- 处理记录和效果追踪

### 行业对标页
- 雷达图对比（店铺 vs 行业平均 vs Top 10%）
- 差距分析卡片
- 追赶路径时间轴
- 同行最佳实践分享

## 数据库 Schema 更新

### kb_predictions 集合
```json
{
  "_id": "pred_001",
  "shopId": "shop_456",
  "metric": "material_usage",
  "predictedAt": "2026-05-04T10:00:00Z",
  "forecastDays": 30,
  "predictions": [...],
  "scenario": "neutral",
  "accuracy": 0.85
}
```

### kb_anomalies 集合
```json
{
  "_id": "anom_001",
  "shopId": "shop_456",
  "metric": "training_completion",
  "detectedAt": "2026-05-04T10:00:00Z",
  "severity": "high",
  "currentValue": 65,
  "expectedValue": 85,
  "deviation": -23.5,
  "possibleCauses": ["工作高峰期", "课程内容难度"],
  "suggestedActions": ["调整培训时间", "简化课程"],
  "status": "new"
}
```

### kb_recommendations 集合
```json
{
  "_id": "rec_001",
  "shopId": "shop_456",
  "category": "training",
  "insight": "客服团队培训完成率低于销售团队 20%",
  "action": "为客服团队安排专项培训，调整课程难度",
  "expectedImpact": {
    "metric": "training_completion",
    "improvement": 15,
    "confidence": 0.78
  },
  "effort": "medium",
  "priority": 8,
  "status": "pending"
}
```

## 验收标准
1. 预测分析显示合理趋势，置信区间准确
2. 异常检测及时识别数据异常，误报率低
3. AI 决策建议具体可操作，有预期 ROI
4. 行业对标数据合理，差距分析清晰
5. 智能报表生成正常，支持 PDF 导出
6. 所有新功能 `pnpm build` 0 errors
7. 云函数部署成功

## 执行顺序
1. 创建预测分析云函数
2. 实现异常检测引擎
3. 开发决策建议系统
4. 创建行业对标模块
5. 更新数据大屏页面
6. 添加智能报表生成
7. 更新路由配置
8. 全量构建验证
