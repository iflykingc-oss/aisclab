# AI 陪练 + 课程体系深度优化

## 任务目标
参考行业竞品（Second Nature、Allego、Brainshik 等）的最佳实践，深化**课程设计**和**AI 陪练**两大核心功能，打造体系化的培训体验。

## 竞品核心做法参考

### 课程设计深化（对标 Brainshik / Allego）
- **微课程设计**: 5-10 分钟短课程，聚焦单一知识点
- **情景化学习**: 真实业务场景模拟，非纯理论
- **游戏化机制**: 积分、徽章、排行榜、连续学习奖励
- **混合学习**: 视频 + 文本 + 互动练习 + 实战模拟
- **自适应路径**: 根据能力水平自动调整课程难度和顺序

### AI 陪练深化（对标 Second Nature / RolePlay AI）
- **AI 角色扮演**: AI 扮演真实客户/同事/上司
- **多轮情景**: 5-10 轮复杂对话，分支剧情
- **实时反馈**: 对话中实时提示和改进建议
- **能力模型**: 多维度评估（沟通/专业/应变/情绪）
- **成长追踪**: 能力成长曲线、认证体系

## 具体实施任务

### 1. 课程体系深化
**文件**: 新建/更新 `src/views/system/course-design.vue`

**功能要求**:
- **微课程设计器**: 创建 5-10 分钟短课程
  - 课程目标（1 句话描述）
  - 知识点（3-5 个核心点）
  - 互动练习（2-3 个）
  - 实战模拟（1 个）
- **课程模板库**: 预置常用课程模板
  - 产品知识类
  - 销售技巧类
  - 客户服务类
  - 合规培训类
- **难度分级**: 初级/中级/高级/专家
- **学习路径**: 课程组合成学习路径，考虑前置依赖

**课程结构**:
```typescript
interface MicroCourse {
  id: string;
  title: string;
  category: 'product' | 'sales' | 'service' | 'compliance' | 'custom';
  difficulty: 1 | 2 | 3 | 4;
  estimatedMinutes: number;  // 5-10 分钟
  objectives: string[];
  modules: Array<{
    type: 'video' | 'text' | 'quiz' | 'practice' | 'simulation';
    title: string;
    content: string;
    duration?: number;  // 分钟
    quiz?: QuizQuestion[];
  }>;
  prerequisites: string[];  // 前置课程 ID
  tags: string[];
  rating: number;  // 用户评分
  completionRate: number;  // 完成率
}
```

### 2. 游戏化学习机制
**文件**: 新建 `src/utils/gamification.ts`

**功能要求**:
- **积分系统**: 
  - 完成课程：+10 分
  - 通过考核：+20 分
  - 满分通过：+50 分
  - 连续学习：额外奖励
- **徽章体系**:
  - 🎯 学习达人：完成 10 门课程
  - 🏆 满分王者：5 次满分通过考核
  - 🔥 连续学习：连续 7 天学习
  - 💡 实践专家：通过所有实战模拟
  - 📚 知识渊博：掌握 50+ 知识点
- **排行榜**: 
  - 周榜/月榜/总榜
  - 同岗位对比
  - 匿名显示（保护隐私）
- **成就解锁**: 达到条件自动解锁

### 3. AI 陪练深化
**文件**: 更新 `src/views/system/ai-practice.vue`

**功能要求**:
- **情景库扩展**: 预置 20+ 真实业务场景
  - 客户投诉处理（5 个场景）
  - 价格谈判（5 个场景）
  - 产品介绍（5 个场景）
  - 危机处理（5 个场景）
- **AI 角色设定**: 
  - 性格类型：理性型/情绪型/犹豫型/果断型
  - 难度级别：新手/进阶/专家
  - 行业背景：零售/金融/教育/医疗
- **实时提示系统**:
  - 话术建议（点击显示推荐回复）
  - 情绪提醒（客户情绪变化时提示）
  - 关键点标记（重要信息高亮）
- **多模式练习**:
  - 自由模式：无时间限制，随时提示
  - 考试模式：限时，无提示，记录成绩
  - 挑战模式：AI 逐渐提高难度

**情景结构**:
```typescript
interface PracticeScenario {
  id: string;
  title: string;
  category: 'complaint' | 'negotiation' | 'presentation' | 'crisis';
  difficulty: 1 | 2 | 3 | 4 | 5;
  aiRole: {
    persona: string;  // 角色描述
    personality: 'rational' | 'emotional' | 'hesitant' | 'decisive';
    background: string;  // 行业背景
    goals: string[];  // AI 目标
    objections: string[];  // 预设异议
  };
  phases: Array<{
    name: string;
    aiOpening: string;
    expectedResponses: string[];
    scoringWeights: Record<string, number>;
  }>;
  evaluationCriteria: Record<string, number>;  // 评分维度权重
}
```

### 4. 能力认证体系
**文件**: 新建 `src/views/system/certification.vue`

**功能要求**:
- **认证等级**: 初级/中级/高级/专家
- **认证条件**:
  - 完成指定课程
  - 通过考核（分数 >= 阈值）
  - 完成实战模拟
  - 累计学习时长
- **证书生成**: 自动生成电子证书（可分享）
- **有效期**: 认证有效期（如 1 年），到期需重新认证
- **企业认证**: 管理员可自定义认证标准

**认证结构**:
```typescript
interface Certification {
  id: string;
  name: string;
  level: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  category: string;
  requirements: {
    courses: string[];  // 必须完成的课程
    minScore: number;   // 最低考核分数
    simulations: string[];  // 必须通过的模拟
    minHours: number;   // 最低学习时长
  };
  validityMonths: number;  // 有效期（月）
  template: string;  // 证书模板
}
```

### 5. 云函数更新
**文件**: 更新 `cloudfunctions/kb-service/index.js`

**新增 actions**:
- `createMicroCourse` - 创建微课程
- `getCourseTemplates` - 获取课程模板
- `updateGamification` - 更新积分/徽章
- `getLeaderboard` - 获取排行榜
- `getCertifications` - 获取认证列表
- `awardCertification` - 颁发认证

## 数据库 Schema 更新

### kb_courses 扩展
```json
{
  "_id": "course_001",
  "type": "micro",  // 新增类型
  "category": "sales",
  "difficulty": 2,
  "estimatedMinutes": 8,
  "modules": [...],
  "prerequisites": [],
  "rating": 4.5,
  "completionRate": 0.82
}
```

### kb_gamification 集合
```json
{
  "_id": "g_001",
  "userId": "user_789",
  "shopId": "shop_456",
  "points": 350,
  "badges": ["learner_10", "perfect_5", "streak_7"],
  "streak": 7,
  "lastActive": "2026-05-04T10:00:00Z"
}
```

### kb_certifications 集合
```json
{
  "_id": "cert_001",
  "userId": "user_789",
  "shopId": "shop_456",
  "certificationId": "sales_intermediate",
  "awardedAt": "2026-05-04T10:00:00Z",
  "expiresAt": "2027-05-04T10:00:00Z",
  "status": "active"
}
```

## UI/UX 设计

### 课程中心页
- 顶部：搜索 + 分类筛选 + 难度筛选
- 左侧：课程分类树
- 中间：课程卡片网格（封面 + 标题 + 难度 + 评分 + 进度）
- 右侧：学习统计 + 徽章展示

### AI 陪练页（重构）
- 顶部：情景选择器（分类 + 难度）
- 左侧：对话界面（支持实时提示）
- 右侧：能力雷达图（实时更新）
- 底部：模式切换（自由/考试/挑战）

### 排行榜页
- 顶部：时间筛选（周/月/总）
- 中间：排行榜列表（排名 + 用户 + 积分 + 徽章数）
- 右侧：我的排名 + 成就

### 认证中心页
- 顶部：我的认证概览
- 中间：可申请的认证列表
- 底部：认证历史记录

## 验收标准
1. 微课程创建和展示正常
2. 游戏化机制（积分/徽章/排行榜）生效
3. AI 陪练支持多情景、多模式、实时提示
4. 认证体系完整，可颁发和查看证书
5. 所有新功能 `pnpm build` 0 errors
6. 云函数部署成功

## 执行顺序
1. 更新课程相关类型和 API
2. 创建微课程组件
3. 实现游戏化逻辑
4. 重构 AI 陪练页
5. 创建认证中心页
6. 更新云函数
7. 更新路由配置
8. 全量构建验证
