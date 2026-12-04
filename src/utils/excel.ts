import type { Expense, Payment, Room, Student } from '../types';



const COLORS = {
  navy: 'FF0A1628',
  navySoft: 'FF11213A',
  brand: 'FFF2802D',
  brandSoft: 'FFFFE9D6',
  paper: 'FFF4F7FB',
  zebra: 'FFF8FAFC',
  line: 'FFD7DEE8',
  text: 'FF0E1A2B',
  muted: 'FF64748B',
  green: 'FF0F9D58',
  amber: 'FFB45309',
  red: 'FFC0392B',
};

const thin = { style: 'thin' as const, color: { argb: COLORS.line } };
const allBorders = { top: thin, left: thin, bottom: thin, right: thin };

function safe(v: any): any {
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(v)) return "'" + v;
  return v;
}
function row(...cells: any[]): any[] {
  return cells.map(safe);
}
function todayLabel() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fileDate() {
  return new Date().toISOString().slice(0, 10);
}

async function saveWorkbook(_ExcelJS: any, wb: any, filename: string) {
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function addTitleRows(ws: any, title: string, subtitle: string, span: number) {
  ws.mergeCells(1, 1, 1, span);
  ws.mergeCells(2, 1, 2, span);
  const t = ws.getCell(1, 1);
  t.value = title;
  t.font = { name: 'Calibri', size: 16, bold: true, color: { argb: 'FFFFFFFF' } };
  t.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.navy } };
  t.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ws.getRow(1).height = 34;

  const s = ws.getCell(2, 1);
  s.value = subtitle;
  s.font = { name: 'Calibri', size: 10, italic: true, color: { argb: COLORS.muted } };
  s.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.paper } };
  s.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ws.getRow(2).height = 22;

  ws.getRow(3).height = 6;
}

function styleHeader(ws: any, rowNumber: number, span: number) {
  const row = ws.getRow(rowNumber);
  row.height = 24;
  for (let c = 1; c <= span; c++) {
    const cell = row.getCell(c);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.brand } };
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    cell.border = allBorders;
  }
}

function styleDataRows(ws: any, startRow: number, endRow: number, span: number, currencyCols: number[] = []) {
  for (let r = startRow; r <= endRow; r++) {
    const row = ws.getRow(r);
    row.height = 20;
    const zebra = (r - startRow) % 2 === 1;
    for (let c = 1; c <= span; c++) {
      const cell = row.getCell(c);
      cell.font = { name: 'Calibri', size: 10, color: { argb: COLORS.text } };
      cell.border = allBorders;
      cell.alignment = { vertical: 'middle', horizontal: currencyCols.includes(c) ? 'right' : 'left', indent: currencyCols.includes(c) ? 0 : 1 };
      if (zebra) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.zebra } };
      if (currencyCols.includes(c) && typeof cell.value === 'number') {
        cell.numFmt = '#,##0.00" ₺"';
      }
    }
  }
}

export async function exportFinancialExcel(opts: {
  payments: Payment[];
  expenses: Expense[];
  dormitoryName: string;
}) {
  const mod: any = await import('exceljs');
  const ExcelJS = mod.default ?? mod;
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Polimersoft';
  wb.created = new Date();

  const collected = opts.payments.filter((p) => p.status === 'Ödendi').reduce((a, p) => a + Number(p.amount), 0);
  const pending = opts.payments.filter((p) => p.status === 'Bekliyor').reduce((a, p) => a + Number(p.amount), 0);
  const overdue = opts.payments.filter((p) => p.status === 'Gecikti').reduce((a, p) => a + Number(p.amount), 0);
  const totalExpense = opts.expenses.reduce((a, e) => a + Number(e.amount), 0);

  /* ---------------- Özet ---------------- */
  const summary = wb.addWorksheet('Özet', { views: [{ showGridLines: false }] });
  summary.columns = [{ width: 30 }, { width: 22 }];
  addTitleRows(summary, 'Polimersoft · Finans Özeti', `${opts.dormitoryName} · ${todayLabel()}`, 2);
  const pairs: [string, number, string][] = [
    ['Tahsil Edilen', collected, COLORS.green],
    ['Bekleyen', pending, COLORS.amber],
    ['Geciken', overdue, COLORS.red],
    ['Toplam Gider', totalExpense, COLORS.navy],
    ['Net Kâr', collected - totalExpense, collected - totalExpense >= 0 ? COLORS.green : COLORS.red],
  ];
  let r = 4;
  pairs.forEach(([label, value, color], i) => {
    const row = summary.getRow(r);
    row.height = 24;
    const c1 = row.getCell(1);
    c1.value = label;
    c1.font = { bold: true, size: 11, color: { argb: COLORS.text } };
    c1.alignment = { vertical: 'middle', indent: 1 };
    c1.border = allBorders;
    if (i % 2 === 0) c1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.zebra } };
    const c2 = row.getCell(2);
    c2.value = value;
    c2.numFmt = '#,##0.00" ₺"';
    c2.font = { bold: true, size: 11, color: { argb: color } };
    c2.alignment = { vertical: 'middle', horizontal: 'right' };
    c2.border = allBorders;
    r++;
  });

  /* ---------------- Gelirler ---------------- */
  const income = wb.addWorksheet('Gelirler', { views: [{ state: 'frozen', ySplit: 4, showGridLines: false }] });
  income.columns = [{ width: 26 }, { width: 18 }, { width: 14 }, { width: 14 }, { width: 14 }];
  addTitleRows(income, 'Gelir / Tahsilat Listesi', `${opts.dormitoryName} · ${opts.payments.length} kayıt`, 5);
  income.addRow(['Misafir', 'Dönem', 'Tutar', 'Tarih', 'Durum']);
  styleHeader(income, 4, 5);
  opts.payments.forEach((p) => income.addRow(row(p.studentName, p.month || '-', Number(p.amount), p.date || '-', p.status)));
  const incomeEnd = 4 + opts.payments.length;
  styleDataRows(income, 5, incomeEnd, 5, [3]);
  income.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4, column: 5 } };
  // status coloring
  for (let i = 5; i <= incomeEnd; i++) {
    const st = String(income.getRow(i).getCell(5).value || '');
    income.getRow(i).getCell(5).font = {
      bold: true,
      size: 10,
      color: { argb: st === 'Ödendi' ? COLORS.green : st === 'Gecikti' ? COLORS.red : COLORS.amber },
    };
  }
  const incTotal = income.getRow(incomeEnd + 1);
  incTotal.height = 22;
  incTotal.getCell(1).value = 'TOPLAM';
  incTotal.getCell(3).value = opts.payments.reduce((a, p) => a + Number(p.amount), 0);
  incTotal.getCell(3).numFmt = '#,##0.00" ₺"';
  for (let c = 1; c <= 5; c++) {
    const cell = incTotal.getCell(c);
    cell.font = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.navySoft } };
    cell.border = allBorders;
    cell.alignment = { vertical: 'middle', horizontal: c === 3 ? 'right' : 'left', indent: 1 };
  }

  /* ---------------- Giderler ---------------- */
  const exp = wb.addWorksheet('Giderler', { views: [{ state: 'frozen', ySplit: 4, showGridLines: false }] });
  exp.columns = [{ width: 16 }, { width: 30 }, { width: 14 }, { width: 14 }];
  addTitleRows(exp, 'Gider Listesi', `${opts.dormitoryName} · ${opts.expenses.length} kayıt`, 4);
  exp.addRow(['Kategori', 'Başlık', 'Tutar', 'Tarih']);
  styleHeader(exp, 4, 4);
  opts.expenses.forEach((e) => exp.addRow(row(e.category, e.title, Number(e.amount), e.date || '-')));
  const expEnd = 4 + opts.expenses.length;
  styleDataRows(exp, 5, expEnd, 4, [3]);
  exp.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4, column: 4 } };
  const expTotal = exp.getRow(expEnd + 1);
  expTotal.height = 22;
  expTotal.getCell(1).value = 'TOPLAM';
  expTotal.getCell(3).value = totalExpense;
  expTotal.getCell(3).numFmt = '#,##0.00" ₺"';
  for (let c = 1; c <= 4; c++) {
    const cell = expTotal.getCell(c);
    cell.font = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.navySoft } };
    cell.border = allBorders;
    cell.alignment = { vertical: 'middle', horizontal: c === 3 ? 'right' : 'left', indent: 1 };
  }

  await saveWorkbook(ExcelJS, wb, `polimersoft-finans-${fileDate()}.xlsx`);
}

export async function exportOccupancyExcel(opts: {
  rooms: Room[];
  students: Student[];
  dormitoryName: string;
}) {
  const mod: any = await import('exceljs');
  const ExcelJS = mod.default ?? mod;
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Polimersoft';
  wb.created = new Date();

  const ws = wb.addWorksheet('Doluluk', { views: [{ state: 'frozen', ySplit: 4, showGridLines: false }] });
  ws.columns = [
    { width: 12 },
    { width: 12 },
    { width: 10 },
    { width: 12 },
    { width: 12 },
    { width: 14 },
    { width: 16 },
    { width: 14 },
  ];
  const totalCap = opts.rooms.reduce((a, r) => a + Number(r.capacity || 0), 0);
  const totalOcc = opts.rooms.reduce(
    (a, r) => a + Math.max(Number(r.currentCount) || 0, opts.students.filter((s) => s.roomNumber === r.roomNumber && s.status === 'Aktif').length),
    0
  );
  const pct = totalCap ? Math.round((totalOcc / totalCap) * 100) : 0;
  addTitleRows(ws, 'Polimersoft · Oda & Yatak Doluluğu', `${opts.dormitoryName} · Genel doluluk %${pct} · ${todayLabel()}`, 8);
  ws.addRow(['Blok', 'Oda', 'Kat', 'Kapasite', 'Dolu', 'Boş', 'Durum', 'Aylık Ücret']);
  styleHeader(ws, 4, 8);
  opts.rooms.forEach((r) => {
    const occ = Math.max(Number(r.currentCount) || 0, opts.students.filter((s) => s.roomNumber === r.roomNumber && s.status === 'Aktif').length);
    ws.addRow(row(r.block, r.roomNumber, Number(r.floor), Number(r.capacity), occ, Math.max(0, Number(r.capacity) - occ), r.status, Number(r.price)));
  });
  const end = 4 + opts.rooms.length;
  styleDataRows(ws, 5, end, 8, [8]);
  ws.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4, column: 8 } };
  for (let i = 5; i <= end; i++) {
    const st = String(ws.getRow(i).getCell(7).value || '');
    ws.getRow(i).getCell(7).font = { bold: true, size: 10, color: { argb: st === 'Bakımda' ? COLORS.amber : st === 'Dolu' ? COLORS.red : COLORS.green } };
  }
  const total = ws.getRow(end + 1);
  total.height = 22;
  total.getCell(1).value = 'TOPLAM';
  total.getCell(4).value = totalCap;
  total.getCell(5).value = totalOcc;
  total.getCell(6).value = totalCap - totalOcc;
  for (let c = 1; c <= 8; c++) {
    const cell = total.getCell(c);
    cell.font = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.navySoft } };
    cell.border = allBorders;
    cell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  }

  await saveWorkbook(ExcelJS, wb, `polimersoft-doluluk-${fileDate()}.xlsx`);
}
