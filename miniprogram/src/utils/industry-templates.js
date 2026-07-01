/**
 * industry-templates.js — 行业模板库
 * 3 个行业模板：烘焙 / 食材 / 五金
 * 每个模板包含 10+ 预设商品
 *
 * Usage:
 *   import { INDUSTRY_TEMPLATES, importTemplate } from '@/utils/industry-templates.js'
 *   await importTemplate('bakery', onProgress)
 */

import { addMaterialBatch } from '@/utils/cloud.js'

// ─── 模板定义 ────────────────────────────────────────────────────────────────

export const INDUSTRY_TEMPLATES = {
  bakery: {
    id: 'bakery',
    name: '烘焙行业',
    icon: '🍞',
    description: '面包、蛋糕、饼干等烘焙食品',
    color: '#ffa940',
    items: [
      { name: '奶油蛋糕（6寸）', price: 88, tags: ['蛋糕', '烘焙', '甜品'], custom_fields: [{ key: '规格', value: '6寸' }, { key: '保质期', value: '2天' }] },
      { name: '奶油蛋糕（8寸）', price: 128, tags: ['蛋糕', '烘焙', '甜品'], custom_fields: [{ key: '规格', value: '8寸' }, { key: '保质期', value: '2天' }] },
      { name: '草莓慕斯蛋糕', price: 108, tags: ['蛋糕', '慕斯', '甜品'], custom_fields: [{ key: '规格', value: '6寸' }] },
      { name: '原味吐司', price: 18, tags: ['面包', '吐司', '早餐'], custom_fields: [{ key: '重量', value: '450g' }, { key: '保质期', value: '3天' }] },
      { name: '全麦吐司', price: 22, tags: ['面包', '全麦', '健康'], custom_fields: [{ key: '重量', value: '400g' }] },
      { name: '红豆麻薯', price: 8, tags: ['面包', '日式', '麻薯'], custom_fields: [{ key: '单价', value: '8元/个' }] },
      { name: '可颂牛角包', price: 12, tags: ['面包', '法式', '酥脆'], custom_fields: [{ key: '规格', value: '约80g/个' }] },
      { name: '巧克力熔岩蛋糕', price: 28, tags: ['蛋糕', '巧克力', '甜品'], custom_fields: [{ key: '规格', value: '单个' }] },
      { name: '手工曲奇饼干（礼盒）', price: 58, tags: ['饼干', '礼盒', '曲奇'], custom_fields: [{ key: '重量', value: '200g' }] },
      { name: '抹茶泡芙', price: 15, tags: ['泡芙', '抹茶', '甜品'], custom_fields: [{ key: '单价', value: '15元/个' }] },
      { name: '马卡龙（12颗装）', price: 68, tags: ['马卡龙', '法式', '甜品'], custom_fields: [{ key: '规格', value: '12颗' }] },
      { name: '布朗尼', price: 25, tags: ['蛋糕', '巧克力', '布朗尼'], custom_fields: [{ key: '规格', value: '约100g' }] },
    ]
  },

  food: {
    id: 'food',
    name: '食材行业',
    icon: '🥩',
    description: '生鲜食材、蔬菜水果、肉类海鲜',
    color: '#73d13d',
    items: [
      { name: '新鲜五花肉', price: 35, tags: ['肉类', '猪肉', '生鲜'], custom_fields: [{ key: '单位', value: '元/斤' }] },
      { name: '猪里脊肉', price: 42, tags: ['肉类', '猪肉', '精品'], custom_fields: [{ key: '单位', value: '元/斤' }] },
      { name: '土猪排骨', price: 48, tags: ['肉类', '猪肉', '排骨'], custom_fields: [{ key: '单位', value: '元/斤' }] },
      { name: '精品牛腩', price: 78, tags: ['肉类', '牛肉', '精品'], custom_fields: [{ key: '单位', value: '元/斤' }] },
      { name: '新鲜基围虾', price: 65, tags: ['海鲜', '虾', '生鲜'], custom_fields: [{ key: '单位', value: '元/斤' }] },
      { name: '活鲫鱼', price: 22, tags: ['海鲜', '鱼', '生鲜'], custom_fields: [{ key: '单位', value: '元/斤' }] },
      { name: '有机西红柿', price: 8, tags: ['蔬菜', '有机', '番茄'], custom_fields: [{ key: '单位', value: '元/斤' }] },
      { name: '新鲜菠菜', price: 5, tags: ['蔬菜', '绿叶菜', '生鲜'], custom_fields: [{ key: '单位', value: '元/斤' }] },
      { name: '有机黄瓜', price: 4.5, tags: ['蔬菜', '有机'], custom_fields: [{ key: '单位', value: '元/斤' }] },
      { name: '红富士苹果', price: 12, tags: ['水果', '苹果', '生鲜'], custom_fields: [{ key: '单位', value: '元/斤' }] },
      { name: '进口车厘子', price: 68, tags: ['水果', '进口', '车厘子'], custom_fields: [{ key: '单位', value: '元/斤' }] },
      { name: '散养土鸡蛋（30枚）', price: 38, tags: ['禽蛋', '土鸡', '生鲜'], custom_fields: [{ key: '规格', value: '30枚' }] },
    ]
  },

  hardware: {
    id: 'hardware',
    name: '五金行业',
    icon: '🔧',
    description: '五金工具、建材配件、家装用品',
    color: '#597ef7',
    items: [
      { name: '不锈钢螺丝（M6×30）', price: 0.5, tags: ['螺丝', '不锈钢', '紧固件'], custom_fields: [{ key: '规格', value: 'M6×30' }, { key: '单位', value: '元/个' }] },
      { name: '膨胀螺栓（M8）', price: 0.8, tags: ['螺栓', '膨胀', '紧固件'], custom_fields: [{ key: '规格', value: 'M8' }] },
      { name: '电工胶带（黑色）', price: 3.5, tags: ['电工', '胶带', '绝缘'], custom_fields: [{ key: '规格', value: '10米' }] },
      { name: '美纹纸胶带', price: 2.8, tags: ['胶带', '装修', '遮蔽'], custom_fields: [{ key: '规格', value: '24mm×30m' }] },
      { name: '钢卷尺（5米）', price: 28, tags: ['测量', '卷尺', '工具'], custom_fields: [{ key: '规格', value: '5米' }] },
      { name: '水平尺（60cm）', price: 35, tags: ['测量', '水平仪', '工具'], custom_fields: [{ key: '规格', value: '60cm' }] },
      { name: '铁锤（500g）', price: 45, tags: ['锤子', '五金', '工具'], custom_fields: [{ key: '重量', value: '500g' }] },
      { name: '十字螺丝刀套装', price: 38, tags: ['螺丝刀', '套装', '工具'], custom_fields: [{ key: '规格', value: '6件套' }] },
      { name: '白乳胶（500g）', price: 18, tags: ['胶水', '白乳胶', '粘合'], custom_fields: [{ key: '重量', value: '500g' }] },
      { name: '角磨机片（105mm）', price: 5, tags: ['磨片', '角磨机', '切割'], custom_fields: [{ key: '规格', value: '105mm×1mm' }] },
      { name: 'PVC管（DN50 1米）', price: 12, tags: ['水管', 'PVC', '管材'], custom_fields: [{ key: '规格', value: 'DN50 1米' }] },
      { name: '开关插座面板（86型）', price: 25, tags: ['电气', '开关', '面板'], custom_fields: [{ key: '规格', value: '86型' }] },
    ]
  }
}

// ─── 导入模板 ────────────────────────────────────────────────────────────────

/**
 * 将行业模板批量导入到素材库
 * @param {string} industryId - 'bakery' | 'food' | 'hardware'
 * @param {Function} [onProgress] - (done, total) => void
 * @returns {Promise<{success: number, fail: number}>}
 */
export async function importTemplate(industryId, onProgress) {
  const template = INDUSTRY_TEMPLATES[industryId]
  if (!template) {
    console.error('[industry-templates] Unknown industry:', industryId)
    return { success: 0, fail: 0 }
  }

  const items = template.items.map(item => ({
    ...item,
    status: 'pending',
    relations: { pairing: [], substitutes: [], recipes: [] },
    _source: 'industry_template',
    _industry: industryId,
  }))

  return addMaterialBatch(items, onProgress)
}

/**
 * 获取所有行业列表（供选择器使用）
 */
export function getIndustryList() {
  return Object.values(INDUSTRY_TEMPLATES).map(t => ({
    id: t.id,
    name: t.name,
    icon: t.icon,
    description: t.description,
    color: t.color,
    count: t.items.length,
  }))
}

/**
 * 获取用户当前行业设置
 */
export function getUserIndustry() {
  return uni.getStorageSync('user_industry') || ''
}

/**
 * 保存用户行业设置
 */
export function setUserIndustry(industryId) {
  uni.setStorageSync('user_industry', industryId)
}
