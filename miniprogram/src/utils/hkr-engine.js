/**
 * HKR 文案引擎
 * H - Hook (吸引)
 * K - Knowledge (知识)
 * R - Resonance (共鸣)
 *
 * 纯规则模式（0 成本）+ AI 增强模式（预留接口）
 * P7-2: 新增 new_product(上新) / clearance(清仓) / daily(日常) 语气
 */

import { getUserIndustry } from '@/utils/industry-templates.js'
import { callProductService } from '@/utils/cloud.js'

// ─── 词库体系（按品类 + 语气分类）──────────────────────────────────────────────

const INDUSTRY_TEMPLATES = {
  // 肉类/食材/生鲜
  meat: {
    professional: {
      hooks: [
        '{name}，今日到店新鲜直供！',
        '精选{tag1}，品质可见，{name}现已上市',
        '新鲜{name}，无需解冻，即拿即用'
      ],
      knowledge: [
        '{name}，{price}元/份，{tag1}、{tag2}，品质看得见',
        '核心卖点：{tag1} | 规格：标准份 | 新鲜到店当日',
        '{name} | 售价 {price} 元 | 特点：{tag1}，{tag2}'
      ],
      resonances: [
        '给家人吃点好的，省心又安心',
        '好食材是一顿好饭的开始，选{name}不踩雷',
        '新鲜看得见，品质信得过'
      ]
    },
    enthusiastic: {
      hooks: [
        '😍 天哪！今天刚到的{name}，新鲜到爆！',
        '别再吃冷冻半年的肉了，这才是真正的{tag1}！',
        '🔥 {name}来啦！抢鲜尝尝！'
      ],
      knowledge: [
        '超新鲜的{name}，只要{price}元！{tag1}、{tag2}，赶紧入手！',
        '今日特供 | {name} | {price}元 | 卖点：{tag1} | 数量有限！',
        '新鲜{name}✅ 价格{price}元✅ {tag1}✅ 快来！'
      ],
      resonances: [
        '发朋友圈必被问爆，赶紧囤！',
        '家人吃了直夸好，这个必须安利给你！',
        '❤️ 好东西不私藏，赶快下单吧！'
      ]
    },
    promotional: {
      hooks: [
        '🎉 限时特价！{name} 原价不止这些，今天只要{price}元！',
        '今日秒杀 | {name} | 数量有限先到先得！',
        '💥 爆款来袭！{name}超值价{price}元，手慢无！'
      ],
      knowledge: [
        '【限时优惠】{name}，到手价仅{price}元，{tag1}品质保证！',
        '秒杀价{price}元 | {name} | {tag1}、{tag2} | 今日截止！',
        '超值特供：{name} {price}元，{tag1}，品质双保险！'
      ],
      resonances: [
        '错过今天又要等一周，赶快下单！',
        '邻居都在买，你还在等什么？',
        '⏰ 最后几份，下单要快！'
      ]
    },
    new_product: {
      hooks: [
        '🆕 新品上架！{name}首次亮相，抢先体验！',
        '期待已久！{name}终于到货，全新{tag1}！',
        '上新啦～{name}新鲜登场，{tag1}更优质！'
      ],
      knowledge: [
        '【上新】{name}，首发价{price}元，{tag1}、{tag2}，全新体验！',
        '新品上架 | {name} | {price}元 | {tag1} | 限量首发！',
        '{name}上新✨ {price}元 | {tag1}、{tag2} | 赶早抢购！'
      ],
      resonances: [
        '新品不踩雷，尝鲜就趁现在！',
        '首批顾客最幸运，体验全新{name}！',
        '✨ 上新不等人，喜欢就赶快下单！'
      ]
    },
    clearance: {
      hooks: [
        '⚡ 清仓大处理！{name}超低价，库存有限！',
        '季末清仓！{name}亏本冲量，{price}元带走！',
        '💨 清仓甩卖！{name}不留库存，全部出清！'
      ],
      knowledge: [
        '【清仓特卖】{name}，清仓价{price}元，{tag1}品质不打折！',
        '清仓价 | {name} | {price}元 | {tag1}、{tag2} | 卖完即止！',
        '尾货清仓：{name} {price}元，{tag1}，品质同款！'
      ],
      resonances: [
        '捡到就是赚到，清仓价不常有！',
        '卖完不补货，要的赶紧拍！',
        '💸 这个价格买不了吃亏，下单不犹豫！'
      ]
    },
    daily: {
      hooks: [
        '今日到货 | {name}，每天新鲜配送',
        '家常必备，{name}每天都能吃到好品质',
        '{name}，日常之选，实惠又新鲜'
      ],
      knowledge: [
        '日常采购 | {name} | {price}元 | {tag1}、{tag2} | 天天有货',
        '{name}，稳定供货，{price}元，{tag1}，放心购买',
        '常规商品：{name} | {price}元 | {tag1} | 欢迎预订'
      ],
      resonances: [
        '好食材，日日新鲜，健康生活从选品开始',
        '老顾客的口碑之选，每天都放心',
        '稳定品质，实惠价格，家常首选'
      ]
    }
  },

  // 烘焙
  bakery: {
    professional: {
      hooks: [
        '{name}，当日鲜烤，香气四溢',
        '匠心烘焙，{name}每一口都是用心之作',
        '新鲜出炉的{name}，{tag1}原料精心制作'
      ],
      knowledge: [
        '{name}，售价{price}元，{tag1}，{tag2}，当日新鲜烘焙',
        '产品：{name} | 价格：{price}元 | 特点：{tag1} | 当日烤制',
        '{name} {price}元 | {tag1}、{tag2} | 新鲜不添加'
      ],
      resonances: [
        '下午茶好搭档，让每一天都有仪式感',
        '自用送礼两相宜，品质烘焙值得信赖',
        '精选食材，带给您和家人最好的味道'
      ]
    },
    enthusiastic: {
      hooks: [
        '🥐 刚出炉！{name}的香气飘满整条街！',
        '烤好啦！{name}超级好吃，拦不住！',
        '😋 {name}来了！{tag1}的味道太绝了！'
      ],
      knowledge: [
        '刚出炉的{name}，只要{price}元！{tag1}、{tag2}，趁热吃！',
        '今日新品 | {name} | {price}元 | {tag1} | 限量供应！',
        '{name}✅ {price}元✅ {tag1}✅ 赶快来拿！'
      ],
      resonances: [
        '一口下去，幸福感爆棚！分享给最爱的人！',
        '朋友见了都要问在哪买，绝绝子！',
        '🎊 好吃到飞起，不买真的会后悔！'
      ]
    },
    promotional: {
      hooks: [
        '🎉 烘焙特惠！{name}今日{price}元，超划算！',
        '周末福利 | {name}买一送一，名额有限！',
        '💥 {name}特价{price}元，今日截止！'
      ],
      knowledge: [
        '【特惠】{name}，到手价{price}元，{tag1}品质无忧！',
        '今日特价 | {name} | {price}元 | {tag1}、{tag2} | 数量有限！',
        '超值烘焙：{name} {price}元，{tag1}，当日新鲜！'
      ],
      resonances: [
        '这个价格只有今天，赶快下单！',
        '老顾客都在囤，新顾客也来试试！',
        '⏰ 名额有限，手慢无！'
      ]
    },
    new_product: {
      hooks: [
        '🆕 新品上架！{name}首次推出，抢先尝鲜！',
        '新口味登场！{name}全新配方，{tag1}升级！',
        '🌟 {name}上新啦！{tag1}全新体验，不容错过！'
      ],
      knowledge: [
        '【新品】{name}，首发价{price}元，{tag1}、{tag2}，新鲜出炉！',
        '上新首发 | {name} | {price}元 | {tag1} | 限量尝鲜！',
        '{name}新品✨ {price}元 | {tag1}、{tag2} | 欢迎品鉴！'
      ],
      resonances: [
        '第一批尝鲜的总是最幸运的，快来试试！',
        '新配方，新口感，给你不一样的惊喜！',
        '✨ 新品限时，喜欢就拿！'
      ]
    },
    clearance: {
      hooks: [
        '⚡ 清仓处理！{name}今日起清仓，低价不等人！',
        '🔖 尾货甩卖！{name}仅剩少量，{price}元带走！',
        '清仓大促！{name}原价可不止这个数！'
      ],
      knowledge: [
        '【清仓】{name}，清仓价{price}元，{tag1}同等品质！',
        '清仓价 | {name} | {price}元 | {tag1}、{tag2} | 卖完即止！',
        '尾货清仓：{name} {price}元，{tag1}，先到先得！'
      ],
      resonances: [
        '好东西低价卖，错过等明年！',
        '卖完不再补，手慢无货！',
        '💸 超值清仓，不买真的亏了！'
      ]
    },
    daily: {
      hooks: [
        '每日新鲜烤制 | {name}，天天有好货',
        '{name}，每天出炉，日常最佳伴侣',
        '天天新鲜，{name}是你每日的好选择'
      ],
      knowledge: [
        '日常供货 | {name} | {price}元 | {tag1}、{tag2} | 天天新鲜',
        '{name}，{price}元，{tag1}，每日稳定供应',
        '常规款：{name} | {price}元 | {tag1} | 欢迎日常订购'
      ],
      resonances: [
        '每天一口好烘焙，给生活加点甜',
        '日常好伴侣，选{name}没错！',
        '稳定的好品质，值得每天来一份'
      ]
    }
  },

  // 酒水饮料
  drinks: {
    professional: {
      hooks: [
        '{name}，精选原料，口感纯正',
        '品质{name}，每一口都值得细品',
        '{name}，{tag1}工艺，匠心品质'
      ],
      knowledge: [
        '{name}，售价{price}元，{tag1}、{tag2}，品质保证',
        '产品：{name} | 价格：{price}元 | 特点：{tag1} | 规格标准',
        '{name} {price}元 | {tag1}、{tag2} | 正品保障'
      ],
      resonances: [
        '好酒好饮，聚会宴请的首选',
        '品质之选，送礼自用皆体面',
        '细品每一口，感受品质生活'
      ]
    },
    enthusiastic: {
      hooks: [
        '🍺 {name}到货了！{tag1}的感觉绝了！',
        '超好喝！{name}入口即化，回味无穷！',
        '🎉 种草必买！{name}让你爱不释手！'
      ],
      knowledge: [
        '{name}超好喝，才{price}元！{tag1}、{tag2}，快来尝！',
        '爆款推荐 | {name} | {price}元 | {tag1} | 喝过都说好！',
        '{name}✅ {price}元✅ {tag1}✅ 必囤！'
      ],
      resonances: [
        '喝一口直接上头（是好喝那种），必须推荐给你！',
        '聚会必备，朋友一起喝超带劲！',
        '❤️ 真的太好喝了，买了不会后悔！'
      ]
    },
    promotional: {
      hooks: [
        '🎉 {name}特惠价{price}元，今日截止！',
        '囤货时机到！{name}限时优惠，快抢！',
        '💥 {name}超值价{price}元，数量有限！'
      ],
      knowledge: [
        '【特惠】{name}，到手价{price}元，{tag1}品质正品！',
        '今日特价 | {name} | {price}元 | {tag1}、{tag2} | 限时！',
        '促销价：{name} {price}元，{tag1}，正品保障！'
      ],
      resonances: [
        '囤货好时机，错过再等半年！',
        '这个价格真的很难找，赶快下单！',
        '⏰ 限时限量，下单要趁早！'
      ]
    },
    new_product: {
      hooks: [
        '🆕 新品到货！{name}全新口味，抢先体验！',
        '上新啦！{name}，{tag1}全新升级！',
        '🌟 {name}新品首发，限量供应！'
      ],
      knowledge: [
        '【新品】{name}，首发价{price}元，{tag1}、{tag2}，新鲜体验！',
        '上新首发 | {name} | {price}元 | {tag1} | 限量先到先得！',
        '{name}新品上市 | {price}元 | {tag1}、{tag2} | 欢迎品鉴！'
      ],
      resonances: [
        '新口味探索者必备，快来第一个尝！',
        '新品上线，期待你的反馈！',
        '✨ 新口感值得一试，下单吧！'
      ]
    },
    clearance: {
      hooks: [
        '⚡ 清仓处理！{name}特价清仓，不留库存！',
        '🏷️ 低价甩货！{name}仅{price}元，数量有限！',
        '清仓大促！{name}价格跳水，抓紧拿！'
      ],
      knowledge: [
        '【清仓】{name}，清仓价{price}元，{tag1}品质依旧！',
        '清仓甩卖 | {name} | {price}元 | {tag1}、{tag2} | 卖完即止！',
        '尾货：{name} {price}元，{tag1}，正品清仓！'
      ],
      resonances: [
        '囤酒好时机，清仓价买好货！',
        '卖完不补，错过再等一年！',
        '💸 捡漏就是现在，赶快下单！'
      ]
    },
    daily: {
      hooks: [
        '日常补货 | {name}，随时备货不断货',
        '{name}，每日稳定供货，品质如一',
        '常备款{name}，日常好选择'
      ],
      knowledge: [
        '常规商品 | {name} | {price}元 | {tag1}、{tag2} | 稳定供应',
        '{name}，{price}元，{tag1}，长期有货，欢迎预订',
        '日常款：{name} | {price}元 | {tag1} | 随时可取'
      ],
      resonances: [
        '日常享用，慢慢品味，生活要有好酒相伴',
        '老顾客的长期之选，口碑有保障',
        '日常好伴侣，{name}天天喝不腻'
      ]
    }
  },

  // 五金/建材
  hardware: {
    professional: {
      hooks: [
        '{name}，国标品质，工程首选',
        '精选{tag1}，{name}耐用可靠，品质保障',
        '{name}，专业级{tag1}，施工更省心'
      ],
      knowledge: [
        '{name}，售价{price}元，{tag1}、{tag2}，符合国家标准',
        '产品：{name} | 价格：{price}元 | 材质：{tag1} | 规格齐全',
        '{name} {price}元 | {tag1}、{tag2} | 厂家直供，质保无忧'
      ],
      resonances: [
        '好工具是好施工的一半，选对不返工',
        '工程师傅都在用，品质经得起考验',
        '专业五金，省时省力，装修建材一站配齐'
      ]
    },
    enthusiastic: {
      hooks: [
        '🔧 {name}到货了！{tag1}材质，质量杠杠的！',
        '师傅们注意！{name}新到一批，手感超好！',
        '💪 {name}来啦！{tag1}品质，用过都说好！'
      ],
      knowledge: [
        '{name}超耐用，只要{price}元！{tag1}、{tag2}，赶紧备货！',
        '爆款推荐 | {name} | {price}元 | {tag1} | 工地师傅抢着买！',
        '{name}✅ {price}元✅ {tag1}✅ 量大从优！'
      ],
      resonances: [
        '装修师傅都在囤，质量好到没话说！',
        '一次买对，不用返工，省钱又省事！',
        '❤️ 好五金不将就，选它就对了！'
      ]
    },
    promotional: {
      hooks: [
        '🎉 限时特价！{name}工厂直供价{price}元！',
        '今日秒杀 | {name} | 进货价清仓，先到先得！',
        '💥 {name}超低价{price}元，同行都在拿货！'
      ],
      knowledge: [
        '【限时特惠】{name}，到手价仅{price}元，{tag1}品质保证！',
        '秒杀价{price}元 | {name} | {tag1}、{tag2} | 今日截止！',
        '超值特供：{name} {price}元，{tag1}，大牌同厂！'
      ],
      resonances: [
        '错过这个价再等半年，赶紧备货！',
        '隔壁五金店都来进货了，你还在等什么？',
        '⏰ 限时限量，手慢无货！'
      ]
    },
    new_product: {
      hooks: [
        '🆕 新品上架！{name}全新到货，{tag1}升级版！',
        '刚到新货！{name}最新款，性能更强！',
        '✨ {name}新品首发，{tag1}工艺全面升级！'
      ],
      knowledge: [
        '【新品】{name}，首发价{price}元，{tag1}、{tag2}，全新升级！',
        '新品到货 | {name} | {price}元 | {tag1} | 限量首批！',
        '{name}新品上市 | {price}元 | {tag1}、{tag2} | 欢迎试用！'
      ],
      resonances: [
        '新款工具效率翻倍，师傅用了都点赞！',
        '第一批拿到新货的总是最赚的，快来看看！',
        '✨ 工具升级，干活更轻松，快来体验！'
      ]
    },
    clearance: {
      hooks: [
        '⚡ 清仓大处理！{name}成本价出清，不留库存！',
        '仓库盘点！{name}亏本冲量，{price}元甩卖！',
        '💨 清仓甩货！{name}全部清仓，售完即止！'
      ],
      knowledge: [
        '【清仓】{name}，清仓价{price}元，{tag1}品质一样靠谱！',
        '清仓价 | {name} | {price}元 | {tag1}、{tag2} | 卖完不补！',
        '库存清仓：{name} {price}元，{tag1}，正品处理！'
      ],
      resonances: [
        '捡漏就是现在，工地备货好时机！',
        '卖完不再进货，要的赶紧拿！',
        '💸 这价格进货不亏，赶快下单囤一波！'
      ]
    },
    daily: {
      hooks: [
        '日常备货 | {name}，常用规格全都有',
        '{name}，稳定供货，施工现场随到随取',
        '常备款{name}，工地日常消耗首选'
      ],
      knowledge: [
        '常规商品 | {name} | {price}元 | {tag1}、{tag2} | 长期有货',
        '{name}，{price}元，{tag1}，批量可优惠，欢迎预订',
        '日常款：{name} | {price}元 | {tag1} | 规格齐全，随时提货'
      ],
      resonances: [
        '五金日耗品，备齐不停工，效率有保障',
        '老客户长期拿货，品质稳定有保障',
        '常用五金备好货，工程进度不耽误'
      ]
    }
  },

  // 通用默认
  default: {
    professional: {
      hooks: [
        '{name}，品质之选，值得信赖',
        '精选{name}，{tag1}，品质可见',
        '{name}，专业品质，诚信经营'
      ],
      knowledge: [
        '{name}，售价{price}元，{tag1}、{tag2}，货真价实',
        '商品：{name} | 价格：{price}元 | 特点：{tag1} | 品质保证',
        '{name} {price}元 | {tag1}、{tag2} | 诚信经营'
      ],
      resonances: [
        '实惠好货，服务贴心，欢迎光临',
        '品质生活，从选对商品开始',
        '老顾客放心，新顾客欢迎，回头客我们的骄傲'
      ]
    },
    enthusiastic: {
      hooks: [
        '🌟 {name}来啦！{tag1}超赞，快来看！',
        '强烈推荐！{name}真的超级好！',
        '😍 {name}！{tag1}的品质，{price}元的价格，绝了！'
      ],
      knowledge: [
        '{name}超棒，才{price}元！{tag1}、{tag2}，赶快入手！',
        '爆款推荐 | {name} | {price}元 | {tag1} | 值得拥有！',
        '{name}✅ {price}元✅ {tag1}✅ 快来！'
      ],
      resonances: [
        '买了真的不后悔，身边朋友都在用！',
        '好东西不私藏，分享给你最爱的人！',
        '❤️ 太爱了，必须推荐给你！'
      ]
    },
    promotional: {
      hooks: [
        '🎉 {name}特惠价{price}元！今日限时！',
        '限时促销！{name}超低价，先到先得！',
        '💥 {name}仅{price}元！数量有限，快抢！'
      ],
      knowledge: [
        '【限时特惠】{name}，到手价{price}元，{tag1}品质无忧！',
        '今日特价 | {name} | {price}元 | {tag1}、{tag2} | 今日截止！',
        '超值特供：{name} {price}元，{tag1}，全场特惠！'
      ],
      resonances: [
        '今天不买，明天就没了，赶快下单！',
        '邻居都在抢，你还在等什么？',
        '⏰ 限时限量，错过等下次！'
      ]
    },
    new_product: {
      hooks: [
        '🆕 新品上架！{name}首次登场，快来看看！',
        '上新啦！{name}全新到货，{tag1}升级版！',
        '✨ {name}新品首发，限量供应！'
      ],
      knowledge: [
        '【上新】{name}，首发价{price}元，{tag1}、{tag2}，全新体验！',
        '新品首发 | {name} | {price}元 | {tag1} | 限量先到先得！',
        '{name}上新 | {price}元 | {tag1}、{tag2} | 欢迎体验！'
      ],
      resonances: [
        '新品探索者最幸运，第一个尝到好东西！',
        '上新不等人，喜欢就赶快下单！',
        '✨ 新品值得一试，不满意可反馈！'
      ]
    },
    clearance: {
      hooks: [
        '⚡ 清仓大甩卖！{name}低价出清，不留库存！',
        '🏷️ 季末清仓！{name}仅{price}元，捡漏机会！',
        '清仓处理！{name}价格跳水，抓紧拿！'
      ],
      knowledge: [
        '【清仓特卖】{name}，清仓价{price}元，{tag1}品质不变！',
        '清仓甩卖 | {name} | {price}元 | {tag1}、{tag2} | 卖完即止！',
        '库存清仓：{name} {price}元，{tag1}，先到先得！'
      ],
      resonances: [
        '捡漏就是现在，清仓价难遇！',
        '卖完不补货，手慢真的没了！',
        '💸 超值出清，不买真的亏了！'
      ]
    },
    daily: {
      hooks: [
        '日常好货 | {name}，每天都有实惠好品',
        '{name}，稳定供货，日常采购首选',
        '每天到货 | {name}，品质如一'
      ],
      knowledge: [
        '日常款 | {name} | {price}元 | {tag1}、{tag2} | 稳定供应',
        '{name}，{price}元，{tag1}，长期有货，欢迎预订',
        '常规商品：{name} | {price}元 | {tag1} | 随时可取'
      ],
      resonances: [
        '日常好伴侣，每天都能用到好东西',
        '老顾客的长期之选，放心购买',
        '实惠稳定，日常首选，欢迎长期光顾'
      ]
    }
  }
}

// ─── 品类识别映射 ──────────────────────────────────────────────────────────────

const CATEGORY_KEYWORDS = {
  meat: ['肉', '猪', '牛', '羊', '鸡', '鸭', '鱼', '海鲜', '生鲜', '蔬菜', '水果', '蛋', '排骨', '五花'],
  bakery: ['面包', '蛋糕', '烘焙', '饼干', '糕点', '点心', '甜品', '马卡龙', '曲奇'],
  drinks: ['酒', '啤酒', '白酒', '红酒', '饮料', '果汁', '茶', '咖啡', '奶茶', '矿泉水'],
  hardware: ['螺丝', '螺栓', '扳手', '锤子', '钳子', '五金', '建材', '工具', '电钻', '管材', '开关', '插座', '胶带', '水泥', '角磨', '卷尺', '水平尺', '螺丝刀', '切割', 'PVC']
}

// ─── 行业 Prompts 缓存层 ───────────────────────────────────────────────────────

/**
 * 从 product-service 拉取行业 Prompts 并缓存到 cached_prompts
 * 在 App 启动或设置保存时调用
 */
export async function fetchAndCacheIndustryPrompts() {
  try {
    const data = await callProductService('getIndustryPrompts')
    if (data && typeof data === 'object' && Object.keys(data).length > 0) {
      uni.setStorageSync('cached_prompts', data)
    }
  } catch (e) {
    console.warn('[HKR] fetchAndCacheIndustryPrompts failed, using defaults:', e)
  }
}

/**
 * 根据商品 tags/name 识别品类
 */
function detectCategory(product) {
  const text = [
    product.name || '',
    ...(product.tags || [])
  ].join(' ').toLowerCase()

  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some(kw => text.includes(kw))) {
      return category
    }
  }
  return 'default'
}

/**
 * 用商品数据填充模板变量
 */
function fillTemplate(template, product) {
  const tags = product.tags || []
  return template
    .replace(/{name}/g, product.name || '该商品')
    .replace(/{price}/g, product.price != null ? String(Number(product.price).toFixed(2)) : '—')
    .replace(/{tag1}/g, tags[0] || '优质')
    .replace(/{tag2}/g, tags[1] || '新鲜')
    .replace(/{tag3}/g, tags[2] || '实惠')
}

/**
 * 确定性地选取模板（根据商品 name hash，保证同一商品每次生成相同结果）
 */
function pickTemplate(arr, product) {
  if (!arr || arr.length === 0) return ''
  const seed = (product.name || '').split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)
  return arr[seed % arr.length]
}

// ─── AI 优化接口 ──────────────────────────────────────────────────────────────

const DASHSCOPE_BASE = 'https://dashscope.aliyuncs.com/compatible-mode/v1'
const DEFAULT_MODEL = 'qwen3.5-omni-plus-2026-03-15'

function getAIKey() { return uni.getStorageSync('dashscope_key') || '' }
function isAIEnabled() { return uni.getStorageSync('ai_enabled') !== false }

/**
 * AI 优化接口：用 Qwen 润色规则引擎生成的文案
 */
async function generateWithAI(product, baseCopy) {
  const key = getAIKey()
  if (!key || !isAIEnabled()) {
    return { ...baseCopy, aiEnhanced: false }
  }

  const prompt = `请帮我优化以下商品文案，保持三段式结构（Hook吸引注意 / Knowledge专业知识 / Resonance情感共鸣），让它更有吸引力。

商品信息：
- 名称：${product.name || '未知'}
- 价格：${product.price || '面议'}
- 标签：${(product.tags || []).join('、') || '无'}
- 品类：${baseCopy.category || '其他'}

原文案：
${baseCopy.full}

请返回 JSON 格式：
{"hook":"优化后的Hook","knowledge":"优化后的Knowledge","resonance":"优化后的Resonance","aiEnhanced":true}
只返回 JSON，不要其他文字。`

  return new Promise((resolve) => {
    uni.request({
      url: `${DASHSCOPE_BASE}/chat/completions`,
      method: 'POST',
      header: { 'Authorization': `Bearer ${key}`, 'Content-Type': 'application/json' },
      data: {
        model: DEFAULT_MODEL,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7,
        max_tokens: 800
      },
      timeout: 20000,
      success: (res) => {
        try {
          if (res.statusCode === 200 && res.data?.choices?.[0]?.message?.content) {
            let content = res.data.choices[0].message.content
              .replace(/```json\s*\n?|```\s*$/g, '').trim()
            const parsed = JSON.parse(content)
            resolve({
              hook: parsed.hook || baseCopy.hook,
              knowledge: parsed.knowledge || baseCopy.knowledge,
              resonance: parsed.resonance || baseCopy.resonance,
              full: `${parsed.hook || baseCopy.hook}\n${parsed.knowledge || baseCopy.knowledge}\n${parsed.resonance || baseCopy.resonance}`,
              category: baseCopy.category,
              tone: baseCopy.tone,
              aiEnhanced: true
            })
            return
          }
        } catch (e) {
          console.warn('[HKR] AI 优化解析失败:', e.message)
        }
        resolve({ ...baseCopy, aiEnhanced: false })
      },
      fail: () => {
        resolve({ ...baseCopy, aiEnhanced: false })
      }
    })
  })
}

// ─── 主入口 ────────────────────────────────────────────────────────────────────

/**
 * 生成 HKR 三段式文案
 * @param {Object} product  - { name, price, tags, ... }
 * @param {Object} options  - { useAI?, tone? }
 */
export function generateCopywriting(product, options = {}) {
  const { useAI = false, tone = 'professional' } = options

  const userIndustry = getUserIndustry() // 'bakery', 'food', 'hardware', or ''
  const industryMap = { bakery: 'bakery', food: 'meat', hardware: 'hardware', default: 'default' }
  const category = userIndustry && INDUSTRY_TEMPLATES[industryMap[userIndustry]]
    ? industryMap[userIndustry]
    : detectCategory(product)

  // Check for cloud-cached prompts for this industry and override if present
  let categoryTemplates = INDUSTRY_TEMPLATES[category] || INDUSTRY_TEMPLATES.default
  try {
    const cachedPrompts = uni.getStorageSync('cached_prompts')
    if (cachedPrompts && cachedPrompts[category]) {
      categoryTemplates = { ...categoryTemplates, ...cachedPrompts[category] }
    }
  } catch (e) {
    console.warn('[HKR] failed to read cached_prompts:', e)
  }

  const toneTemplates = categoryTemplates[tone] || categoryTemplates.professional

  const hook      = fillTemplate(pickTemplate(toneTemplates.hooks, product), product)
  const knowledge = fillTemplate(pickTemplate(toneTemplates.knowledge, product), product)
  const resonance = fillTemplate(pickTemplate(toneTemplates.resonances, product), product)

  const result = {
    hook,
    knowledge,
    resonance,
    full: `${hook}\n${knowledge}\n${resonance}`,
    category,
    tone,
    aiEnhanced: false
  }

  if (useAI) {
    return generateWithAI(product, result)
  }

  return result
}

/**
 * 语气选项（旧接口，兼容）
 */
export const TONE_OPTIONS = [
  { value: 'professional', label: '专业' },
  { value: 'enthusiastic', label: '热情' },
  { value: 'promotional',  label: '促销' }
]

/**
 * 模板类型选项（P7-2 新增）
 */
export const TEMPLATE_OPTIONS = [
  { value: 'promotional',  label: '促销', icon: '🎉' },
  { value: 'new_product',  label: '上新', icon: '🆕' },
  { value: 'clearance',    label: '清仓', icon: '⚡' },
  { value: 'daily',        label: '日常', icon: '☀️' }
]

export default { generateCopywriting, TONE_OPTIONS, TEMPLATE_OPTIONS }
