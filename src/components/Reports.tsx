import React, { useMemo } from 'react';
import { BarChart3, Download, TrendingUp, TrendingDown, Wallet, BedDouble, Users, Receipt } from 'lucide-react';
import type { Expense, Payment, Room, Student } from '../types';

function csvDownload(filename: string, rows: string[][]) {
  const content = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\n');
  const blob = new Blob(['\uFEFF' + content], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  const url = URL.createObjectURL(blob);
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function Reports({
  payments,
  expenses,
  students,
  rooms,
  dormitoryName,
}: {
  payments: Payment[];
  expenses: Expense[];
  students: Student[];
  rooms: Room[];
  dormitoryName: string;
}) {
  const stats = useMemo(() => {
    const collected = payments.filter((p) => p.status === 'Ödendi').reduce((a, p) => a + Number(p.amount), 0);
    const pending = payments.filter((p) => p.status === 'Bekliyor').reduce((a, p) => a + Number(p.amount), 0);
    const overdue = payments.filter((p) => p.status === 'Gecikti').reduce((a, p) => a + Number(p.amount), 0);
    const totalExpense = expenses.reduce((a, e) => a + Number(e.amount), 0);
    const activeStudents = students.filter((s) => s.status === 'Aktif').length;
    const capacity = rooms.reduce((a, r) => a + (Number(r.capacity) || 0), 0);
    const occupied = rooms.reduce((a, r) => a + Math.max(Number(r.currentCount) || 0, students.filter((s) => s.roomNumber === r.roomNumber && s.status === 'Aktif').length), 0);
    return { collected, pending, overdue, totalExpense, net: collected - totalExpense, activeStudents, capacity, occupied, occupancy: capacity ? Math.round((occupied / capacity) * 100) : 0 };
  }, [payments, expenses, students, rooms]);

  const monthly = useMemo(() => {
    const map = new Map<string, { income: number; expense: number }>();
    const keyOf = (d?: string) => (d && d.length >= 7 ? d.slice(0, 7) : 'Tarihsiz');
    payments.filter((p) => p.status === 'Ödendi').forEach((p) => {
      const k = keyOf(p.date);
      const cur = map.get(k) || { income: 0, expense: 0 };
      cur.income += Number(p.amount);
      map.set(k, cur);
    });
    expenses.forEach((e) => {
      const k = keyOf(e.date);
      const cur = map.get(k) || { income: 0, expense: 0 };
      cur.expense += Number(e.amount);
      map.set(k, cur);
    });
    return Array.from(map.entries())
      .filter(([k]) => k !== 'Tarihsiz')
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([month, v]) => ({ month, ...v }));
  }, [payments, expenses]);

  const maxVal = Math.max(1, ...monthly.flatMap((m) => [m.income, m.expense]));

  const exportFinancial = () => {
    const rows: string[][] = [['Tür', 'Misafir / Başlık', 'Dönem / Kategori', 'Tutar', 'Tarih', 'Durum']];
    payments.forEach((p) => rows.push(['Gelir', p.studentName, p.month || '', String(p.amount), p.date || '', p.status]));
    expenses.forEach((e) => rows.push(['Gider', e.title, e.category, String(e.amount), e.date || '', '—']));
    csvDownload(`polimersoft-finans-${new Date().toISOString().slice(0, 10)}.csv`, rows);
  };

  const exportOccupancy = () => {
    const rows: string[][] = [['Blok', 'Oda', 'Kat', 'Kapasite', 'Dolu', 'Durum', 'Aylık Ücret']];
    rooms.forEach((r) => {
      const occ = Math.max(Number(r.currentCount) || 0, students.filter((s) => s.roomNumber === r.roomNumber && s.status === 'Aktif').length);
      rows.push([r.block, r.roomNumber, String(r.floor), String(r.capacity), String(occ), r.status, String(r.price)]);
    });
    csvDownload(`polimersoft-doluluk-${new Date().toISOString().slice(0, 10)}.csv`, rows);
  };

  const cards = [
    { label: 'Tahsil edilen', value: `₺${stats.collected.toLocaleString('tr-TR')}`, icon: TrendingUp, tone: 'bg-emerald-50 text-emerald-600' },
    { label: 'Bekleyen', value: `₺${stats.pending.toLocaleString('tr-TR')}`, icon: Wallet, tone: 'bg-amber-50 text-amber-600' },
    { label: 'Geciken', value: `₺${stats.overdue.toLocaleString('tr-TR')}`, icon: TrendingDown, tone: 'bg-rose-50 text-rose-600' },
    { label: 'Gider', value: `₺${stats.totalExpense.toLocaleString('tr-TR')}`, icon: Receipt, tone: 'bg-slate-100 text-slate-600' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-900">Kasa, Gelir-Gider &amp; Doluluk</h1>
          <p className="mt-1 text-sm text-navy-500">{dormitoryName} için aylık tahsilat, gider, net kâr ve doluluk özeti.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={exportFinancial} className="inline-flex items-center gap-1.5 rounded-xl border border-navy-900/15 bg-white px-3.5 py-2.5 text-sm font-semibold text-navy-700 hover:bg-navy-900/5">
            <Download className="h-4 w-4" /> Finans (Excel)
          </button>
          <button onClick={exportOccupancy} className="inline-flex items-center gap-1.5 rounded-xl border border-navy-900/15 bg-white px-3.5 py-2.5 text-sm font-semibold text-navy-700 hover:bg-navy-900/5">
            <Download className="h-4 w-4" /> Doluluk (Excel)
          </button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c, i) => {
          const Icon = c.icon;
          return (
            <div key={i} className="rounded-2xl border border-navy-900/10 bg-white p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-navy-400">{c.label}</p>
                <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${c.tone}`}><Icon className="h-4 w-4" /></span>
              </div>
              <p className="mt-2 font-display text-xl font-extrabold text-navy-900">{c.value}</p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="rounded-2xl border border-navy-900/10 bg-white p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-navy-900"><BarChart3 className="h-4 w-4 text-brand-500" /> Son 6 Ay</h3>
            <div className="flex items-center gap-3 text-xs font-medium text-navy-500">
              <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded bg-emerald-500" /> Gelir</span>
              <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded bg-rose-400" /> Gider</span>
            </div>
          </div>
          {monthly.length ? (
            <div className="mt-5 flex h-52 items-end gap-4">
              {monthly.map((m) => (
                <div key={m.month} className="flex flex-1 flex-col items-center gap-2">
                  <div className="flex w-full items-end justify-center gap-1" style={{ height: '160px' }}>
                    <div className="w-1/3 rounded-t bg-emerald-500" style={{ height: `${Math.max(4, (m.income / maxVal) * 100)}%` }} title={`Gelir: ${m.income}`} />
                    <div className="w-1/3 rounded-t bg-rose-400" style={{ height: `${Math.max(4, (m.expense / maxVal) * 100)}%` }} title={`Gider: ${m.expense}`} />
                  </div>
                  <span className="text-[10px] font-semibold text-navy-400">{m.month}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-10 text-center text-sm text-navy-400">Grafik için tarihli kayıt yok.</p>
          )}
          <div className="mt-4 flex items-center justify-between rounded-xl bg-navy-950 px-4 py-3 text-white">
            <span className="text-sm text-navy-100/70">Net kâr</span>
            <span className={`font-display text-lg font-extrabold ${stats.net >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>₺{stats.net.toLocaleString('tr-TR')}</span>
          </div>
        </div>

        <div className="rounded-2xl border border-navy-900/10 bg-white p-5">
          <h3 className="flex items-center gap-2 font-display text-base font-bold text-navy-900"><BedDouble className="h-4 w-4 text-brand-500" /> Doluluk</h3>
          <div className="mt-5 flex flex-col items-center">
            <div className="relative flex h-36 w-36 items-center justify-center rounded-full" style={{ background: `conic-gradient(#f2802d ${stats.occupancy * 3.6}deg, #e6ebf2 0deg)` }}>
              <div className="flex h-28 w-28 flex-col items-center justify-center rounded-full bg-white">
                <span className="font-display text-3xl font-extrabold text-navy-900">{stats.occupancy}%</span>
                <span className="text-[11px] text-navy-400">dolu</span>
              </div>
            </div>
            <div className="mt-5 grid w-full grid-cols-2 gap-3 text-center">
              <div className="rounded-xl bg-navy-900/[0.03] py-2.5">
                <p className="text-[11px] text-navy-400">Dolu yatak</p>
                <p className="font-display text-lg font-bold text-navy-900">{stats.occupied}</p>
              </div>
              <div className="rounded-xl bg-navy-900/[0.03] py-2.5">
                <p className="text-[11px] text-navy-400">Kapasite</p>
                <p className="font-display text-lg font-bold text-navy-900">{stats.capacity}</p>
              </div>
            </div>
            <p className="mt-3 flex items-center gap-1.5 text-xs text-navy-500"><Users className="h-3.5 w-3.5" /> {stats.activeStudents} aktif misafir</p>
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {['A', 'B', 'C'].map((block) => {
          const br = rooms.filter((r) => r.block === block);
          if (!br.length) return null;
          const cap = br.reduce((a, r) => a + Number(r.capacity), 0);
          const occ = br.reduce((a, r) => a + Math.max(Number(r.currentCount) || 0, students.filter((s) => s.roomNumber === r.roomNumber && s.status === 'Aktif').length), 0);
          const pct = cap ? Math.round((occ / cap) * 100) : 0;
          return (
            <div key={block} className="rounded-2xl border border-navy-900/10 bg-white p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-navy-900">{block} Blok</span>
                <span className="text-xs text-navy-400">{occ}/{cap}</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-navy-900/10">
                <div className="h-full rounded-full bg-brand-500" style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
