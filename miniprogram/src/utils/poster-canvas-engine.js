/**
 * poster-canvas-engine.js
 * ─────────────────────────────────────────────────────────────────────────────
 * JSON-driven Canvas 2D poster renderer for WeChat Mini Program (uni-app Vue3).
 *
 * Architecture mirrors the VTable adapter pattern:
 *   1. queryPosterCanvas()   — get real wx Canvas 2D node via SelectorQuery
 *   2. buildTemplate()       — convert item data → JSON draw-config
 *   3. renderPoster()        — execute draw-config onto canvas context
 *   4. exportPoster()        — canvasToTempFilePath → saveImageToPhotosAlbum
 *
 * NO external painting library needed — raw Canvas 2D API keeps bundle small
 * and avoids WeChat compatibility issues with third-party libs.
 */

// ─── Pixel ratio helper ──────────────────────────────────────────────────────

/** Physical pixel multiplier for sharp rendering on high-DPI screens */
export function getDPR() {
  try {
    const info = uni.getSystemInfoSync()
    return Math.min(info.pixelRatio || 2, 3)  // cap at 3× to avoid OOM
  } catch (_) {
    return 2
  }
}

// ─── Canvas query ────────────────────────────────────────────────────────────

/**
 * Resolves the real wx Canvas 2D node and its 2D context.
 * @param {string} canvasId  — matches `id` attribute on <canvas>
 * @param {object} instance  — Vue component instance (getCurrentInstance())
 * @returns {Promise<{canvas, ctx, width, height, dpr}>}
 */
export function queryPosterCanvas(canvasId, instance) {
  return new Promise((resolve, reject) => {
    const query = uni.createSelectorQuery().in(instance?.proxy ?? instance)
    query
      .select(`#${canvasId}`)
      .fields({ node: true, size: true })
      .exec((res) => {
        const node = res?.[0]
        if (!node || !node.node) {
          return reject(new Error(`[PosterEngine] Canvas node #${canvasId} not found`))
        }
        const canvas = node.node
        const dpr    = getDPR()
        const width  = node.width  || 300
        const height = node.height || 400

        // Set physical backing store size
        canvas.width  = width  * dpr
        canvas.height = height * dpr

        const ctx = canvas.getContext('2d')
        ctx.scale(dpr, dpr)

        resolve({ canvas, ctx, width, height, dpr })
      })
  })
}

// ─── Colour palette ──────────────────────────────────────────────────────────

const PALETTES = {
  simple: {
    bg1: '#ffffff', bg2: '#e8f4fd',
    accent: '#1677ff', accentLight: '#e6f4ff',
    title: '#1a1a1a', price: '#e4393c',
    sub: '#888888', badge: '#1677ff', badgeFg: '#ffffff',
  },
  promo: {
    bg1: '#fff7e6', bg2: '#ff6b35',
    accent: '#e4393c', accentLight: 'rgba(255,255,255,0.18)',
    title: '#1a1a1a', price: '#e4393c',
    sub: '#ffffff', badge: '#e4393c', badgeFg: '#ffffff',
    cta: '#e4393c', ctaFg: '#ffffff',
  },
  detail: {
    bg1: '#f0f4ff', bg2: '#d6e4ff',
    accent: '#1677ff', accentLight: '#e8f0ff',
    title: '#1a1a1a', price: '#e4393c',
    sub: '#595959', badge: '#1677ff', badgeFg: '#ffffff',
    divider: '#1677ff',
  },
}

// ─── Low-level draw helpers ──────────────────────────────────────────────────

/** Filled rounded rectangle */
function roundRect(ctx, x, y, w, h, r, fillStyle) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.arcTo(x + w, y,     x + w, y + r,     r)
  ctx.lineTo(x + w, y + h - r)
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r)
  ctx.lineTo(x + r, y + h)
  ctx.arcTo(x,     y + h, x,     y + h - r, r)
  ctx.lineTo(x,     y + r)
  ctx.arcTo(x,     y,     x + r, y,         r)
  ctx.closePath()
  if (fillStyle) {
    ctx.fillStyle = fillStyle
    ctx.fill()
  }
}

/**
 * Draw text with automatic word-wrap, returns next Y position.
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} text
 * @param {number} x  — left edge
 * @param {number} y  — baseline of first line
 * @param {number} maxWidth
 * @param {number} lineHeight
 * @param {number} [maxLines=3]
 * @returns {number} — Y after last line
 */
function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 3) {
  if (!text) return y
  const chars = String(text).split('')
  let line = ''
  let lineCount = 0
  let curY = y

  for (let i = 0; i < chars.length; i++) {
    const testLine  = line + chars[i]
    const measured  = ctx.measureText(testLine).width
    if (measured > maxWidth && line.length > 0) {
      lineCount++
      if (lineCount >= maxLines) {
        // Add ellipsis on last allowed line
        let truncated = line
        while (ctx.measureText(truncated + '…').width > maxWidth && truncated.length > 0) {
          truncated = truncated.slice(0, -1)
        }
        ctx.fillText(truncated + '…', x, curY)
        return curY + lineHeight
      }
      ctx.fillText(line, x, curY)
      curY += lineHeight
      line = chars[i]
    } else {
      line = testLine
    }
  }
  if (line) ctx.fillText(line, x, curY)
  return curY + lineHeight
}

/** Gradient background fill */
function drawGradientBg(ctx, width, height, color1, color2, angle = 160) {
  const rad    = (angle * Math.PI) / 180
  const x1     = width  / 2 - Math.cos(rad) * width  / 2
  const y1     = height / 2 - Math.sin(rad) * height / 2
  const x2     = width  / 2 + Math.cos(rad) * width  / 2
  const y2     = height / 2 + Math.sin(rad) * height / 2
  const grad   = ctx.createLinearGradient(x1, y1, x2, y2)
  grad.addColorStop(0, color1)
  grad.addColorStop(1, color2)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, width, height)
}

/** Pill / badge filled rect with centered text */
function drawPill(ctx, cx, y, text, bgColor, fgColor, fontSize, padding = 10) {
  ctx.font = `${fontSize}px -apple-system, PingFang SC, sans-serif`
  const tw  = ctx.measureText(text).width
  const pw  = tw + padding * 2
  const ph  = fontSize * 1.5
  const rx  = cx - pw / 2
  roundRect(ctx, rx, y - ph * 0.7, pw, ph, ph / 2, bgColor)
  ctx.fillStyle = fgColor
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, cx, y - ph * 0.7 + ph / 2)
}

/** Horizontal rule */
function drawRule(ctx, x, y, w, color, thickness = 1) {
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x + w, y)
  ctx.strokeStyle = color
  ctx.lineWidth   = thickness
  ctx.stroke()
}

// ─── Template renderers ──────────────────────────────────────────────────────

/**
 * SIMPLE template: clean layout, product name, price, tag badge
 */
function renderSimple(ctx, width, height, items, opts = {}) {
  const p    = PALETTES.simple
  const cx   = width / 2
  const item = items[0] || {}

  // Background
  drawGradientBg(ctx, width, height, p.bg1, p.bg2)

  // Decorative circle — top right
  ctx.beginPath()
  ctx.arc(width - 40, -20, 80, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(22,119,255,0.07)'
  ctx.fill()

  // Decorative circle — bottom left
  ctx.beginPath()
  ctx.arc(30, height + 20, 70, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(22,119,255,0.05)'
  ctx.fill()

  let y = 60

  // Tag badge
  const tag = (item.tags || [])[0]
  if (tag) {
    drawPill(ctx, cx, y + 12, tag, p.badge, p.badgeFg, 13, 12)
    y += 44
  } else {
    y += 20
  }

  // Product name
  ctx.fillStyle   = p.title
  ctx.font        = `bold ${Math.min(28, width * 0.07)}px -apple-system, PingFang SC, sans-serif`
  ctx.textAlign   = 'center'
  ctx.textBaseline = 'top'
  y = wrapText(ctx, item.name || '商品名称', cx - width * 0.38, y, width * 0.76, 38, 2) + 12

  // Price
  ctx.fillStyle   = p.price
  ctx.font        = `900 ${Math.min(52, width * 0.13)}px -apple-system, PingFang SC, sans-serif`
  ctx.textAlign   = 'center'
  ctx.fillText(`¥${item.price || '0.00'}`, cx, y)
  y += Math.min(52, width * 0.13) + 16

  // Subtitle
  ctx.fillStyle   = p.sub
  ctx.font        = `${14}px -apple-system, PingFang SC, sans-serif`
  ctx.textAlign   = 'center'
  ctx.fillText('品质优选 · 放心购买', cx, y)
  y += 32

  // Custom fields (up to 2)
  const cfSimple = item.custom_fields || []
  if (cfSimple.length) {
    for (const field of cfSimple.slice(0, 2)) {
      if (!field.key && !field.value) continue
      ctx.fillStyle    = p.sub
      ctx.font         = `12px -apple-system, PingFang SC, sans-serif`
      ctx.textAlign    = 'center'
      ctx.textBaseline = 'top'
      ctx.fillText(`${field.key || ''}：${field.value || ''}`, cx, y)
      y += 22
    }
    y += 6
  }

  // Multi-item list (items 2–4)
  if (items.length > 1) {
    drawRule(ctx, 32, y, width - 64, '#d9e8fc', 1)
    y += 16
    for (const extra of items.slice(1, 4)) {
      ctx.fillStyle   = '#333'
      ctx.font        = `${13}px -apple-system, PingFang SC, sans-serif`
      ctx.textAlign   = 'left'
      ctx.textBaseline = 'top'
      ctx.fillText(extra.name || '', 40, y)
      ctx.fillStyle   = p.price
      ctx.textAlign   = 'right'
      ctx.fillText(`¥${extra.price || '0'}`, width - 40, y)
      y += 28
    }
  }

  // Bottom watermark
  const wmText = opts?.shopInfo?.shopName || 'AI素材管家'
  const contactText = opts?.shopInfo?.contactInfo || ''
  ctx.fillStyle   = 'rgba(100,120,160,0.35)'
  ctx.font        = `${11}px -apple-system, PingFang SC, sans-serif`
  ctx.textAlign   = 'center'
  ctx.textBaseline = 'bottom'
  ctx.fillText(contactText ? `${wmText} · ${contactText}` : wmText, cx, height - 16)
}

/**
 * PROMO template: bold "限时特惠" header, large price, CTA button
 */
function renderPromo(ctx, width, height, items, opts = {}) {
  const p    = PALETTES.promo
  const cx   = width / 2
  const item = items[0] || {}

  // Gradient background
  drawGradientBg(ctx, width, height, p.bg1, p.bg2)

  // Top accent band
  const bandH = 80
  const grad  = ctx.createLinearGradient(0, 0, width, 0)
  grad.addColorStop(0, '#e4393c')
  grad.addColorStop(1, '#ff6b35')
  roundRect(ctx, 0, 0, width, bandH, 0, grad)

  // "限时特惠" label inside band
  ctx.fillStyle    = '#ffffff'
  ctx.font         = `bold 22px -apple-system, PingFang SC, sans-serif`
  ctx.textAlign    = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('限时特惠', cx, bandH / 2)

  let y = bandH + 32

  // Product name
  ctx.fillStyle    = p.title
  ctx.font         = `bold ${Math.min(26, width * 0.065)}px -apple-system, PingFang SC, sans-serif`
  ctx.textAlign    = 'center'
  ctx.textBaseline = 'top'
  y = wrapText(ctx, item.name || '商品名称', cx - width * 0.38, y, width * 0.76, 36, 2) + 16

  // Large price
  ctx.fillStyle    = p.price
  ctx.textAlign    = 'center'
  ctx.textBaseline = 'alphabetic'

  // Currency symbol smaller
  ctx.font = `700 22px -apple-system, PingFang SC, sans-serif`
  const priceText  = String(item.price || '0.00')
  const priceLarge = Math.min(64, width * 0.16)
  const symbolW    = ctx.measureText('¥').width
  ctx.font         = `900 ${priceLarge}px -apple-system, PingFang SC, sans-serif`
  const priceW     = ctx.measureText(priceText).width
  const totalW     = symbolW + 4 + priceW
  const priceX     = cx - totalW / 2

  ctx.font         = `700 22px -apple-system, PingFang SC, sans-serif`
  ctx.fillText('¥', priceX, y + priceLarge * 0.82)
  ctx.font         = `900 ${priceLarge}px -apple-system, PingFang SC, sans-serif`
  ctx.fillText(priceText, priceX + symbolW + 4, y + priceLarge)
  y += priceLarge + 20

  // Tags row
  const tags = item.tags || []
  if (tags.length) {
    let tagX = cx - (tags.slice(0, 3).reduce((acc, t) => {
      ctx.font = `12px -apple-system, PingFang SC, sans-serif`
      return acc + ctx.measureText(t).width + 32
    }, 0)) / 2
    for (const tag of tags.slice(0, 3)) {
      ctx.font = `12px -apple-system, PingFang SC, sans-serif`
      const tw  = ctx.measureText(tag).width
      const ph  = 22
      const pw  = tw + 24
      roundRect(ctx, tagX, y, pw, ph, ph / 2, 'rgba(255,255,255,0.72)')
      ctx.fillStyle    = '#333'
      ctx.textAlign    = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillText(tag, tagX + 12, y + ph / 2)
      tagX += pw + 10
    }
    y += 36
  }

  // Custom fields (up to 2)
  const cfPromo = item.custom_fields || []
  if (cfPromo.length) {
    for (const field of cfPromo.slice(0, 2)) {
      if (!field.key && !field.value) continue
      ctx.fillStyle    = 'rgba(30,30,30,0.75)'
      ctx.font         = `12px -apple-system, PingFang SC, sans-serif`
      ctx.textAlign    = 'center'
      ctx.textBaseline = 'top'
      ctx.fillText(`${field.key || ''}：${field.value || ''}`, cx, y)
      y += 22
    }
    y += 4
  }

  y += 12
  // Multi-item sub-list
  if (items.length > 1) {
    drawRule(ctx, 32, y, width - 64, 'rgba(255,255,255,0.4)', 1)
    y += 14
    for (const extra of items.slice(1, 4)) {
      ctx.fillStyle    = 'rgba(30,30,30,0.85)'
      ctx.font         = `13px -apple-system, PingFang SC, sans-serif`
      ctx.textAlign    = 'left'
      ctx.textBaseline = 'top'
      ctx.fillText(extra.name || '', 40, y)
      ctx.fillStyle    = p.price
      ctx.textAlign    = 'right'
      ctx.fillText(`¥${extra.price || '0'}`, width - 40, y)
      y += 26
    }
    y += 6
  }

  // CTA button
  const ctaY  = Math.max(y + 12, height - 80)
  const ctaW  = 180
  const ctaH  = 44
  const ctaX  = cx - ctaW / 2
  const ctaGrad = ctx.createLinearGradient(ctaX, ctaY, ctaX + ctaW, ctaY)
  ctaGrad.addColorStop(0, '#e4393c')
  ctaGrad.addColorStop(1, '#ff6b35')
  roundRect(ctx, ctaX, ctaY, ctaW, ctaH, ctaH / 2, ctaGrad)
  ctx.fillStyle    = '#ffffff'
  ctx.font         = `bold 16px -apple-system, PingFang SC, sans-serif`
  ctx.textAlign    = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('立即抢购', cx, ctaY + ctaH / 2)

  // Watermark
  const wmTextPromo = opts?.shopInfo?.shopName || 'AI素材管家'
  const contactPromo = opts?.shopInfo?.contactInfo || ''
  ctx.fillStyle    = 'rgba(100,60,40,0.3)'
  ctx.font         = `11px -apple-system, PingFang SC, sans-serif`
  ctx.textAlign    = 'center'
  ctx.textBaseline = 'bottom'
  ctx.fillText(contactPromo ? `${wmTextPromo} · ${contactPromo}` : wmTextPromo, cx, height - 12)
}

/**
 * DETAIL template: full product info grid, multiple fields, professional layout
 */
function renderDetail(ctx, width, height, items, opts = {}) {
  const p    = PALETTES.detail
  const cx   = width / 2
  const item = items[0] || {}

  // Background
  drawGradientBg(ctx, width, height, p.bg1, p.bg2)

  // Header card
  const cardPad = 20
  roundRect(ctx, cardPad, 16, width - cardPad * 2, 52, 10, 'rgba(255,255,255,0.85)')

  ctx.fillStyle    = p.accent
  ctx.font         = `bold 14px -apple-system, PingFang SC, sans-serif`
  ctx.textAlign    = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('商品详情', cx, 16 + 26)

  let y = 84

  // Blue divider
  drawRule(ctx, 40, y, width - 80, p.divider, 2)
  y += 16

  // Product name
  ctx.fillStyle    = p.title
  ctx.font         = `bold ${Math.min(24, width * 0.06)}px -apple-system, PingFang SC, sans-serif`
  ctx.textAlign    = 'center'
  ctx.textBaseline = 'top'
  y = wrapText(ctx, item.name || '商品名称', cx - width * 0.38, y, width * 0.76, 34, 2) + 10

  // Price row
  ctx.fillStyle    = p.price
  ctx.font         = `bold ${Math.min(28, width * 0.07)}px -apple-system, PingFang SC, sans-serif`
  ctx.textAlign    = 'center'
  ctx.fillText(`售价：¥${item.price || '0.00'}`, cx, y)
  y += Math.min(28, width * 0.07) + 16

  // Tags section
  const tags = item.tags || []
  if (tags.length) {
    ctx.fillStyle    = '#888'
    ctx.font         = `12px -apple-system, PingFang SC, sans-serif`
    ctx.textAlign    = 'left'
    ctx.textBaseline = 'top'
    ctx.fillText('分类标签', 40, y)
    y += 22

    let tagX = 40
    for (const tag of tags.slice(0, 4)) {
      ctx.font = `11px -apple-system, PingFang SC, sans-serif`
      const tw  = ctx.measureText(tag).width
      const ph  = 20
      const pw  = tw + 20
      if (tagX + pw > width - 40) { tagX = 40; y += 28 }
      roundRect(ctx, tagX, y, pw, ph, ph / 2, p.badge)
      ctx.fillStyle    = p.badgeFg
      ctx.textAlign    = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillText(tag, tagX + 10, y + ph / 2)
      tagX += pw + 8
    }
    y += 32
  }

  // Stock
  if (item.stock != null) {
    ctx.fillStyle    = '#595959'
    ctx.font         = `13px -apple-system, PingFang SC, sans-serif`
    ctx.textAlign    = 'left'
    ctx.textBaseline = 'top'
    ctx.fillText(`库存：${item.stock}`, 40, y)
    y += 28
  }

  // Custom fields (up to 3)
  const cf = item.custom_fields || []
  if (cf.length) {
    for (const field of cf.slice(0, 3)) {
      ctx.fillStyle    = '#595959'
      ctx.font         = `12px -apple-system, PingFang SC, sans-serif`
      ctx.textAlign    = 'left'
      ctx.textBaseline = 'top'
      ctx.fillText(`${field.key || ''}：${field.value || ''}`, 40, y)
      y += 24
    }
    y += 4
  }

  // Multi-item section
  if (items.length > 1) {
    drawRule(ctx, 32, y, width - 64, '#c5d4ee', 1)
    y += 14

    ctx.fillStyle    = '#888'
    ctx.font         = `bold 12px -apple-system, PingFang SC, sans-serif`
    ctx.textAlign    = 'left'
    ctx.textBaseline = 'top'
    ctx.fillText('更多商品', 40, y)
    y += 22

    for (const extra of items.slice(1, 5)) {
      // Row bg
      roundRect(ctx, 36, y - 4, width - 72, 28, 6, 'rgba(255,255,255,0.7)')
      ctx.fillStyle    = '#333'
      ctx.font         = `13px -apple-system, PingFang SC, sans-serif`
      ctx.textAlign    = 'left'
      ctx.textBaseline = 'top'
      // Truncate name to fit
      let name = extra.name || ''
      ctx.font = `13px -apple-system, PingFang SC, sans-serif`
      while (ctx.measureText(name).width > width - 140 && name.length > 0) {
        name = name.slice(0, -1)
      }
      if (name !== extra.name) name += '…'
      ctx.fillText(name, 48, y + 4)
      ctx.fillStyle    = p.price
      ctx.textAlign    = 'right'
      ctx.fillText(`¥${extra.price || '0'}`, width - 48, y + 4)
      y += 34
    }
  }

  // Bottom watermark
  const wmTextDetail = opts?.shopInfo?.shopName || 'AI素材管家'
  const contactDetail = opts?.shopInfo?.contactInfo || ''
  ctx.fillStyle    = 'rgba(60,90,160,0.3)'
  ctx.font         = `11px -apple-system, PingFang SC, sans-serif`
  ctx.textAlign    = 'center'
  ctx.textBaseline = 'bottom'
  ctx.fillText(contactDetail ? `${wmTextDetail} · ${contactDetail}` : wmTextDetail, cx, height - 12)
}

// ─── Public API ──────────────────────────────────────────────────────────────

/**
 * Render poster onto the canvas.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} width   — logical CSS pixels
 * @param {number} height  — logical CSS pixels
 * @param {'simple'|'promo'|'detail'} templateId
 * @param {Array}  items   — array of material items
 * @param {object} [shopInfo] — { shopName, contactInfo }
 */
export function renderPoster(ctx, width, height, templateId, items, shopInfo = {}) {
  // Clear
  ctx.clearRect(0, 0, width, height)

  const opts = { shopInfo }
  switch (templateId) {
    case 'promo':  renderPromo(ctx,  width, height, items, opts); break
    case 'detail': renderDetail(ctx, width, height, items, opts); break
    default:       renderSimple(ctx, width, height, items, opts); break
  }
}

/**
 * Export canvas to a temp file path.
 * @param {string} canvasId
 * @param {object} canvas      — wx Canvas node
 * @param {object} instance    — Vue component instance
 * @returns {Promise<string>}  — temp file path
 */
export function exportCanvasToFile(canvasId, canvas, instance) {
  return new Promise((resolve, reject) => {
    uni.canvasToTempFilePath(
      {
        canvasId,
        canvas,          // Canvas 2D node object (wx specific)
        fileType:  'png',
        quality:   1,
        success: (res) => resolve(res.tempFilePath),
        fail:    (err) => reject(new Error(`canvasToTempFilePath failed: ${JSON.stringify(err)}`)),
      },
      instance?.proxy ?? instance
    )
  })
}

/**
 * Save temp file to Photos Album.
 * @param {string} filePath
 * @returns {Promise<void>}
 */
export function saveToAlbum(filePath) {
  return new Promise((resolve, reject) => {
    uni.saveImageToPhotosAlbum({
      filePath,
      success: () => resolve(),
      fail:    (err) => reject(new Error(`saveImageToPhotosAlbum failed: ${JSON.stringify(err)}`)),
    })
  })
}
