import React, { useState } from 'react';
import { Wrench, PackagePlus, Plus, Trash2, Loader2, CheckCircle2, Clock, AlertCircle, Boxes } from 'lucide-react';
import type { Asset, Issue, MaintenanceRequest, Student } from '../types';

const inputCls =
  'w-full rounded-xl border border-navy-900/15 bg-white px-3.5 py-2.5 text-sm text-navy-900 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20';
const labelCls = 'mb-1.5 block text-xs font-bold uppercase tracking-wide text-navy-500';
const today = new Date().toISOString().slice(0, 10);

export default function Maintenance({
  issues,
  maintenance,
  assets,
  students,
  onUpdateIssueStatus,
  onCreateMaintenance,
  onUpdateMaintenance,
  onDeleteMaintenance,
  onCreateAsset,
  onDeleteAsset,
}: {
  issues: Issue[];
  maintenance: MaintenanceRequest[];
  assets: Asset[];
  students: Student[];
  onUpdateIssueStatus: (id: string, status: Issue['status']) => Promise<void>;
  onCreateMaintenance: (m: Omit<MaintenanceRequest, 'id'>) => Promise<void>;
  onUpdateMaintenance: (id: string, patch: Partial<MaintenanceRequest>) => Promise<void>;
  onDeleteMaintenance: (id: string) => Promise<void>;
  onCreateAsset: (a: Omit<Asset, 'id'>) => Promise<void>;
  onDeleteAsset: (id: string) => Promise<void>;
}) {
  const [tab, setTab] = useState<'requests' | 'assets'>('requests');
  const [showMaintenance, setShowMaintenance] = useState(false);
  const [showAsset, setShowAsset] = useState(false);
  const [busy, setBusy] = useState(false);
  const [mForm, setMForm] = useState({ roomNumber: '', title: '', description: '', category: 'Tesisat', priority: 'Normal' });
  const [aForm, setAForm] = useState({ roomNumber: '', name: '', category: 'Mobilya', quantity: '1', condition: 'Sağlam' });

  const submitMaintenance = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await onCreateMaintenance({
        ...mForm,
        priority: mForm.priority as MaintenanceRequest['priority'],
        status: 'Yeni',
        date: today,
        reportedBy: 'Panel',
      });
      setShowMaintenance(false);
      setMForm({ roomNumber: '', title: '', description: '', category: 'Tesisat', priority: 'Normal' });
    } finally {
      setBusy(false);
    }
  };

  const submitAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await onCreateAsset({ ...aForm, quantity: Number(aForm.quantity) || 1, date: today });
      setShowAsset(false);
      setAForm({ roomNumber: '', name: '', category: 'Mobilya', quantity: '1', condition: 'Sağlam' });
    } finally {
      setBusy(false);
    }
  };

  const openIssues = issues.filter((i) => i.status !== 'Çözüldü');

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-900">Arıza, Bakım &amp; Demirbaş</h1>
          <p className="mt-1 text-sm text-navy-500">Oda arızalarını, bakım taleplerini ve zimmetli demirbaşları tek yerden izleyin.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowMaintenance(true)} className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-navy-800">
            <Plus className="h-4 w-4" /> Bakım Talebi
          </button>
          <button onClick={() => setShowAsset(true)} className="inline-flex items-center gap-2 rounded-xl border border-navy-900/15 bg-white px-4 py-2.5 text-sm font-bold text-navy-800 hover:bg-navy-900/5">
            <PackagePlus className="h-4 w-4" /> Demirbaş Ekle
          </button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        {[
          ['Açık arıza', openIssues.length, 'bg-rose-50 text-rose-600'],
          ['Bekleyen bakım', maintenance.filter((m) => m.status !== 'Çözüldü').length, 'bg-amber-50 text-amber-600'],
          ['Demirbaş kalemi', assets.reduce((a, x) => a + (Number(x.quantity) || 1), 0), 'bg-sky-50 text-sky-600'],
          ['Tamamlanan', issues.filter((i) => i.status === 'Çözüldü').length + maintenance.filter((m) => m.status === 'Çözüldü').length, 'bg-emerald-50 text-emerald-600'],
        ].map(([label, value, tone]: any, i) => (
          <div key={i} className="rounded-2xl border border-navy-900/10 bg-white p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-navy-400">{label}</p>
            <p className="mt-1 font-display text-2xl font-extrabold text-navy-900">{value}</p>
          </div>
        ))}
      </div>

      <div className="flex rounded-xl border border-navy-900/10 bg-white p-1">
        <button onClick={() => setTab('requests')} className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold ${tab === 'requests' ? 'bg-navy-900 text-white' : 'text-navy-600 hover:bg-navy-900/5'}`}>
          <Wrench className="h-4 w-4" /> Arıza &amp; Bakım
        </button>
        <button onClick={() => setTab('assets')} className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold ${tab === 'assets' ? 'bg-navy-900 text-white' : 'text-navy-600 hover:bg-navy-900/5'}`}>
          <Boxes className="h-4 w-4" /> Demirbaş
        </button>
      </div>

      {tab === 'requests' ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-navy-900/10 bg-white p-4">
            <h3 className="mb-3 font-display text-sm font-bold text-navy-900">Öğrenci Arıza Bildirimleri</h3>
            <div className="space-y-2.5">
              {issues.map((i) => (
                <div key={i.id} className="rounded-xl border border-navy-900/10 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-navy-900">{i.title}</p>
                      <p className="text-xs text-navy-400">Oda {i.roomNumber || '—'} · {i.studentName} · {i.category}</p>
                    </div>
                    <select
                      value={i.status}
                      onChange={(e) => onUpdateIssueStatus(i.id, e.target.value as Issue['status'])}
                      className="rounded-lg border border-navy-900/15 bg-white px-2 py-1 text-xs font-semibold text-navy-700"
                    >
                      <option>Yeni</option><option>İşlemde</option><option>Çözüldü</option>
                    </select>
                  </div>
                  <p className="mt-1.5 text-xs text-navy-500">{i.description}</p>
                </div>
              ))}
              {!issues.length && <p className="py-6 text-center text-sm text-navy-400">Arıza kaydı yok.</p>}
            </div>
          </div>

          <div className="rounded-2xl border border-navy-900/10 bg-white p-4">
            <h3 className="mb-3 font-display text-sm font-bold text-navy-900">Bakım Talepleri</h3>
            <div className="space-y-2.5">
              {maintenance.map((m) => (
                <div key={m.id} className="rounded-xl border border-navy-900/10 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-navy-900">{m.title}</p>
                      <p className="text-xs text-navy-400">Oda {m.roomNumber || '—'} · {m.category} · {m.priority}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <select
                        value={m.status}
                        onChange={(e) => onUpdateMaintenance(m.id, { status: e.target.value as MaintenanceRequest['status'] })}
                        className="rounded-lg border border-navy-900/15 bg-white px-2 py-1 text-xs font-semibold text-navy-700"
                      >
                        <option>Yeni</option><option>İşlemde</option><option>Çözüldü</option>
                      </select>
                      <button onClick={() => onDeleteMaintenance(m.id)} className="rounded-lg p-1 text-rose-500 hover:bg-rose-50" aria-label="Sil"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>
                  {m.description && <p className="mt-1.5 text-xs text-navy-500">{m.description}</p>}
                </div>
              ))}
              {!maintenance.length && <p className="py-6 text-center text-sm text-navy-400">Bakım talebi yok.</p>}
            </div>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-navy-900/10 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-navy-900/[0.03] text-left text-xs uppercase tracking-wide text-navy-500">
                <tr><th className="px-4 py-3">Demirbaş</th><th className="px-4 py-3">Oda</th><th className="px-4 py-3">Kategori</th><th className="px-4 py-3">Adet</th><th className="px-4 py-3">Durum</th><th className="px-4 py-3 text-right">İşlem</th></tr>
              </thead>
              <tbody className="divide-y divide-navy-900/5">
                {assets.map((a) => (
                  <tr key={a.id} className="hover:bg-navy-900/[0.02]">
                    <td className="px-4 py-3 font-semibold text-navy-900">{a.name}</td>
                    <td className="px-4 py-3 text-navy-600">{a.roomNumber || '—'}</td>
                    <td className="px-4 py-3 text-navy-600">{a.category}</td>
                    <td className="px-4 py-3 text-navy-600">{a.quantity}</td>
                    <td className="px-4 py-3"><span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">{a.condition}</span></td>
                    <td className="px-4 py-3 text-right"><button onClick={() => onDeleteAsset(a.id)} className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50" aria-label="Sil"><Trash2 className="h-3.5 w-3.5" /></button></td>
                  </tr>
                ))}
                {!assets.length && <tr><td colSpan={6} className="px-4 py-10 text-center text-navy-400">Demirbaş kaydı yok.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {(showMaintenance || showAsset) && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-navy-900/10 px-5 py-4">
              <h2 className="font-display text-lg font-bold text-navy-900">{showMaintenance ? 'Yeni Bakım Talebi' : 'Yeni Demirbaş'}</h2>
              <button onClick={() => { setShowMaintenance(false); setShowAsset(false); }} className="rounded-lg p-1.5 text-navy-400 hover:bg-navy-900/5">✕</button>
            </div>
            {showMaintenance ? (
              <form onSubmit={submitMaintenance} className="space-y-3.5 p-5">
                <div className="grid grid-cols-2 gap-3">
                  <div><label className={labelCls}>Oda no</label><input className={inputCls} value={mForm.roomNumber} onChange={(e) => setMForm({ ...mForm, roomNumber: e.target.value })} /></div>
                  <div><label className={labelCls}>Kategori</label><select className={inputCls} value={mForm.category} onChange={(e) => setMForm({ ...mForm, category: e.target.value })}><option>Tesisat</option><option>Elektrik</option><option>Isıtma</option><option>İnternet</option><option>Temizlik</option><option>Diğer</option></select></div>
                </div>
                <div><label className={labelCls}>Başlık *</label><input required className={inputCls} value={mForm.title} onChange={(e) => setMForm({ ...mForm, title: e.target.value })} /></div>
                <div><label className={labelCls}>Açıklama</label><textarea rows={3} className={inputCls} value={mForm.description} onChange={(e) => setMForm({ ...mForm, description: e.target.value })} /></div>
                <div><label className={labelCls}>Öncelik</label><select className={inputCls} value={mForm.priority} onChange={(e) => setMForm({ ...mForm, priority: e.target.value })}><option>Düşük</option><option>Normal</option><option>Yüksek</option></select></div>
                <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 py-3 text-sm font-bold text-white disabled:opacity-60">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Kaydet</button>
              </form>
            ) : (
              <form onSubmit={submitAsset} className="space-y-3.5 p-5">
                <div><label className={labelCls}>Demirbaş adı *</label><input required className={inputCls} value={aForm.name} onChange={(e) => setAForm({ ...aForm, name: e.target.value })} placeholder="Çalışma masası" /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className={labelCls}>Oda no</label><input className={inputCls} value={aForm.roomNumber} onChange={(e) => setAForm({ ...aForm, roomNumber: e.target.value })} /></div>
                  <div><label className={labelCls}>Adet</label><input type="number" min={1} className={inputCls} value={aForm.quantity} onChange={(e) => setAForm({ ...aForm, quantity: e.target.value })} /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className={labelCls}>Kategori</label><select className={inputCls} value={aForm.category} onChange={(e) => setAForm({ ...aForm, category: e.target.value })}><option>Mobilya</option><option>Elektronik</option><option>Beyaz Eşya</option><option>Tekstil</option><option>Diğer</option></select></div>
                  <div><label className={labelCls}>Durum</label><select className={inputCls} value={aForm.condition} onChange={(e) => setAForm({ ...aForm, condition: e.target.value })}><option>Sağlam</option><option>Yıpranmış</option><option>Arızalı</option></select></div>
                </div>
                <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 py-3 text-sm font-bold text-white disabled:opacity-60">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Kaydet</button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
