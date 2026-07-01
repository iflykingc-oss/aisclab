import * as XLSX from 'xlsx';

/**
 * Export data to Excel file
 * @param {Array} data - Array of objects to export
 * @param {String} filename - Output filename (without extension)
 * @param {String} sheetName - Sheet name (default: 'Sheet1')
 */
export function exportToExcel(data, filename = 'export', sheetName = 'Sheet1') {
  if (!data || data.length === 0) {
    throw new Error('No data to export');
  }

  // Create worksheet
  const ws = XLSX.utils.json_to_sheet(data);

  // Auto-width columns
  const colWidths = {};
  Object.keys(data[0]).forEach(key => {
    colWidths[key] = key.length;
    data.forEach(row => {
      const val = row[key] ? String(row[key]) : '';
      colWidths[key] = Math.max(colWidths[key], val.length);
    });
  });

  ws['!cols'] = Object.keys(colWidths).map(key => ({
    wch: Math.min(colWidths[key] + 2, 50) // Max 50 chars
  }));

  // Create workbook
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);

  // Generate and download
  XLSX.writeFile(wb, filename + '.xlsx');
}

/**
 * Export multiple sheets to Excel
 * @param {Array} sheets - Array of { name, data } objects
 * @param {String} filename - Output filename
 */
export function exportMultiSheetExcel(sheets, filename = 'export') {
  if (!sheets || sheets.length === 0) {
    throw new Error('No sheets to export');
  }

  const wb = XLSX.utils.book_new();

  sheets.forEach(sheet => {
    if (sheet.data && sheet.data.length > 0) {
      const ws = XLSX.utils.json_to_sheet(sheet.data);
      XLSX.utils.book_append_sheet(wb, ws, sheet.name);
    }
  });

  XLSX.writeFile(wb, filename + '.xlsx');
}

/**
 * Format dashboard data for export
 */
export function formatDashboardForExport(stats) {
  const rows = [];

  if (stats.materials) {
    rows.push({ category: '素材统计', item: '总素材数', value: stats.materials.total || 0 });
    rows.push({ category: '素材统计', item: '已审核', value: stats.materials.approved || 0 });
    rows.push({ category: '素材统计', item: '待审核', value: stats.materials.pending || 0 });
  }

  if (stats.users) {
    rows.push({ category: '用户统计', item: '总用户数', value: stats.users.total || 0 });
    rows.push({ category: '用户统计', item: '活跃用户', value: stats.users.active || 0 });
  }

  if (stats.quota) {
    rows.push({ category: '配额统计', item: '总配额', value: stats.quota.total || 0 });
    rows.push({ category: '配额统计', item: '已使用', value: stats.quota.used || 0 });
    rows.push({ category: '配额统计', item: '剩余', value: stats.quota.remaining || 0 });
  }

  return rows;
}
