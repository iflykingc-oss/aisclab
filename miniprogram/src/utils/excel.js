/**
 * excel.js (Phase 4 Enhanced) — 增强报表导出 + 导入
 * 支持：库存清单 / 报价单 / 成本分析表 / 筛选导出 / Excel 导入入库
 */

import * as XLSX from 'xlsx'
import { addMaterialBatch } from '@/utils/cloud.js'

// ─── Column maps ──────────────────────────────────────────────────────────────

const HEADERS_INVENTORY = {
  name:          '商品名称',
  price:         '价格',
  stock:         '库存',
  expiry_date:   '效期',
  status:        '状态',
  tags:          '分类标签',
  custom_fields: '自定义属性(JSON)',
  createdAt:     '创建时间',
}

const HEADERS_QUOTE = {
  index:  '序号',
  name:   '商品名称',
  spec:   '规格/重量',
  price:  '单价(元)',
  remark: '备注',
}

const HEADERS_COST = {
  name:       '商品名称',
  price:      '售价',
  cost:       '预估成本',
  profit:     '预估毛利',
  margin_pct: '毛利率(%)',
  tags:       '分类标签',
}

const STATUS_MAP = {
  active:   '在售',
  pending:  '待上架',
  archived: '已停售',
}

// ─── Expiry helper ────────────────────────────────────────────────────────────

function _extractExpiry(item) {
  const EXPIRY_KEYS = ['expiry_date', 'expire_date', '到期日', '效期', '有效期', '保质期']
  const field = (item.custom_fields || []).find(f => EXPIRY_KEYS.includes(f.key))
  return field?.value || ''
}

// ─── Export dispatcher ────────────────────────────────────────────────────────

/**
 * 选择报表类型并导出
 * @param {Array} records - 素材列表
 * @param {Object} [opts]
 * @param {number} [opts.costRatePct=40]
 */
export async function exportReport(records, opts = {}) {
  if (!records || records.length === 0) {
    uni.showToast({ title: '没有数据可导出', icon: 'none' })
    return
  }

  return new Promise((resolve) => {
    uni.showActionSheet({
      itemList: ['📦 库存清单', '💬 报价单', '📊 成本分析表', '🔍 筛选导出'],
      success: async (res) => {
        try {
          if (res.tapIndex === 0) {
            await exportInventory(records)
          } else if (res.tapIndex === 1) {
            await exportQuote(records)
          } else if (res.tapIndex === 2) {
            await exportCostAnalysis(records, opts.costRatePct || 40)
          } else if (res.tapIndex === 3) {
            await exportFiltered(records)
          }
          resolve(true)
        } catch (e) {
          console.error('[excel] exportReport error:', e)
          uni.showToast({ title: '导出失败', icon: 'none' })
          resolve(false)
        }
      },
      fail: () => resolve(false),
    })
  })
}

// ─── 库存清单 ─────────────────────────────────────────────────────────────────

export async function exportInventory(records, filename = '库存清单') {
  if (!records || records.length === 0) {
    uni.showToast({ title: '没有数据可导出', icon: 'none' })
    return
  }

  const rows = records.map(item => ({
    [HEADERS_INVENTORY.name]:          item.name  || '',
    [HEADERS_INVENTORY.price]:         item.price != null ? Number(item.price) : '',
    [HEADERS_INVENTORY.stock]:         item.stock != null ? Number(item.stock) : '',
    [HEADERS_INVENTORY.expiry_date]:   _extractExpiry(item),
    [HEADERS_INVENTORY.status]:        STATUS_MAP[item.status] || item.status || '',
    [HEADERS_INVENTORY.tags]:          Array.isArray(item.tags) ? item.tags.join(',') : (item.tags || ''),
    [HEADERS_INVENTORY.custom_fields]: item.custom_fields ? JSON.stringify(item.custom_fields) : '',
    [HEADERS_INVENTORY.createdAt]:     item.createdAt ? new Date(item.createdAt).toLocaleDateString('zh-CN') : '',
  }))

  const wb = XLSX.utils.book_new()
  const ws = XLSX.utils.json_to_sheet(rows)
  ws['!cols'] = [{ wch: 24 }, { wch: 10 }, { wch: 10 }, { wch: 14 }, { wch: 10 }, { wch: 20 }, { wch: 40 }, { wch: 14 }]
  XLSX.utils.book_append_sheet(wb, ws, '库存清单')

  await _buildAndOpen(wb, filename)
}

// ─── 筛选导出 ─────────────────────────────────────────────────────────────────

/**
 * 按条件筛选后导出
 * @param {Array} records - 全量素材列表
 * @param {Object} [filterOpts]
 * @param {string[]} [filterOpts.categories]    - 按标签/分类筛选（标签数组包含其中一个）
 * @param {string[]} [filterOpts.statuses]      - 按状态筛选 ('active'|'pending'|'archived')
 * @param {string}   [filterOpts.expiryFrom]    - 效期起始 YYYY-MM-DD
 * @param {string}   [filterOpts.expiryTo]      - 效期截止 YYYY-MM-DD
 * @param {string}   [filterOpts.filename]      - 导出文件名
 */
export async function exportFiltered(records, filterOpts = {}) {
  if (!records || records.length === 0) {
    uni.showToast({ title: '没有数据可导出', icon: 'none' })
    return
  }

  // If no opts provided, show interactive filter picker
  if (Object.keys(filterOpts).length === 0) {
    await _showFilterPicker(records)
    return
  }

  let filtered = [...records]

  // Filter by categories (tags)
  if (filterOpts.categories && filterOpts.categories.length > 0) {
    filtered = filtered.filter(item =>
      (item.tags || []).some(t => filterOpts.categories.includes(t))
    )
  }

  // Filter by statuses
  if (filterOpts.statuses && filterOpts.statuses.length > 0) {
    filtered = filtered.filter(item => filterOpts.statuses.includes(item.status || 'pending'))
  }

  // Filter by expiry range
  if (filterOpts.expiryFrom || filterOpts.expiryTo) {
    const from = filterOpts.expiryFrom ? new Date(filterOpts.expiryFrom).getTime() : 0
    const to   = filterOpts.expiryTo   ? new Date(filterOpts.expiryTo).getTime()   : Infinity
    filtered = filtered.filter(item => {
      const exp = _extractExpiry(item)
      if (!exp) return false
      const t = new Date(exp.replace(/\//g, '-')).getTime()
      return !isNaN(t) && t >= from && t <= to
    })
  }

  if (filtered.length === 0) {
    uni.showToast({ title: '筛选结果为空', icon: 'none' })
    return
  }

  await exportInventory(filtered, filterOpts.filename || '筛选导出')
}

async function _showFilterPicker(records) {
  // Collect all unique tags
  const tagSet = new Set()
  records.forEach(item => (item.tags || []).forEach(t => tagSet.add(t)))
  const allTags = [...tagSet]

  return new Promise((resolve) => {
    uni.showActionSheet({
      itemList: [
        '📂 按状态导出（在售）',
        '📂 按状态导出（待上架）',
        '⏰ 导出临期商品（≤30天）',
        '🔴 导出已过期商品',
        `🏷️ 全部分类导出（共 ${allTags.length} 类）`,
      ],
      success: async (res) => {
        const now = Date.now()
        if (res.tapIndex === 0) {
          await exportFiltered(records, { statuses: ['active'], filename: '在售商品' })
        } else if (res.tapIndex === 1) {
          await exportFiltered(records, { statuses: ['pending'], filename: '待上架商品' })
        } else if (res.tapIndex === 2) {
          const in30days = new Date(now + 30 * 86400000).toISOString().slice(0, 10)
          await exportFiltered(records, { expiryFrom: new Date(now).toISOString().slice(0, 10), expiryTo: in30days, filename: '临期商品' })
        } else if (res.tapIndex === 3) {
          const today = new Date(now).toISOString().slice(0, 10)
          await exportFiltered(records, { expiryTo: today, filename: '过期商品' })
        } else if (res.tapIndex === 4) {
          await exportInventory(records, '全部商品')
        }
        resolve(true)
      },
      fail: () => resolve(false),
    })
  })
}

// ─── 报价单 ───────────────────────────────────────────────────────────────────

export async function exportQuote(records, filename = '报价单') {
  if (!records || records.length === 0) {
    uni.showToast({ title: '没有数据可导出', icon: 'none' })
    return
  }

  const shopName = uni.getStorageSync('shop_name') || '我的店铺'
  const contactInfo = uni.getStorageSync('contact_info') || ''
  const today = new Date().toLocaleDateString('zh-CN')

  const headerRows = [
    { [HEADERS_QUOTE.index]: '报价单', [HEADERS_QUOTE.name]: shopName, [HEADERS_QUOTE.spec]: '', [HEADERS_QUOTE.price]: '', [HEADERS_QUOTE.remark]: today },
    { [HEADERS_QUOTE.index]: '联系方式', [HEADERS_QUOTE.name]: contactInfo },
    {},
  ]

  const itemRows = records.map((item, idx) => {
    const spec = (item.custom_fields || [])
      .filter(f => ['规格', '重量', '单位', '包装'].includes(f.key))
      .map(f => f.value).join(' ')
    return {
      [HEADERS_QUOTE.index]:  idx + 1,
      [HEADERS_QUOTE.name]:   item.name  || '',
      [HEADERS_QUOTE.spec]:   spec || '',
      [HEADERS_QUOTE.price]:  item.price != null ? Number(item.price) : '',
      [HEADERS_QUOTE.remark]: Array.isArray(item.tags) ? item.tags.join('/') : '',
    }
  })

  const wb = XLSX.utils.book_new()
  const ws = XLSX.utils.json_to_sheet([...headerRows, ...itemRows])
  ws['!cols'] = [{ wch: 8 }, { wch: 28 }, { wch: 16 }, { wch: 12 }, { wch: 20 }]
  XLSX.utils.book_append_sheet(wb, ws, '报价单')

  await _buildAndOpen(wb, filename)
}

// ─── 成本分析表 ───────────────────────────────────────────────────────────────

export async function exportCostAnalysis(records, costRatePct = 40, filename = '成本分析表') {
  if (!records || records.length === 0) {
    uni.showToast({ title: '没有数据可导出', icon: 'none' })
    return
  }

  const rate = Math.min(Math.max(costRatePct, 0), 100) / 100

  const rows = records.map(item => {
    const price  = item.price != null ? Number(item.price) : 0
    const cost   = +(price * rate).toFixed(2)
    const profit = +(price - cost).toFixed(2)
    const pct    = price > 0 ? +((1 - rate) * 100).toFixed(1) : 0
    return {
      [HEADERS_COST.name]:       item.name  || '',
      [HEADERS_COST.price]:      price,
      [HEADERS_COST.cost]:       cost,
      [HEADERS_COST.profit]:     profit,
      [HEADERS_COST.margin_pct]: pct,
      [HEADERS_COST.tags]:       Array.isArray(item.tags) ? item.tags.join(',') : '',
    }
  })

  const totalPrice  = records.reduce((s, m) => s + Number(m.price || 0), 0)
  const totalCost   = +(totalPrice * rate).toFixed(2)
  const totalProfit = +(totalPrice - totalCost).toFixed(2)
  rows.push({
    [HEADERS_COST.name]:       '【合计】',
    [HEADERS_COST.price]:      +totalPrice.toFixed(2),
    [HEADERS_COST.cost]:       totalCost,
    [HEADERS_COST.profit]:     totalProfit,
    [HEADERS_COST.margin_pct]: totalPrice > 0 ? +((1 - rate) * 100).toFixed(1) : 0,
    [HEADERS_COST.tags]:       `成本率 ${costRatePct}%`,
  })

  const wb = XLSX.utils.book_new()
  const ws = XLSX.utils.json_to_sheet(rows)
  ws['!cols'] = [{ wch: 24 }, { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 20 }]
  XLSX.utils.book_append_sheet(wb, ws, '成本分析')

  await _buildAndOpen(wb, filename)
}

// ─── Legacy export (backward compat) ─────────────────────────────────────────

export async function exportToExcel(records, filename = '素材库导出') {
  return exportInventory(records, filename)
}

// ─── Import ──────────────────────────────────────────────────────────────────

/**
 * 从 Excel 文件导入商品并批量入库
 * @param {Function} [onProgress] - 进度回调 (done, total) => void
 * @returns {Promise<{success: number, fail: number}|null>}
 */
export async function importFromExcel(onProgress) {
  const rawData = await _pickAndParseExcel()
  if (!rawData || rawData.length === 0) return null

  uni.showLoading({ title: `正在入库 ${rawData.length} 条...`, mask: true })
  try {
    const result = await addMaterialBatch(rawData, onProgress)
    uni.hideLoading()
    uni.showToast({
      title: `入库成功 ${result.success} 条${result.fail > 0 ? `，失败 ${result.fail} 条` : ''}`,
      icon: result.fail === 0 ? 'success' : 'none',
      duration: 2500,
    })
    uni.$emit('material_updated')
    return result
  } catch (e) {
    uni.hideLoading()
    console.error('[excel] importFromExcel batch error:', e)
    uni.showToast({ title: '入库失败', icon: 'none' })
    return null
  }
}

/** 仅解析文件，不入库（供调用方预览） */
export async function parseExcelPreview() {
  return _pickAndParseExcel()
}

function _pickAndParseExcel() {
  return new Promise((resolve) => {
    if (typeof uni.chooseMessageFile !== 'function') {
      uni.showToast({ title: '当前环境不支持文件选择', icon: 'none' })
      resolve(null)
      return
    }

    uni.chooseMessageFile({
      count: 1,
      type: 'file',
      extension: ['xlsx', 'xls', 'csv'],
      success(res) {
        const file = res.tempFiles?.[0]
        if (!file) { resolve(null); return }
        const fs = wx.getFileSystemManager()
        fs.readFile({
          filePath: file.path,
          success(readRes) {
            try {
              const data = new Uint8Array(readRes.data)
              const wb   = XLSX.read(data, { type: 'array' })
              const ws   = wb.Sheets[wb.SheetNames[0]]
              const json = XLSX.utils.sheet_to_json(ws, { defval: '' })
              const materials = json.map(_rowToMaterial).filter(Boolean)
              resolve(materials)
            } catch (e) {
              console.error('[excel] 解析失败:', e)
              uni.showToast({ title: '文件格式错误', icon: 'none' })
              resolve(null)
            }
          },
          fail(err) {
            console.error('[excel] 读取失败:', err)
            uni.showToast({ title: '文件读取失败', icon: 'none' })
            resolve(null)
          }
        })
      },
      fail(err) {
        if (err?.errMsg?.includes('cancel')) { resolve(null); return }
        uni.showToast({ title: '选择文件失败', icon: 'none' })
        resolve(null)
      }
    })
  })
}

// ─── Internal helpers ─────────────────────────────────────────────────────────

function _rowToMaterial(row) {
  if (!row) return null
  const name       = row[HEADERS_INVENTORY.name]        || row['name']        || ''
  const price      = row[HEADERS_INVENTORY.price]       ?? row['price']       ?? ''
  const stock      = row[HEADERS_INVENTORY.stock]       ?? row['stock']       ?? ''
  const expiryRaw  = row[HEADERS_INVENTORY.expiry_date] || row['expiry_date'] || ''
  const statusRaw  = row[HEADERS_INVENTORY.status]      || row['status']      || ''
  const rawTags    = row[HEADERS_INVENTORY.tags]        || row['tags']        || ''
  const rawCustom  = row[HEADERS_INVENTORY.custom_fields] || row['custom_fields'] || ''

  if (!name.toString().trim()) return null

  let tags = []
  if (rawTags) tags = rawTags.toString().split(/[,，]/).map(t => t.trim()).filter(Boolean)

  let custom_fields = []
  if (rawCustom) {
    try { custom_fields = JSON.parse(rawCustom) } catch (_) { custom_fields = [] }
  }
  if (expiryRaw) {
    const hasExpiry = custom_fields.some(f => ['expiry_date', 'expire_date', '效期', '到期日', '有效期'].includes(f.key))
    if (!hasExpiry) custom_fields.push({ key: 'expiry_date', value: expiryRaw.toString() })
  }

  // Reverse-map status
  const STATUS_REVERSE = { '在售': 'active', '待上架': 'pending', '已停售': 'archived' }
  const status = STATUS_REVERSE[statusRaw] || statusRaw || 'pending'

  return {
    name: name.toString().trim(),
    price: price !== '' ? Number(price) : 0,
    stock: stock !== '' ? Number(stock) : 0,
    tags,
    custom_fields,
    status,
    relations: { pairing: [], substitutes: [], recipes: [] },
    createdAt: Date.now(),
  }
}

async function _buildAndOpen(wb, filename) {
  const u8 = XLSX.write(wb, { type: 'array', bookType: 'xlsx' })
  const filePath = await _writeToUserDataPath(u8, `${filename}.xlsx`)
  if (filePath) _openOrShareFile(filePath, `${filename}.xlsx`)
}

async function _writeToUserDataPath(u8, filename) {
  const wxEnv = (typeof wx !== 'undefined' && wx.env) ? wx.env : null
  const baseDir = wxEnv?.USER_DATA_PATH || (uni.env && uni.env.USER_DATA_PATH) || ''
  if (!baseDir) {
    uni.showToast({ title: '无法获取文件系统路径', icon: 'none' })
    return null
  }
  const filePath = `${baseDir}/${filename}`
  return new Promise((resolve) => {
    const fs = wx.getFileSystemManager()
    fs.writeFile({
      filePath,
      data: u8.buffer,
      encoding: 'binary',
      success() { resolve(filePath) },
      fail(err) {
        console.error('[excel] writeFile 失败:', err)
        uni.showToast({ title: '写入文件失败', icon: 'none' })
        resolve(null)
      }
    })
  })
}

function _openOrShareFile(filePath, displayName) {
  uni.openDocument({
    filePath,
    fileType: 'xlsx',
    showMenu: true,
    success() {},
    fail(err) {
      console.warn('[excel] openDocument 失败，尝试 shareFileMessage:', err)
      if (typeof wx !== 'undefined' && typeof wx.shareFileMessage === 'function') {
        wx.shareFileMessage({
          filePath,
          fileName: displayName,
          fail(shareErr) {
            console.error('[excel] shareFileMessage 失败:', shareErr)
            uni.showToast({ title: `文件已保存: ${filePath}`, icon: 'none', duration: 4000 })
          }
        })
      } else {
        uni.showToast({ title: `文件已保存: ${filePath}`, icon: 'none', duration: 4000 })
      }
    }
  })
}

/**
 * 导出经营报表为图片（canvas 方案，模拟 PDF）
 * @param {Array} dataList - 数据列表
 * @param {Object} opts - 选项 { title, shopName }
 */
export async function exportAsImage(dataList, opts = {}) {
  const title = opts.title || '经营报表'
  const shopName = opts.shopName || ''
  
  return new Promise((resolve, reject) => {
    const ctx = uni.createCanvasContext('exportCanvas')
    const w = 750
    const rowH = 60
    const headerH = 160
    const footerH = 80
    const maxRows = Math.min(dataList.length, 20)
    const totalH = headerH + maxRows * rowH + footerH
    
    // 背景
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, w, totalH)
    
    // 标题区
    ctx.fillStyle = '#1677ff'
    ctx.fillRect(0, 0, w, 80)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 36px sans-serif'
    ctx.fillText(title, 40, 52)
    
    if (shopName) {
      ctx.fillStyle = '#93c5fd'
      ctx.font = '24px sans-serif'
      ctx.fillText(shopName, 40, 72)
    }
    
    // 日期
    ctx.fillStyle = '#666'
    ctx.font = '22px sans-serif'
    const now = new Date()
    ctx.fillText(`导出: ${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`, 40, 120)
    ctx.fillText(`共 ${dataList.length} 条`, 40, 148)
    
    // 表头
    ctx.fillStyle = '#f0f5ff'
    ctx.fillRect(0, headerH - 30, w, 36)
    ctx.fillStyle = '#333'
    ctx.font = 'bold 24px sans-serif'
    ctx.fillText('品名', 40, headerH - 6)
    ctx.fillText('库存', 320, headerH - 6)
    ctx.fillText('成本', 460, headerH - 6)
    ctx.fillText('售价', 600, headerH - 6)
    
    // 数据行
    ctx.font = '22px sans-serif'
    for (let i = 0; i < maxRows; i++) {
      const item = dataList[i]
      const y = headerH + i * rowH
      if (i % 2 === 0) {
        ctx.fillStyle = '#fafbfc'
        ctx.fillRect(0, y, w, rowH)
      }
      ctx.fillStyle = '#333'
      ctx.fillText((item.name || item.title || '').slice(0, 10), 40, y + 36)
      ctx.fillText(String(item.stock ?? item.quantity ?? '-'), 320, y + 36)
      ctx.fillText('¥' + (item.cost ?? item.costPrice ?? '-'), 460, y + 36)
      ctx.fillText('¥' + (item.price ?? item.sellPrice ?? '-'), 600, y + 36)
    }
    
    if (dataList.length > 20) {
      ctx.fillStyle = '#999'
      ctx.font = '20px sans-serif'
      ctx.fillText(`... 还有 ${dataList.length - 20} 条`, 40, headerH + 20 * rowH + 36)
    }
    
    // 底栏
    const footerY = headerH + maxRows * rowH + 20
    ctx.fillStyle = '#1677ff'
    ctx.fillRect(0, footerY, w, 60)
    ctx.fillStyle = '#fff'
    ctx.font = 'bold 26px sans-serif'
    const totalValue = dataList.reduce((s, i) => s + ((i.price || 0) * (i.stock || 0)), 0)
    ctx.fillText(`库存总值: ¥${totalValue.toFixed(2)}`, 40, footerY + 38)
    
    ctx.draw(false, () => {
      setTimeout(() => {
        uni.canvasToTempFilePath({
          canvasId: 'exportCanvas',
          fileType: 'png',
          quality: 1,
          success: (res) => {
            uni.saveImageToPhotosAlbum({
              filePath: res.tempFilePath,
              success: () => resolve({ success: true }),
              fail: (e) => reject(e),
            })
          },
          fail: (e) => reject(e),
        })
      }, 500)
    })
  })
}
