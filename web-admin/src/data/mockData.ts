/**
 * Mock data for Dashboard and Data Analysis modules
 * Realistic Chinese SaaS business scenarios for AI material management
 */

// ===== Dashboard KPI data =====
export interface KpiCard {
  title: string
  value: number
  unit: string
  trend: number // percentage, positive = up, negative = down
  icon: string
  color: string
  bgColor: string
}

export const dashboardKpis: KpiCard[] = [
  { title: '素材总数', value: 12846, unit: '个', trend: 12.5, icon: 'Folder', color: '#4F6EF7', bgColor: '#EEF0FF' },
  { title: '待审核', value: 38, unit: '条', trend: -8.3, icon: 'Clock', color: '#F59E0B', bgColor: '#FEF3C7' },
  { title: '本月活跃门店', value: 216, unit: '家', trend: 5.2, icon: 'Shop', color: '#10B981', bgColor: '#D1FAE5' },
  { title: 'AI 调用次数', value: 45230, unit: '次', trend: 23.1, icon: 'Cpu', color: '#8B5CF6', bgColor: '#EDE9FE' }
]

// ===== Traffic trend data (30 days) =====
export interface TrendPoint {
  date: string
  pv: number
  uv: number
  aiCalls: number
}

export const trafficTrendData: TrendPoint[] = [
  { date: '05-01', pv: 3200, uv: 1840, aiCalls: 1520 },
  { date: '05-02', pv: 3450, uv: 1920, aiCalls: 1680 },
  { date: '05-03', pv: 2980, uv: 1750, aiCalls: 1340 },
  { date: '05-04', pv: 3100, uv: 1800, aiCalls: 1450 },
  { date: '05-05', pv: 4200, uv: 2350, aiCalls: 2100 },
  { date: '05-06', pv: 4580, uv: 2510, aiCalls: 2350 },
  { date: '05-07', pv: 4320, uv: 2400, aiCalls: 2180 },
  { date: '05-08', pv: 4100, uv: 2280, aiCalls: 2050 },
  { date: '05-09', pv: 3850, uv: 2150, aiCalls: 1900 },
  { date: '05-10', pv: 3600, uv: 2000, aiCalls: 1750 },
  { date: '05-11', pv: 2800, uv: 1600, aiCalls: 1280 },
  { date: '05-12', pv: 2950, uv: 1680, aiCalls: 1350 },
  { date: '05-13', pv: 4050, uv: 2250, aiCalls: 2000 },
  { date: '05-14', pv: 4380, uv: 2420, aiCalls: 2250 },
  { date: '05-15', pv: 4650, uv: 2580, aiCalls: 2400 },
  { date: '05-16', pv: 4500, uv: 2500, aiCalls: 2320 },
  { date: '05-17', pv: 4200, uv: 2350, aiCalls: 2100 },
  { date: '05-18', pv: 3100, uv: 1750, aiCalls: 1450 },
  { date: '05-19', pv: 3250, uv: 1820, aiCalls: 1550 },
  { date: '05-20', pv: 4100, uv: 2280, aiCalls: 2050 },
  { date: '05-21', pv: 4420, uv: 2450, aiCalls: 2280 },
  { date: '05-22', pv: 4780, uv: 2650, aiCalls: 2500 },
  { date: '05-23', pv: 4600, uv: 2550, aiCalls: 2380 },
  { date: '05-24', pv: 4350, uv: 2420, aiCalls: 2200 },
  { date: '05-25', pv: 3200, uv: 1800, aiCalls: 1500 },
  { date: '05-26', pv: 3400, uv: 1900, aiCalls: 1620 },
  { date: '05-27', pv: 4200, uv: 2340, aiCalls: 2100 },
  { date: '05-28', pv: 4560, uv: 2520, aiCalls: 2360 },
  { date: '05-29', pv: 4800, uv: 2680, aiCalls: 2520 },
  { date: '05-30', pv: 5100, uv: 2850, aiCalls: 2700 }
]

// ===== Material distribution (pie chart) =====
export interface MaterialCategory {
  name: string
  value: number
  color: string
}

export const materialDistribution: MaterialCategory[] = [
  { name: '产品海报', value: 3860, color: '#4F6EF7' },
  { name: '朋友圈文案', value: 2740, color: '#8B5CF6' },
  { name: '短视频脚本', value: 2180, color: '#10B981' },
  { name: '活动物料', value: 1850, color: '#F59E0B' },
  { name: '培训资料', value: 1200, color: '#EF4444' },
  { name: '其他', value: 1016, color: '#94A3B8' }
]

// ===== AI module usage =====
export interface ModuleUsage {
  name: string
  calls: number
  percentage: number
  color: string
}

export const aiModuleUsage: ModuleUsage[] = [
  { name: 'AI 文案生成', calls: 15230, percentage: 33.7, color: '#4F6EF7' },
  { name: '拍照识图', calls: 8920, percentage: 19.7, color: '#10B981' },
  { name: '海报生成', calls: 6540, percentage: 14.5, color: '#F59E0B' },
  { name: '批量营销', calls: 4320, percentage: 9.6, color: '#EF4444' },
  { name: '智能审核', calls: 3460, percentage: 7.6, color: '#8B5CF6' },
  { name: 'AI 陪练', calls: 3180, percentage: 7.0, color: '#06B6D4' },
  { name: '知识图谱', calls: 2100, percentage: 4.6, color: '#94A3B8' },
  { name: '合规检测', calls: 1480, percentage: 3.3, color: '#64748B' }
]

// ===== Recent operation logs =====
export interface OperationLog {
  id: number
  avatar: string
  userName: string
  role: string
  action: string
  target: string
  time: string
  timeAgo: string
}

export const recentLogs: OperationLog[] = [
  { id: 1, avatar: '张', userName: '张伟', role: '总部管理员', action: '审核通过', target: '《618大促主视觉海报》', time: '2026-05-30 14:32:00', timeAgo: '3分钟前' },
  { id: 2, avatar: '李', userName: '李娜', role: '北京朝阳店', action: '上传素材', target: '《夏季新品展示图》x3', time: '2026-05-30 14:28:00', timeAgo: '7分钟前' },
  { id: 3, avatar: '王', userName: '王磊', role: '上海浦东店', action: 'AI 生成文案', target: '《端午节促销活动文案》', time: '2026-05-30 14:15:00', timeAgo: '20分钟前' },
  { id: 4, avatar: '赵', userName: '赵敏', role: '深圳南山店', action: '驳回修改', target: '《门店开业宣传海报》', time: '2026-05-30 13:50:00', timeAgo: '45分钟前' },
  { id: 5, avatar: '刘', userName: '刘洋', role: '广州天河店', action: '批量下载', target: '《Q2季度培训资料》x12', time: '2026-05-30 13:30:00', timeAgo: '1小时前' },
  { id: 6, avatar: '陈', userName: '陈静', role: '杭州西湖店', action: 'AI 生成海报', target: '《618预热海报》', time: '2026-05-30 13:10:00', timeAgo: '1小时前' },
  { id: 7, avatar: '杨', userName: '杨帆', role: '成都锦江店', action: '发布至共享市场', target: '《火锅节营销方案》', time: '2026-05-30 12:45:00', timeAgo: '2小时前' },
  { id: 8, avatar: '周', userName: '周婷', role: '武汉江汉店', action: '合规检测', target: '《新品上市朋友圈图文》', time: '2026-05-30 12:20:00', timeAgo: '2小时前' }
]

// ===== Quick action links =====
export interface QuickLink {
  label: string
  path: string
  icon: string
  color: string
  bgColor: string
  description: string
}

export const quickLinks: QuickLink[] = [
  { label: '素材上传', path: '/material/upload', icon: 'UploadFilled', color: '#4F6EF7', bgColor: '#EEF0FF', description: '上传图片/文档' },
  { label: 'AI 文案', path: '/material/ai-copywriting', icon: 'EditPen', color: '#8B5CF6', bgColor: '#EDE9FE', description: '智能生成文案' },
  { label: '海报生成', path: '/material/poster', icon: 'PictureFilled', color: '#10B981', bgColor: '#D1FAE5', description: '一键生成海报' },
  { label: '审核管理', path: '/system/audit-manage', icon: 'Checked', color: '#F59E0B', bgColor: '#FEF3C7', description: '待审核 38 条' },
  { label: '数据分析', path: '/system/data-analysis', icon: 'DataAnalysis', color: '#EF4444', bgColor: '#FEE2E2', description: '查看经营报表' },
  { label: '合规检测', path: '/system/compliance-check', icon: 'CircleCheckFilled', color: '#06B6D4', bgColor: '#CFFAFE', description: 'AI 合规审查' }
]

// ===== Data Analysis - Store dimension data =====
export interface StoreMetrics {
  storeName: string
  city: string
  materialCount: number
  auditPassRate: number
  aiCalls: number
  activeUsers: number
  shareCount: number
  trend: number
}

export const storeMetricsData: StoreMetrics[] = [
  { storeName: '北京朝阳旗舰店', city: '北京', materialCount: 1280, auditPassRate: 97.5, aiCalls: 4520, activeUsers: 28, shareCount: 156, trend: 15.2 },
  { storeName: '上海浦东中心店', city: '上海', materialCount: 1150, auditPassRate: 96.8, aiCalls: 3980, activeUsers: 25, shareCount: 142, trend: 12.8 },
  { storeName: '深圳南山科技店', city: '深圳', materialCount: 980, auditPassRate: 98.2, aiCalls: 3650, activeUsers: 22, shareCount: 128, trend: 8.5 },
  { storeName: '广州天河体育店', city: '广州', materialCount: 890, auditPassRate: 95.6, aiCalls: 3200, activeUsers: 20, shareCount: 115, trend: 6.3 },
  { storeName: '杭州西湖旗舰店', city: '杭州', materialCount: 820, auditPassRate: 97.1, aiCalls: 2980, activeUsers: 18, shareCount: 98, trend: 10.7 },
  { storeName: '成都锦江春熙店', city: '成都', materialCount: 750, auditPassRate: 96.3, aiCalls: 2750, activeUsers: 16, shareCount: 89, trend: -2.1 },
  { storeName: '武汉江汉路直营店', city: '武汉', materialCount: 680, auditPassRate: 94.8, aiCalls: 2480, activeUsers: 15, shareCount: 76, trend: 4.5 },
  { storeName: '南京新街口店', city: '南京', materialCount: 620, auditPassRate: 97.8, aiCalls: 2250, activeUsers: 14, shareCount: 68, trend: 7.8 },
  { storeName: '重庆解放碑店', city: '重庆', materialCount: 580, auditPassRate: 95.2, aiCalls: 2100, activeUsers: 12, shareCount: 62, trend: 3.2 },
  { storeName: '西安钟楼旗舰店', city: '西安', materialCount: 540, auditPassRate: 96.5, aiCalls: 1980, activeUsers: 11, shareCount: 55, trend: 5.6 }
]

// ===== Data Analysis - Core metric comparison =====
export interface MetricComparison {
  metric: string
  current: number
  previous: number
  target: number
  unit: string
  trend: number
  status: 'good' | 'warning' | 'danger'
}

export const metricComparisons: MetricComparison[] = [
  { metric: '日活跃用户数', current: 2846, previous: 2468, target: 3000, unit: '人', trend: 15.3, status: 'good' },
  { metric: '素材审核通过率', current: 96.8, previous: 95.2, target: 98, unit: '%', trend: 1.7, status: 'warning' },
  { metric: 'AI 日均调用量', current: 1520, previous: 1280, target: 1800, unit: '次', trend: 18.8, status: 'good' },
  { metric: '人均素材产出', current: 4.4, previous: 3.8, target: 5.0, unit: '个', trend: 15.8, status: 'good' },
  { metric: '平均会话时长', current: 8.2, previous: 7.5, target: 10, unit: '分钟', trend: 9.3, status: 'warning' },
  { metric: '素材共享率', current: 32.5, previous: 28.3, target: 40, unit: '%', trend: 14.8, status: 'good' },
  { metric: '合规检测覆盖率', current: 88.6, previous: 92.1, target: 95, unit: '%', trend: -3.8, status: 'danger' },
  { metric: '门店活跃率', current: 78.5, previous: 72.3, target: 85, unit: '%', trend: 8.6, status: 'good' },
  { metric: '培训完成率', current: 65.2, previous: 58.7, target: 80, unit: '%', trend: 11.1, status: 'warning' },
  { metric: '素材复用率', current: 42.8, previous: 38.5, target: 50, unit: '%', trend: 11.2, status: 'good' }
]

// ===== Data Analysis - Time series for charts =====
export interface TimeSeriesData {
  date: string
  activeUsers: number
  materialCreated: number
  aiCalls: number
  auditCompleted: number
  shares: number
}

export const timeSeriesData: TimeSeriesData[] = [
  { date: '05-01', activeUsers: 1840, materialCreated: 320, aiCalls: 1520, auditCompleted: 145, shares: 86 },
  { date: '05-05', activeUsers: 2350, materialCreated: 480, aiCalls: 2100, auditCompleted: 210, shares: 125 },
  { date: '05-10', activeUsers: 2000, materialCreated: 380, aiCalls: 1750, auditCompleted: 178, shares: 98 },
  { date: '05-15', activeUsers: 2580, materialCreated: 520, aiCalls: 2400, auditCompleted: 235, shares: 142 },
  { date: '05-20', activeUsers: 2280, materialCreated: 420, aiCalls: 2050, auditCompleted: 198, shares: 118 },
  { date: '05-25', activeUsers: 1800, materialCreated: 310, aiCalls: 1500, auditCompleted: 142, shares: 82 },
  { date: '05-30', activeUsers: 2850, materialCreated: 580, aiCalls: 2700, auditCompleted: 258, shares: 165 }
]

// ===== Data Analysis - Weekly comparison =====
export interface WeeklyComparison {
  week: string
  startDate: string
  endDate: string
  activeUsers: number
  materialCreated: number
  aiCalls: number
  auditPassRate: number
}

export const weeklyComparisons: WeeklyComparison[] = [
  { week: '第22周', startDate: '05-25', endDate: '05-31', activeUsers: 2680, materialCreated: 520, aiCalls: 2450, auditPassRate: 97.2 },
  { week: '第21周', startDate: '05-18', endDate: '05-24', activeUsers: 2420, materialCreated: 460, aiCalls: 2180, auditPassRate: 96.5 },
  { week: '第20周', startDate: '05-11', endDate: '05-17', activeUsers: 2250, materialCreated: 420, aiCalls: 2000, auditPassRate: 95.8 },
  { week: '第19周', startDate: '05-04', endDate: '05-10', activeUsers: 2180, materialCreated: 380, aiCalls: 1850, auditPassRate: 96.1 },
  { week: '第18周', startDate: '04-27', endDate: '05-03', activeUsers: 1980, materialCreated: 340, aiCalls: 1620, auditPassRate: 94.8 },
  { week: '第17周', startDate: '04-20', endDate: '04-26', activeUsers: 2050, materialCreated: 360, aiCalls: 1720, auditPassRate: 95.2 }
]

// ===== AI call hourly distribution =====
export interface HourlyCall {
  hour: string
  calls: number
}

export const hourlyCalls: HourlyCall[] = [
  { hour: '06:00', calls: 120 },
  { hour: '07:00', calls: 280 },
  { hour: '08:00', calls: 580 },
  { hour: '09:00', calls: 920 },
  { hour: '10:00', calls: 1250 },
  { hour: '11:00', calls: 1180 },
  { hour: '12:00', calls: 860 },
  { hour: '13:00', calls: 1050 },
  { hour: '14:00', calls: 1320 },
  { hour: '15:00', calls: 1450 },
  { hour: '16:00', calls: 1280 },
  { hour: '17:00', calls: 980 },
  { hour: '18:00', calls: 680 },
  { hour: '19:00', calls: 420 },
  { hour: '20:00', calls: 350 },
  { hour: '21:00', calls: 280 },
  { hour: '22:00', calls: 180 },
  { hour: '23:00', calls: 95 }
]

// ===== Store performance ranking =====
export interface StoreRanking {
  rank: number
  storeName: string
  city: string
  score: number
  materialCount: number
  aiUsage: number
  trend: number
}

export const storeRankings: StoreRanking[] = [
  { rank: 1, storeName: '北京朝阳旗舰店', city: '北京', score: 96.8, materialCount: 1280, aiUsage: 4520, trend: 15.2 },
  { rank: 2, storeName: '上海浦东中心店', city: '上海', score: 94.5, materialCount: 1150, aiUsage: 3980, trend: 12.8 },
  { rank: 3, storeName: '深圳南山科技店', city: '深圳', score: 93.2, materialCount: 980, aiUsage: 3650, trend: 8.5 },
  { rank: 4, storeName: '杭州西湖旗舰店', city: '杭州', score: 91.8, materialCount: 820, aiUsage: 2980, trend: 10.7 },
  { rank: 5, storeName: '广州天河体育店', city: '广州', score: 90.5, materialCount: 890, aiUsage: 3200, trend: 6.3 },
  { rank: 6, storeName: '南京新街口店', city: '南京', score: 89.2, materialCount: 620, aiUsage: 2250, trend: 7.8 },
  { rank: 7, storeName: '西安钟楼旗舰店', city: '西安', score: 87.6, materialCount: 540, aiUsage: 1980, trend: 5.6 },
  { rank: 8, storeName: '武汉江汉路直营店', city: '武汉', score: 86.3, materialCount: 680, aiUsage: 2480, trend: 4.5 },
  { rank: 9, storeName: '成都锦江春熙店', city: '成都', score: 84.1, materialCount: 750, aiUsage: 2750, trend: -2.1 },
  { rank: 10, storeName: '重庆解放碑店', city: '重庆', score: 82.8, materialCount: 580, aiUsage: 2100, trend: 3.2 }
]
