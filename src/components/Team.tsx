import React, { useState } from 'react';
import { Users, Plus, Trash2, Loader2, ShieldCheck, KeyRound } from 'lucide-react';
import type { Role, TeamUser } from '../types';

const inputCls =
  'w-full rounded-xl border border-navy-900/15 bg-white px-3.5 py-2.5 text-sm text-navy-900 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20';
const labelCls = 'mb-1.5 block text-xs font-bold uppercase tracking-wide text-navy-500';

export const ROLE_LABELS: Record<string, string> = {
  manager: 'Yurt Müdürü',
  accounting: 'Muhasebe',
  reception: 'Danışma / Resepsiyon',
  technical: 'Teknik Servis',
  super_admin: 'Süper Admin',
};

export default function Team({
  users,
  currentUser,
  onCreate,
  onUpdate,
  onDelete,
}: {
  users: TeamUser[];
  currentUser: { id: number | string; role: string };
  onCreate: (u: any) => Promise<void>;
  onUpdate: (id: number, patch: any) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ fullName: '', username: '', email: '', role: 'reception', password: '' });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await onCreate(form);
      setOpen(false);
      setForm({ fullName: '', username: '', email: '', role: 'reception', password: '' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-900">Personel &amp; Yetki Yönetimi</h1>
          <p className="mt-1 text-sm text-navy-500">Müdür, muhasebe, danışma ve teknik personel için rol bazlı erişim tanımlayın.</p>
        </div>
        <button onClick={() => setOpen(true)} className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-navy-800">
          <Plus className="h-4 w-4" /> Personel Ekle
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        {Object.entries(ROLE_LABELS).filter(([r]) => r !== 'super_admin').map(([role, label]) => (
          <div key={role} className="rounded-2xl border border-navy-900/10 bg-white p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-navy-400">{label}</p>
            <p className="mt-1 font-display text-2xl font-extrabold text-navy-900">{users.filter((u) => u.role === role).length}</p>
          </div>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-navy-900/10 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-sm">
            <thead className="bg-navy-900/[0.03] text-left text-xs uppercase tracking-wide text-navy-500">
              <tr><th className="px-4 py-3">Personel</th><th className="px-4 py-3">Kullanıcı adı</th><th className="px-4 py-3">Rol</th><th className="px-4 py-3">Durum</th><th className="px-4 py-3 text-right">İşlem</th></tr>
            </thead>
            <tbody className="divide-y divide-navy-900/5">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-navy-900/[0.02]">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-900 text-xs font-bold text-white">{u.fullName.slice(0, 2).toUpperCase()}</span>
                      <div>
                        <p className="font-semibold text-navy-900">{u.fullName}</p>
                        <p className="text-[11px] text-navy-400">{u.email || '—'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-navy-600">@{u.username}</td>
                  <td className="px-4 py-3">
                    <select
                      value={u.role}
                      disabled={u.id === currentUser.id}
                      onChange={(e) => onUpdate(u.id, { role: e.target.value as Role })}
                      className="rounded-lg border border-navy-900/15 bg-white px-2 py-1 text-xs font-semibold text-navy-700 disabled:opacity-50"
                    >
                      <option value="manager">Yurt Müdürü</option>
                      <option value="accounting">Muhasebe</option>
                      <option value="reception">Danışma</option>
                      <option value="technical">Teknik</option>
                    </select>
                  </td>
                  <td className="px-4 py-3"><span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${u.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>{u.status === 'active' ? 'Aktif' : 'Pasif'}</span></td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => {
                          const pw = window.prompt(`@${u.username} için yeni şifre (en az 6 karakter):`);
                          if (pw && pw.length >= 6) onUpdate(u.id, { password: pw });
                          else if (pw) alert('Şifre en az 6 karakter olmalı.');
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-navy-900/15 px-2 py-1.5 text-xs font-semibold text-navy-600 hover:bg-navy-900/5"
                      >
                        <KeyRound className="h-3.5 w-3.5" /> Şifre
                      </button>
                      <button
                        onClick={() => { if (u.id !== currentUser.id) onDelete(u.id); }}
                        disabled={u.id === currentUser.id}
                        className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 disabled:opacity-30"
                        aria-label="Sil"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!users.length && <tr><td colSpan={5} className="px-4 py-10 text-center text-navy-400">Personel kaydı yok.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-navy-900/10 px-5 py-4">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-navy-900"><Users className="h-5 w-5 text-brand-500" /> Personel Ekle</h2>
              <button onClick={() => setOpen(false)} className="rounded-lg p-1.5 text-navy-400 hover:bg-navy-900/5">✕</button>
            </div>
            <form onSubmit={submit} className="space-y-3.5 p-5">
              <div><label className={labelCls}>Ad soyad *</label><input required className={inputCls} value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className={labelCls}>Kullanıcı adı *</label><input required className={inputCls} value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} /></div>
                <div><label className={labelCls}>Rol</label><select className={inputCls} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}><option value="manager">Yurt Müdürü</option><option value="accounting">Muhasebe</option><option value="reception">Danışma</option><option value="technical">Teknik</option></select></div>
              </div>
              <div><label className={labelCls}>E-posta</label><input type="email" className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              <div><label className={labelCls}>Şifre *</label><input required type="password" className={inputCls} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
              <div className="flex items-start gap-2 rounded-xl bg-navy-900/[0.03] p-3 text-xs text-navy-500">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                Roller yalnızca ilgili modüllere erişim sağlar. Yetkiler oturum açtığında uygulanır.
              </div>
              <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 py-3 text-sm font-bold text-white disabled:opacity-60">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Kaydet</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
