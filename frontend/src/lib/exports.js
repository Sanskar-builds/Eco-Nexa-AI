const RESOURCE_KEYS = ['Electricity', 'Water', 'Waste'];

function safeText(value) {
  const text = String(value ?? '');
  return /^[\s]*[=+\-@\t\r]/.test(text) ? `'${text}` : text;
}

function xmlEscape(value) {
  return safeText(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function createCsv(rows) {
  if (!rows.length) return '';
  const columns = Object.keys(rows[0]);
  const quote = (value) => {
    const text = typeof value === 'number' ? String(value) : safeText(value);
    return `"${text.replaceAll('"', '""')}"`;
  };
  return `\uFEFF${[columns, ...rows.map((row) => columns.map((column) => row[column] ?? ''))]
    .map((line) => line.map(quote).join(','))
    .join('\r\n')}`;
}

// Excel 2003 SpreadsheetML opens directly in Excel and avoids a runtime dependency.
export function createExcelXml(rows, sheetName = 'Eco-Nexa AI Report') {
  const columns = rows.length ? Object.keys(rows[0]) : [];
  const cell = (value) => {
    const type = typeof value === 'number' && Number.isFinite(value) ? 'Number' : 'String';
    const content = type === 'Number' ? String(value) : xmlEscape(value);
    return `<Cell><Data ss:Type="${type}">${content}</Data></Cell>`;
  };
  const xml = `<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="${xmlEscape(sheetName.slice(0, 31))}"><Table><Row>${columns.map(cell).join('')}</Row>${rows
    .map((row) => `<Row>${columns.map((column) => cell(row[column] ?? '')).join('')}</Row>`)
    .join('')}</Table></Worksheet></Workbook>`;
  return new Blob([xml], { type: 'application/vnd.ms-excel;charset=utf-8' });
}

function pdfText(value) {
  return String(value ?? '')
    .normalize('NFKD')
    .replace(/[^\x20-\x7E]/g, '')
    .replaceAll('\\', '\\\\')
    .replaceAll('(', '\\(')
    .replaceAll(')', '\\)');
}

function addText(ops, text, x, y, size = 10, color = '0.12 0.2 0.16') {
  ops.push(`BT /F1 ${size} Tf ${color} rg 1 0 0 1 ${x} ${y} Tm (${pdfText(text)}) Tj ET`);
}

export function createSummaryPdf({ title, generated, dateRange, department, rows, resource }) {
  const ops = [];
  addText(ops, 'Eco-Nexa AI', 48, 748, 11, '0.18 0.42 0.31');
  addText(ops, title, 48, 718, 20);
  addText(ops, `Generated: ${generated}`, 48, 697, 9, '0.35 0.42 0.38');
  addText(ops, `Period: ${dateRange}    Department: ${department}`, 48, 680, 9, '0.35 0.42 0.38');
  ops.push('0.86 0.9 0.87 RG 48 668 m 564 668 l S');

  const total = (key) => rows.reduce((sum, row) => sum + Number(row[key] || 0), 0);
  const fields = resource === 'Electricity'
    ? [['Consumption (kWh)', 'Consumption_kWh'], ['Baseline (kWh)', 'Baseline_kWh'], ['Estimated cost (INR)', 'Cost_INR']]
    : resource === 'Water'
    ? [['Consumed (L)', 'Consumed_L'], ['Wasted (L)', 'Wasted_L']]
    : resource === 'Waste'
    ? [['Wet (kg)', 'Wet_kg'], ['Dry (kg)', 'Dry_kg'], ['Recyclable (kg)', 'Recyclable_kg']]
    : RESOURCE_KEYS.map((key) => [key, key]);

  addText(ops, 'Resource totals', 48, 645, 12);
  fields.forEach(([label, key], index) => {
    if (resource === 'All resources') {
      const value = rows.filter((row) => row.Resource === key).reduce((sum, row) => sum + Number(row.Value || 0), 0);
      addText(ops, `${label}: ${value.toLocaleString('en-IN', { maximumFractionDigits: 1 })}`, 54, 625 - index * 17, 10);
    } else {
      addText(ops, `${label}: ${total(key).toLocaleString('en-IN', { maximumFractionDigits: 1 })}`, 54, 625 - index * 17, 10);
    }
  });

  const byDepartment = new Map();
  rows.forEach((row) => {
    const dept = row.Department || 'Campus';
    let value = 0;
    if (resource === 'Electricity') value = Number(row.Consumption_kWh || 0);
    else if (resource === 'Water') value = Number(row.Consumed_L || 0);
    else if (resource === 'Waste') value = Number(row.Wet_kg || 0) + Number(row.Dry_kg || 0) + Number(row.Recyclable_kg || 0);
    else value = Number(row.Value || 0);
    byDepartment.set(dept, (byDepartment.get(dept) || 0) + value);
  });

  let y = resource === 'All resources' ? 560 : 578;
  if (resource !== 'All resources' && byDepartment.size) {
    addText(ops, 'Department comparison', 48, y, 12);
    y -= 18;
    const chartRows = Array.from(byDepartment.entries()).sort((a, b) => b[1] - a[1]).slice(0, 10);
    const max = Math.max(1, ...chartRows.map(([, value]) => value));
    chartRows.forEach(([dept, value]) => {
      addText(ops, dept.slice(0, 18), 50, y + 2, 8);
      const width = Math.max(1, (value / max) * 300);
      ops.push(`0.18 0.42 0.31 rg 160 ${y - 1} ${width.toFixed(1)} 10 re f`);
      addText(ops, value.toLocaleString('en-IN', { maximumFractionDigits: 1 }), 470, y + 2, 8);
      y -= 17;
    });
    y -= 10;
  }

  addText(ops, 'Included data', 48, y, 12);
  y -= 18;
  const columns = Object.keys(rows[0] || {});
  const headers = columns.slice(0, 5);
  addText(ops, headers.join('   |   ').slice(0, 95), 50, y, 7, '0.35 0.42 0.38');
  y -= 15;
  rows.slice(0, 16).forEach((row) => {
    const text = headers.map((key) => String(row[key] ?? '')).join('   |   ');
    addText(ops, text.slice(0, 105), 50, y, 7);
    y -= 13;
  });
  if (rows.length > 16) addText(ops, `${rows.length - 16} additional rows included in CSV or Excel exports.`, 50, y, 8, '0.35 0.42 0.38');
  addText(ops, 'Contains aggregated resource measurements only; personal and complaint details are excluded.', 48, 32, 8, '0.35 0.42 0.38');

  const stream = ops.join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => { pdf += `${String(offset).padStart(10, '0')} 00000 n \n`; });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return new Blob([pdf], { type: 'application/pdf' });
}

export function buildExportRows({ resource, records, departments, departmentId, startDate, endDate }) {
  const departmentById = new Map((departments || []).map((dept) => [String(dept.id), dept.code || dept.name]));
  const allowed = resource === 'All resources' ? RESOURCE_KEYS : [resource];
  const output = [];

  const selectedDepartment = (departments || []).find((dept) => String(dept.id) === String(departmentId));
  const selectedDepartmentCode = selectedDepartment?.code || selectedDepartment?.name || '';
  const inDateRange = (date, intervalEnd = date) => (!startDate || intervalEnd >= startDate) && (!endDate || date <= endDate);
  const departmentMatches = (record, code) => !departmentId || String(record.department_id ?? '') === String(departmentId) || code === departmentId || code === selectedDepartmentCode;
  const makeBase = (record, resourceName, rawDate, intervalEnd) => {
    const date = String(rawDate || '').slice(0, 10);
    const department = record.department_code || departmentById.get(String(record.department_id)) || 'Campus';
    if (!inDateRange(date, intervalEnd) || !departmentMatches(record, department)) return null;
    return { Date: date, Department: department, Resource: resourceName };
  };

  (records.Electricity || []).forEach((record) => {
    if (!allowed.includes('Electricity')) return;
    const month = record.month ? String(record.month).slice(0, 7) : '';
    const monthStart = month ? `${month}-01` : record.record_date;
    const monthEnd = month
      ? `${month}-${String(new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate()).padStart(2, '0')}`
      : record.record_date;
    const base = makeBase(record, 'Electricity', monthStart, monthEnd);
    if (!base) return;
    output.push(resource === 'All resources'
      ? { ...base, Metric: 'Consumption', Value: Number(record.kwh_used || 0), Unit: 'kWh' }
      : { ...base, Consumption_kWh: Number(record.kwh_used || 0), Baseline_kWh: Number(record.baseline_kwh || 0), Cost_INR: Number(record.cost_inr || 0) });
  });
  (records.Water || []).forEach((record) => {
    if (!allowed.includes('Water')) return;
    const base = makeBase(record, 'Water', record.record_date);
    if (!base) return;
    output.push(resource === 'All resources'
      ? { ...base, Metric: 'Consumed', Value: Number(record.liters_consumed || 0), Unit: 'L' }
      : { ...base, Consumed_L: Number(record.liters_consumed || 0), Wasted_L: Number(record.liters_wasted || 0) });
  });
  (records.Waste || []).forEach((record) => {
    if (!allowed.includes('Waste')) return;
    const base = makeBase(record, 'Waste', record.record_date);
    if (!base) return;
    output.push(resource === 'All resources'
      ? { ...base, Metric: 'Total waste', Value: Number(record.wet_waste_kg || 0) + Number(record.dry_waste_kg || 0) + Number(record.recyclable_kg || 0), Unit: 'kg' }
      : { ...base, Wet_kg: Number(record.wet_waste_kg || 0), Dry_kg: Number(record.dry_waste_kg || 0), Recyclable_kg: Number(record.recyclable_kg || 0) });
  });
  return output.sort((a, b) => String(a.Date).localeCompare(String(b.Date)) || String(a.Department).localeCompare(String(b.Department)));
}

export function exportResourcesFor(resource) {
  return resource === 'All resources' ? RESOURCE_KEYS : [resource];
}
