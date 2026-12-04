import React, { useMemo, useState } from 'react';
import { FileSignature, Download, Plus, Trash2, X, Loader2 } from 'lucide-react';
import type { Contract, Student } from '../types';

const inputCls =
  'w-full rounded-xl border border-navy-900/15 bg-white px-3.5 py-2.5 text-sm text-navy-900 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20';
const labelCls = 'mb-1.5 block text-xs font-bold uppercase tracking-wide text-navy-500';
const today = new Date().toISOString().slice(0, 10);

export default function Contracts({
  contracts,
  students,
  onCreate,
  onDelete,
  onDownload,
}: {
  contracts: Contract[];
  students: Student[];
  onCreate: (c: Omit<Contract, 'id'>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onDownload: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    studentId: '',
    startDate: today,
    endDate: today,
    amount: '',
    deposit: '',
    terms: '',
  });

  const byId = useMemo(() => new Map(students.map((s) => [s.id, s])), [students]);
  const student = byId.get(form.studentId);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!student) return;
    setBusy(true);
    try {
      await onCreate({
        studentId: student.id,
        studentName: `${student.name} ${student.surname}`,
        startDate: form.startDate,
        endDate: form.endDate,
        amount: Number(form.amount) || 0,
        deposit: Number(form.deposit) || 0,
        terms: form.terms,
        status: 'Aktif',
      });
      setOpen(false);
      setForm({ studentId: '', startDate: today, endDate: today, amount: '', deposit: '', terms: '' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-900">Dijital Barınma Sözleşmeleri</h1>
          <p className="mt-1 text-sm text-navy-500">Sözleşmeyi oluşturun, PDF olarak indirin ve imzaya hazırlayın.</p>
        </div>
        <button onClick={() => setOpen(true)} className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-navy-800">
          <Plus className="h-4 w-4" /> Yeni Sözleşme
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-navy-900/10 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-navy-900/[0.03] text-left text-xs uppercase tracking-wide text-navy-500">
              <tr>
                <th className="px-4 py-3">Misafir</th>
                <th className="px-4 py-3">Dönem</th>
                <th className="px-4 py-3">Bedel</th>
                <th className="px-4 py-3">Durum</th>
                <th className="px-4 py-3 text-right">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-900/5">
              {contracts.map((c) => (
                <tr key={c.id} className="hover:bg-navy-900/[0.02]">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-navy-900">{c.studentName}</p>
                    <p className="text-[11px] text-navy-400">{c.id}</p>
                  </td>
                  <td className="px-4 py-3 text-navy-600">{c.startDate} → {c.endDate}</td>
                  <td className="px-4 py-3 font-mono font-semibold text-navy-800">{c.amount.toLocaleString('tr-TR')} ₺</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${c.status === 'Aktif' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{c.status}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <button onClick={() => onDownload(c.id)} className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2.5 py-1.5 text-xs font-bold text-brand-700 hover:bg-brand-100">
                        <Download className="h-3.5 w-3.5" /> PDF
                      </button>
                      <button onClick={() => onDelete(c.id)} className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50" aria-label="Sil">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!contracts.length && (
                <tr><td colSpan={5} className="px-4 py-10 text-center text-navy-400">Henüz sözleşme yok.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-navy-900/10 px-5 py-4">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-navy-900"><FileSignature className="h-5 w-5 text-brand-500" /> Yeni Sözleşme</h2>
              <button onClick={() => setOpen(false)} className="rounded-lg p-1.5 text-navy-400 hover:bg-navy-900/5"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={submit} className="space-y-3.5 p-5">
              <div>
                <label className={labelCls}>Misafir / Öğrenci *</label>
                <select required className={inputCls} value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })}>
                  <option value="">Seçin</option>
                  {students.map((s) => <option key={s.id} value={s.id}>{s.name} {s.surname} — Oda {s.roomNumber || '—'}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className={labelCls}>Başlangıç</label><input type="date" className={inputCls} value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} /></div>
                <div><label className={labelCls}>Bitiş</label><input type="date" className={inputCls} value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className={labelCls}>Konaklama bedeli (₺)</label><input type="number" className={inputCls} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></div>
                <div><label className={labelCls}>Depozito (₺)</label><input type="number" className={inputCls} value={form.deposit} onChange={(e) => setForm({ ...form, deposit: e.target.value })} /></div>
              </div>
              <div>
                <label className={labelCls}>Özel koşullar (boşsa standart metin)</label>
                <textarea rows={4} className={inputCls} value={form.terms} onChange={(e) => setForm({ ...form, terms: e.target.value })} placeholder="Konaklama şartları, kural ve istisnalar…" />
              </div>
              <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 py-3 text-sm font-bold text-white hover:bg-navy-800 disabled:opacity-60">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Sözleşmeyi oluştur
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
