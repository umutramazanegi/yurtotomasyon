import React, { useMemo, useState } from 'react';
import { BellRing, MessageCircle, Smartphone, CheckCircle2, Download, Search, AlertTriangle } from 'lucide-react';
import type { Payment, Student } from '../types';

const wa = (phone: string, message: string) =>
  `https://wa.me/${(phone || '').replace(/[^0-9]/g, '')}?text=${encodeURIComponent(message)}`;

export default function Reminders({
  payments,
  students,
  dormitoryName,
  onMarkPaid,
  onDownloadReceipt,
}: {
  payments: Payment[];
  students: Student[];
  dormitoryName: string;
  onMarkPaid: (id: string) => Promise<void>;
  onDownloadReceipt: (id: string) => void;
}) {
  const [tab, setTab] = useState<'due' | 'overdue' | 'all'>('due');
  const [search, setSearch] = useState('');

  const byId = useMemo(() => new Map(students.map((s) => [s.id, s])), [students]);

  const rows = useMemo(() => {
    const list = payments.filter((p) => {
      if (tab === 'due') return p.status === 'Bekliyor';
      if (tab === 'overdue') return p.status === 'Gecikti';
      return p.status !== 'Ödendi';
    });
    return list.filter((p) => !search || p.studentName.toLowerCase().includes(search.toLowerCase()) || (p.month || '').toLowerCase().includes(search.toLowerCase()));
  }, [payments, tab, search]);

  const counts = {
    due: payments.filter((p) => p.status === 'Bekliyor').length,
    overdue: payments.filter((p) => p.status === 'Gecikti').length,
    all: payments.filter((p) => p.status !== 'Ödendi').length,
  };

  const buildMessage = (p: Payment, st?: Student) => {
    const first = (p.studentName || '').split(' ')[0] || 'Değerli misafirimiz';
    return `Sayın ${first}, ${dormitoryName} konaklama ödemeniz (${p.month || 'dönem'}) için ${Number(p.amount).toLocaleString('tr-TR')} ₺ tutarında ${p.status === 'Gecikti' ? 'gecikmiş' : 'bekleyen'} bakiyeniz bulunuyor. Bilgi için bize ulaşabilirsiniz.`;
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-navy-900">Borç Hatırlatma</h1>
        <p className="mt-1 text-sm text-navy-500">Vadesi yaklaşan ve geciken taksitler için öğrenciye veya veliye tek tıkla WhatsApp/SMS mesajı hazırlayın.</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-xl border border-navy-900/10 bg-white p-1">
          {[
            ['due', `Bekleyen (${counts.due})`],
            ['overdue', `Geciken (${counts.overdue})`],
            ['all', `Tümü (${counts.all})`],
          ].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key as any)}
              className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${tab === key ? 'bg-navy-900 text-white' : 'text-navy-600 hover:bg-navy-900/5'}`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-navy-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="İsim veya dönem ara" className="w-full rounded-xl border border-navy-900/15 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20" />
        </div>
      </div>

      <div className="space-y-3">
        {rows.map((p) => {
          const st = byId.get(p.studentId);
          const phone = st?.guardianPhone || st?.phone || '';
          const msg = buildMessage(p, st);
          return (
            <div key={p.id} className="flex flex-col gap-3 rounded-2xl border border-navy-900/10 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${p.status === 'Gecikti' ? 'bg-rose-50 text-rose-600' : 'bg-amber-50 text-amber-600'}`}>
                    {p.status === 'Gecikti' ? <AlertTriangle className="h-4 w-4" /> : <BellRing className="h-4 w-4" />}
                  </span>
                  <div>
                    <p className="font-semibold text-navy-900">{p.studentName}</p>
                    <p className="text-xs text-navy-400">{p.month || '—'} · Veli: {st?.guardianName || '—'} · {phone || 'telefon yok'}</p>
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 sm:justify-end">
                <p className="font-mono text-lg font-bold text-navy-900">{Number(p.amount).toLocaleString('tr-TR')} ₺</p>
                <div className="flex flex-wrap items-center gap-1.5">
                  <a
                    href={wa(phone, msg)}
                    target="_blank"
                    rel="noreferrer"
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-bold text-white ${phone ? 'bg-[#25D366] hover:opacity-90' : 'pointer-events-none bg-slate-300'}`}
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                  </a>
                  <a
                    href={`sms:${phone}?body=${encodeURIComponent(msg)}`}
                    className={`inline-flex items-center gap-1 rounded-lg border border-navy-900/15 px-2.5 py-2 text-xs font-bold text-navy-700 hover:bg-navy-900/5 ${phone ? '' : 'pointer-events-none opacity-40'}`}
                  >
                    <Smartphone className="h-3.5 w-3.5" /> SMS
                  </a>
                  <button onClick={() => onMarkPaid(p.id)} className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Ödendi
                  </button>
                  <button onClick={() => onDownloadReceipt(p.id)} className="rounded-lg p-2 text-navy-500 hover:bg-navy-900/5" aria-label="Makbuz">
                    <Download className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
        {!rows.length && (
          <div className="rounded-2xl border border-dashed border-navy-900/15 bg-white/60 p-10 text-center text-sm text-navy-400">
            Bu listede kayıt yok. Temiz bir sayfa.
          </div>
        )}
      </div>
    </div>
  );
}
