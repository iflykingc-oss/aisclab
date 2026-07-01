/**
 * 生成抖音/视频号短视频脚本
 * @param {Object} product - 商品信息
 * @param {string} platform - 平台：'douyin' | 'video_account'
 * @param {string} style - 风格：'enthusiastic' | 'story' | 'professional'
 */
export function generateVideoScript(product, platform = 'douyin', style = 'enthusiastic') {
  const name = product.name || '这款商品'
  const price = product.price || 'XX'
  const tags = (product.tags || []).join(' ')

  const hooks = {
    enthusiastic: `家人们！今天给你们推荐一个好东西——${name}！`,
    story: `前几天有个客户问我：有没有性价比高的${name}？今天终于找到了！`,
    professional: `作为从业多年的商家，我来告诉大家怎么挑选${name}。`,
  }

  const bodies = {
    enthusiastic: `这个${name}真的绝了！品质好，价格才 ${price} 元，库存有限先到先得！`,
    story: `用了之后我直接惊呆了，品质完全不输大牌，而且价格只要 ${price} 元！`,
    professional: `这款${name}有几个核心优势：第一品质稳定，第二价格实惠只要 ${price} 元，第三售后服务好。`,
  }

  const ctas = {
    enthusiastic: `点击左下角小黄车，马上带回家！手慢无！`,
    story: `链接我放在左下角了，想试的赶紧冲！`,
    professional: `感兴趣的朋友点击链接了解详情，有任何问题随时问我。`,
  }

  const hashtags = platform === 'douyin'
    ? `#${tags.split(' ').join(' #')} #好物推荐 #种草`
    : `#${tags.split(' ').join(' #')} #视频号好物`

  return {
    hook: hooks[style] || hooks.enthusiastic,
    body: bodies[style] || bodies.enthusiastic,
    cta: ctas[style] || ctas.enthusiastic,
    hashtags,
    full: `${hooks[style]}\n\n${bodies[style]}\n\n${ctas[style]}\n\n${hashtags}`,
  }
}
