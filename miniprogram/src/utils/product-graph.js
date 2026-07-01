/**
 * product-graph.js (Phase 4 Enhanced) — 商品知识图谱
 * 功能：标签关联推荐 / 图数据结构 / findRelatedProducts / getPopularTags
 */

// ─── Static knowledge graph ───────────────────────────────────────────────────

const PRODUCT_GRAPH = {
  '五花肉': { pairing: ['酱油','冰糖','八角','料酒'], substitutes: ['瘦肉','排骨','猪颈肉'], recipes: ['红烧肉','回锅肉','梅菜扣肉'] },
  '牛肉':   { pairing: ['红酒','番茄','洋葱','黑椒'], substitutes: ['猪肉','羊肉','鸡肉'],  recipes: ['牛排','牛肉面','番茄炖牛肉'] },
  '鸡肉':   { pairing: ['姜','葱','料酒','蚝油'],     substitutes: ['鸭肉','猪肉','鹌鹑'],  recipes: ['白切鸡','可乐鸡翅','宫保鸡丁'] },
  '羊肉':   { pairing: ['孜然','洋葱','大蒜','辣椒'], substitutes: ['牛肉','猪肉'],          recipes: ['羊肉串','手抓饭','清炖羊肉'] },
  '猪排骨': { pairing: ['酱油','冰糖','生姜','醋'],   substitutes: ['五花肉','猪腿肉'],      recipes: ['糖醋排骨','红烧排骨','排骨汤'] },
  '猪肉':   { pairing: ['酱油','大蒜','生姜','豆瓣酱'], substitutes: ['鸡肉','牛肉'],        recipes: ['红烧肉','水煮肉片','炒肉末'] },
  '虾':     { pairing: ['柠檬','黄油','大蒜','盐'],   substitutes: ['螃蟹','鱿鱼','扇贝'],   recipes: ['蒜蓉虾','白灼虾','虾仁炒蛋'] },
  '鱼':     { pairing: ['生姜','葱','酱油','料酒'],   substitutes: ['虾','螃蟹','豆腐'],     recipes: ['红烧鱼','清蒸鱼','糖醋鱼'] },
  '螃蟹':   { pairing: ['生姜','醋','黄酒'],          substitutes: ['虾','龙虾','花蛤'],     recipes: ['清蒸螃蟹','香辣蟹'] },
  '番茄':   { pairing: ['鸡蛋','糖','盐','淀粉'],     substitutes: ['红椒','胡萝卜'],        recipes: ['番茄炒蛋','番茄汤','番茄意面'] },
  '土豆':   { pairing: ['肉末','辣椒','盐','醋'],     substitutes: ['芋头','红薯','山药'],   recipes: ['土豆泥','烤土豆','炒土豆丝'] },
  '白菜':   { pairing: ['猪肉','粉条','酱油','豆腐'], substitutes: ['圆白菜','菠菜','生菜'], recipes: ['白菜炖粉条','醋溜白菜','白菜饺子'] },
  '豆腐':   { pairing: ['肉末','酱油','葱花','辣椒油'], substitutes: ['豆皮','千张','腐竹'], recipes: ['麻婆豆腐','家常豆腐','豆腐汤'] },
  '酱油':   { pairing: ['醋','糖','盐','料酒'],       substitutes: ['生抽','老抽','鱼露'],   recipes: ['红烧肉','卤味','炒菜蘸料'] },
  '醋':     { pairing: ['酱油','糖','蒜','辣椒'],     substitutes: ['柠檬汁','果醋','米醋'], recipes: ['糖醋里脊','酸辣汤','凉拌菜'] },
  '面粉':   { pairing: ['酵母','黄油','鸡蛋','白糖'], substitutes: ['全麦粉','玉米粉','糯米粉'], recipes: ['面包','蛋糕','饺子皮','包子'] },
  '黄油':   { pairing: ['面粉','鸡蛋','白糖','盐'],   substitutes: ['植物油','猪油','椰子油'], recipes: ['饼干','蛋糕','牛角包','曲奇'] },
  '鸡蛋':   { pairing: ['番茄','面粉','牛奶','白糖'], substitutes: ['鸭蛋','鹌鹑蛋'],        recipes: ['番茄炒蛋','煎鸡蛋','蛋糕','蒸蛋'] },
  '咖啡':   { pairing: ['牛奶','方糖','奶油','冰块'], substitutes: ['茶叶','可可粉','浓缩咖啡液'], recipes: ['拿铁','摩卡','美式咖啡','冰咖啡'] },
  '茶叶':   { pairing: ['蜂蜜','柠檬','牛奶','冰块'], substitutes: ['咖啡','果汁','可可粉'],  recipes: ['红茶','奶茶','绿茶','柠檬茶'] },
  '牛奶':   { pairing: ['咖啡','可可粉','蜂蜜','麦片'], substitutes: ['豆浆','燕麦奶','椰奶'], recipes: ['拿铁','奶茶','热巧克力','燕麦粥'] },
  '大米':   { pairing: ['咸菜','酱油','腊肉','皮蛋'], substitutes: ['糙米','小米','玉米碴'],  recipes: ['白米饭','扬州炒饭','皮蛋瘦肉粥'] },
  '食用油': { pairing: ['盐','酱油','大蒜','葱姜'],   substitutes: ['猪油','黄油','橄榄油'],  recipes: ['炒菜','油炸食品','凉拌调油'] },
  '大蒜':   { pairing: ['姜','葱','辣椒','酱油'],     substitutes: ['洋葱','韭菜','蒜粉'],   recipes: ['蒜蓉虾','蒜泥白肉','蒜炒时蔬'] },
  '生姜':   { pairing: ['葱','大蒜','料酒','醋'],     substitutes: ['姜粉','沙姜','干姜'],   recipes: ['姜汁','腌制肉类','姜糖水','红糖姜茶'] },
  '_default': { pairing: [], substitutes: [], recipes: [] },
}

// ─── Category taxonomy (tag → category) ──────────────────────────────────────

const TAG_CATEGORIES = {
  肉类:   ['猪肉','牛肉','羊肉','鸡肉','五花肉','猪排骨'],
  海鲜:   ['虾','鱼','螃蟹','龙虾','扇贝','鱿鱼','花蛤'],
  蔬菜:   ['番茄','土豆','白菜','豆腐','胡萝卜','茄子','西兰花'],
  调味品: ['酱油','醋','食用油','大蒜','生姜','盐','料酒'],
  烘焙:   ['面粉','黄油','鸡蛋','白糖','酵母','奶油'],
  饮品:   ['咖啡','茶叶','牛奶','果汁','可可粉'],
  粮油:   ['大米','食用油','玉米油','花生油'],
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * 根据商品名或 tags 获取关联推荐 (backward-compat)
 */
export function getRecommendations(name = '', tags = []) {
  if (name && PRODUCT_GRAPH[name]) return PRODUCT_GRAPH[name]

  if (name) {
    for (const [key, value] of Object.entries(PRODUCT_GRAPH)) {
      if (key === '_default') continue
      if (name.includes(key) || key.includes(name)) return value
    }
  }

  if (Array.isArray(tags) && tags.length > 0) {
    for (const [key, value] of Object.entries(PRODUCT_GRAPH)) {
      if (key === '_default') continue
      if (tags.some(t => t.includes(key) || key.includes(t))) return value
    }
  }

  return PRODUCT_GRAPH['_default']
}

/**
 * 判断推荐结果是否非空
 */
export function hasAnyRecommendation(rec) {
  if (!rec) return false
  return rec.pairing.length > 0 || rec.substitutes.length > 0 || rec.recipes.length > 0
}

/**
 * 生成商品关系图数据结构
 * 节点：商品，边：关联度（共同标签数 / 搭配关系 / 同品类）
 *
 * @param {Array} products - getMaterials() 返回的商品数组
 * @returns {{ nodes: Array, edges: Array }}
 *   node: { id, name, tags, category, price }
 *   edge: { source, target, weight, type }  type: 'tag'|'pairing'|'category'
 */
export function buildGraphData(products = []) {
  const nodes = products.map(p => ({
    id:       p._id || p.id,
    name:     p.name || '',
    tags:     p.tags || [],
    category: _detectCategory(p.name, p.tags),
    price:    Number(p.price) || 0,
  }))

  const edges = []
  const edgeSet = new Set()

  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i]
      const b = nodes[j]
      const edgeKey = `${a.id}:${b.id}`
      if (edgeSet.has(edgeKey)) continue

      let weight = 0
      let type = null

      // 1. Shared tags
      const sharedTags = a.tags.filter(t => b.tags.includes(t))
      if (sharedTags.length > 0) {
        weight += sharedTags.length * 10
        type = 'tag'
      }

      // 2. Same category
      if (a.category && b.category && a.category === b.category) {
        weight += 8
        type = type || 'category'
      }

      // 3. Pairing relationship from knowledge graph
      const recA = getRecommendations(a.name, a.tags)
      const recB = getRecommendations(b.name, b.tags)
      if (recA.pairing.some(p => b.name.includes(p) || p.includes(b.name))) {
        weight += 15; type = 'pairing'
      }
      if (recA.substitutes.some(s => b.name.includes(s) || s.includes(b.name))) {
        weight += 6; type = type || 'substitute'
      }
      if (recB.pairing.some(p => a.name.includes(p) || p.includes(a.name))) {
        weight += 15; type = type || 'pairing'
      }

      // 4. Price range proximity (within 30%)
      if (a.price > 0 && b.price > 0) {
        const diff = Math.abs(a.price - b.price) / Math.max(a.price, b.price)
        if (diff < 0.3) { weight += 3; type = type || 'price' }
      }

      if (weight > 0) {
        edges.push({ source: a.id, target: b.id, weight, type })
        edgeSet.add(edgeKey)
      }
    }
  }

  return { nodes, edges }
}

/**
 * 查找与指定商品最相关的 N 件商品
 *
 * @param {string} productId   - 目标商品 id (_id 或 id)
 * @param {Array}  products    - 全量商品列表（getMaterials()）
 * @param {number} [maxCount=6]
 * @returns {Array} 按相关度降序排列的商品对象（含 _score 字段）
 */
export function findRelatedProducts(productId, products = [], maxCount = 6) {
  if (!productId || products.length === 0) return []

  const target = products.find(p => (p._id || p.id) === productId)
  if (!target) return []

  const { edges, nodes } = buildGraphData(products)

  // Collect all edges connected to target
  const targetId = target._id || target.id
  const scores = {}

  for (const edge of edges) {
    let otherId = null
    if (edge.source === targetId) otherId = edge.target
    else if (edge.target === targetId) otherId = edge.source
    if (otherId) {
      scores[otherId] = (scores[otherId] || 0) + edge.weight
    }
  }

  // Sort by score and map back to product objects
  return Object.entries(scores)
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxCount)
    .map(([id, score]) => {
      const prod = products.find(p => (p._id || p.id) === id)
      return prod ? { ...prod, _score: score } : null
    })
    .filter(Boolean)
}

/**
 * 获取最热门的标签列表（按出现频次降序）
 *
 * @param {Array}  products  - 全量商品列表
 * @param {number} [limit=10]
 * @returns {Array<{ tag: string, count: number, category: string }>}
 */
export function getPopularTags(products = [], limit = 10) {
  const freq = {}
  for (const item of products) {
    for (const tag of (item.tags || [])) {
      freq[tag] = (freq[tag] || 0) + 1
    }
  }

  return Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([tag, count]) => ({
      tag,
      count,
      category: _tagToCategory(tag),
    }))
}

// ─── Internal ─────────────────────────────────────────────────────────────────

function _detectCategory(name = '', tags = []) {
  for (const [cat, keywords] of Object.entries(TAG_CATEGORIES)) {
    if (keywords.some(k => name.includes(k))) return cat
    if (tags.some(t => keywords.includes(t) || t === cat)) return cat
  }
  return '其他'
}

function _tagToCategory(tag) {
  for (const [cat, keywords] of Object.entries(TAG_CATEGORIES)) {
    if (keywords.includes(tag) || tag === cat) return cat
  }
  return '其他'
}
