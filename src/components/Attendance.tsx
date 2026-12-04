import React, { useMemo, useState } from 'react';
import { DoorOpen, LogIn, LogOut, Plus, Trash2, Loader2, CalendarDays, Check, X } from 'lucide-react';
import type { LeaveRequest, Student, StudentLog } from '../types';

const inputCls =
  'w-full rounded-xl border border-navy-900/15 bg-white px-3.5 py-2.5 text-sm text-navy-900 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20';
const labelCls = 'mb-1.5 block text-xs font-bold uppercase tracking-wide text-navy-500';
const today = new Date().toISOString().slice(0, 10);

export default function Attendance({
  students,
  logs,
  leaves,
  onAddLog,
  onDeleteLog,
  onCreateLeave,
  onUpdateLeaveStatus,
  onDeleteLeave,
}: {
  students: Student[];
  logs: StudentLog[];
  leaves: LeaveRequest[];
  onAddLog: (studentId: string, type: 'giriş' | 'çıkış', note?: string) => Promise<void>;
  onDeleteLog: (id: string) => Promise<void>;
  onCreateLeave: (l: Omit<LeaveRequest, 'id'>) => Promise<void>;
  onUpdateLeaveStatus: (id: string, status: LeaveRequest['status']) => Promise<void>;
  onDeleteLeave: (id: string) => Promise<void>;
}) {
  const [tab, setTab] = useState<'logs' | 'leaves'>('logs');
  const [selected, setSelected] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [leaveForm, setLeaveForm] = useState({ studentId: '', type: 'Hafta Sonu İzni', startDate: today, endDate: today, reason: '' });

  const byId = useMemo(() => new Map(students.map((s) => [s.id, s])), [students]);

  const add = async (type: 'giriş' | 'çıkış') => {
    if (!selected) return;
    setBusy(true);
    try {
      await onAddLog(selected, type, note);
      setNote('');
    } finally {
      setBusy(false);
    }
  };

  const submitLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    const st = byId.get(leaveForm.studentId);
    if (!st) return;
    setBusy(true);
    try {
      await onCreateLeave({
        ...leaveForm,
        studentName: `${st.name} ${st.surname}`,
        status: 'Bekliyor',
        createdAt: today,
      });
      setLeaveForm({ studentId: '', type: 'Hafta Sonu İzni', startDate: today, endDate: today, reason: '' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-navy-900">Giriş-Çıkış &amp; İzin Takibi</h1>
        <p className="mt-1 text-sm text-navy-500">Güvenlik masasından giriş-çıkış kaydı alın, evci ve hafta sonu izinlerini onaylayın.</p>
      </div>

      <div className="flex rounded-xl border border-navy-900/10 bg-white p-1">
        <button onClick={() => setTab('logs')} className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold ${tab === 'logs' ? 'bg-navy-900 text-white' : 'text-navy-600 hover:bg-navy-900/5'}`}>
          <DoorOpen className="h-4 w-4" /> Giriş-Çıkış Kayıtları
        </button>
        <button onClick={() => setTab('leaves')} className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold ${tab === 'leaves' ? 'bg-navy-900 text-white' : 'text-navy-600 hover:bg-navy-900/5'}`}>
          <CalendarDays className="h-4 w-4" /> İzin Talepleri
        </button>
      </div>

      {tab === 'logs' ? (
        <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
          <div className="rounded-2xl border border-navy-900/10 bg-white p-4">
            <h3 className="font-display text-sm font-bold text-navy-900">Hızlı Kayıt</h3>
            <div className="mt-3 space-y-3">
              <div>
                <label className={labelCls}>Misafir</label>
                <select className={inputCls} value={selected} onChange={(e) => setSelected(e.target.value)}>
                  <option value="">Seçin</option>
                  {students.map((s) => <option key={s.id} value={s.id}>{s.name} {s.surname} — Oda {s.roomNumber || '—'}</option>)}
                </select>
              </div>
              <div>
                <label className={labelCls}>Not (opsiyonel)</label>
                <input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Örn: izinli geç giriş" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button disabled={busy || !selected} onClick={() => add('giriş')} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-40">
                  <LogIn className="h-4 w-4" /> Giriş
                </button>
                <button disabled={busy || !selected} onClick={() => add('çıkış')} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 py-2.5 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-40">
                  <LogOut className="h-4 w-4" /> Çıkış
                </button>
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-navy-900/10 bg-white">
            <div className="max-h-[520px] overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-navy-900/[0.03] text-left text-xs uppercase tracking-wide text-navy-500">
                  <tr><th className="px-4 py-3">Misafir</th><th className="px-4 py-3">Tür</th><th className="px-4 py-3">Zaman</th><th className="px-4 py-3">Not</th><th className="px-4 py-3 text-right"></th></tr>
                </thead>
                <tbody className="divide-y divide-navy-900/5">
                  {logs.map((l) => (
                    <tr key={l.id}>
                      <td className="px-4 py-2.5 font-medium text-navy-900">{l.studentName}</td>
                      <td className="px-4 py-2.5">
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${l.type === 'giriş' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>{l.type}</span>
                      </td>
                      <td className="px-4 py-2.5 text-navy-500">{l.timestamp || `${l.date || ''} ${l.time || ''}`}</td>
                      <td className="px-4 py-2.5 text-navy-500">{l.note || l.notes || '—'}{l.isLate ? ' · Geç' : ''}</td>
                      <td className="px-4 py-2.5 text-right"><button onClick={() => onDeleteLog(l.id)} className="rounded-lg p-1 text-rose-500 hover:bg-rose-50" aria-label="Sil"><Trash2 className="h-3.5 w-3.5" /></button></td>
                    </tr>
                  ))}
                  {!logs.length && <tr><td colSpan={5} className="px-4 py-10 text-center text-navy-400">Kayıt yok.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
          <form onSubmit={submitLeave} className="rounded-2xl border border-navy-900/10 bg-white p-4">
            <h3 className="font-display text-sm font-bold text-navy-900">Yeni İzin Talebi</h3>
            <div className="mt-3 space-y-3">
              <div>
                <label className={labelCls}>Misafir</label>
                <select required className={inputCls} value={leaveForm.studentId} onChange={(e) => setLeaveForm({ ...leaveForm, studentId: e.target.value })}>
                  <option value="">Seçin</option>
                  {students.map((s) => <option key={s.id} value={s.id}>{s.name} {s.surname}</option>)}
                </select>
              </div>
              <div><label className={labelCls}>İzin türü</label><select className={inputCls} value={leaveForm.type} onChange={(e) => setLeaveForm({ ...leaveForm, type: e.target.value })}><option>Hafta Sonu İzni</option><option>Evci İzin</option><option>Bayram İzni</option><option>Sağlık İzni</option><option>Diğer</option></select></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className={labelCls}>Başlangıç</label><input type="date" className={inputCls} value={leaveForm.startDate} onChange={(e) => setLeaveForm({ ...leaveForm, startDate: e.target.value })} /></div>
                <div><label className={labelCls}>Bitiş</label><input type="date" className={inputCls} value={leaveForm.endDate} onChange={(e) => setLeaveForm({ ...leaveForm, endDate: e.target.value })} /></div>
              </div>
              <div><label className={labelCls}>Gerekçe</label><textarea rows={2} className={inputCls} value={leaveForm.reason} onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })} /></div>
              <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 py-2.5 text-sm font-bold text-white disabled:opacity-60">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Talep oluştur</button>
            </div>
          </form>

          <div className="space-y-2.5">
            {leaves.map((l) => (
              <div key={l.id} className="flex flex-col gap-2 rounded-2xl border border-navy-900/10 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-semibold text-navy-900">{l.studentName} <span className="text-xs font-normal text-navy-400">· {l.type}</span></p>
                  <p className="text-xs text-navy-500">{l.startDate} → {l.endDate} {l.reason ? `· ${l.reason}` : ''}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${l.status === 'Onaylandı' ? 'bg-emerald-50 text-emerald-700' : l.status === 'Reddedildi' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'}`}>{l.status}</span>
                  {l.status === 'Bekliyor' && (
                    <>
                      <button onClick={() => onUpdateLeaveStatus(l.id, 'Onaylandı')} className="rounded-lg bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100" aria-label="Onayla"><Check className="h-3.5 w-3.5" /></button>
                      <button onClick={() => onUpdateLeaveStatus(l.id, 'Reddedildi')} className="rounded-lg bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100" aria-label="Reddet"><X className="h-3.5 w-3.5" /></button>
                    </>
                  )}
                  <button onClick={() => onDeleteLeave(l.id)} className="rounded-lg p-1.5 text-navy-400 hover:bg-navy-900/5" aria-label="Sil"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>
            ))}
            {!leaves.length && <div className="rounded-2xl border border-dashed border-navy-900/15 bg-white/60 p-10 text-center text-sm text-navy-400">İzin talebi yok.</div>}
          </div>
        </div>
      )}
    </div>
  );
}
