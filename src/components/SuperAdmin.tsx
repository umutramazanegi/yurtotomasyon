import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2, Plus, RefreshCw, LogOut, CalendarPlus, PauseCircle, PlayCircle,
  Search, Settings2, LayoutDashboard, Mail, Phone, MapPin, X, Loader2, CheckCircle2, AlertTriangle, BellRing, Trash2,
  Sparkles, XCircle,
} from 'lucide-react';
import { Brand } from './Brand';
import { useI18n } from '../i18n';
import {
  superProperties, superCreateProperty, superExtendLicense, superSetStatus,
  superSiteSettings, superSaveSiteSettings, superPlanRequests, superUpdatePlanRequest, superDeleteProperty,
  superGrantTempAccess, superRevokeTempAccess,
} from '../api';
import type { PlanRequest, SessionData, SiteSettings, SuperProperty } from '../types';

const PLAN_OPTIONS = [
  { key: 'monthly', label: 'Aylık (30 gün)' },
  { key: 'quarterly', label: '3 Aylık (90 gün)' },
  { key: 'semiannual', label: '6 Aylık (180 gün)' },
  { key: 'yearly', label: 'Yıllık (365 gün)' },
  { key: 'trial', label: 'Deneme (7 gün)' },
];

function daysBadge(days: number) {
  if (days < 0) return 'bg-rose-50 text-rose-700 ring-rose-200';
  if (days <= 5) return 'bg-amber-50 text-amber-700 ring-amber-200';
  if (days <= 30) return 'bg-sky-50 text-sky-700 ring-sky-200';
  return 'bg-emerald-50 text-emerald-700 ring-emerald-200';
}

const TEMP_PRESETS = [2, 24, 48, 72];

function remainingLabel(until?: string | null) {
  if (!until) return '0 saat';
  const ms = new Date(until).getTime() - Date.now();
  if (!Number.isFinite(ms) || ms <= 0) return '0 saat';
  const totalMinutes = Math.ceil(ms / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours <= 0) return `${mins} dk`;
  return mins > 0 ? `${hours} saat ${mins} dk` : `${hours} saat`;
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-navy-900/10 px-5 py-4">
          <h2 className="font-display text-lg font-bold text-navy-900">{title}</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 text-navy-400 hover:bg-navy-900/5 hover:text-navy-800" aria-label="Kapat">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

const inputCls =
  'w-full rounded-xl border border-navy-900/15 bg-white px-3.5 py-2.5 text-sm text-navy-900 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20';
const labelCls = 'mb-1.5 block text-xs font-bold uppercase tracking-wide text-navy-500';

export default function SuperAdmin({
  session,
  onLogout,
}: {
  session: SessionData;
  onLogout: () => void;
}) {
  const { t } = useI18n();
  const [tab, setTab] = useState<'properties' | 'requests' | 'settings'>('properties');
  const [rows, setRows] = useState<SuperProperty[]>([]);
  const [planRequests, setPlanRequests] = useState<PlanRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({ name: '', email: '', phone: '', city: '', plan: 'trial', adminUsername: '', adminPassword: '', adminFullName: '' });
  const [licenseFor, setLicenseFor] = useState<SuperProperty | null>(null);
  const [licenseForm, setLicenseForm] = useState({ plan: 'monthly', days: '', note: '' });
  const [busy, setBusy] = useState(false);
  const [tempFor, setTempFor] = useState<SuperProperty | null>(null);
  const [tempPreset, setTempPreset] = useState<number | 'custom'>(2);
  const [tempCustomHours, setTempCustomHours] = useState('');
  const [tempNote, setTempNote] = useState('');
  const [tempBusy, setTempBusy] = useState(false);

  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [settingsDirty, setSettingsDirty] = useState(false);

  const flash = (kind: 'ok' | 'err', text: string) => {
    setToast({ kind, text });
    setTimeout(() => setToast(null), 3500);
  };

  const load = async () => {
    setLoading(true);
    try {
      setRows(await superProperties());
    } catch (e: any) {
      flash('err', e.message);
    } finally {
      setLoading(false);
    }
  };

  const loadRequests = async () => {
    try {
      setPlanRequests(await superPlanRequests());
    } catch (e: any) {
      flash('err', e.message);
    }
  };

  useEffect(() => {
    load();
    loadRequests();
    superSiteSettings().then(setSettings).catch(() => {});
  }, []);

  const updatePlanRequest = async (id: number, data: { status?: string; apply?: boolean }) => {
    if (data.apply && !confirm('Bu talep onaylanacak ve işletmenin lisansı istenen pakete göre güncellenecek. Devam edilsin mi?')) return;
    try {
      await superUpdatePlanRequest(id, data);
      flash('ok', data.apply ? 'Talep onaylandı ve lisans uygulandı.' : 'Talep güncellendi.');
      await loadRequests();
      await load();
    } catch (e: any) {
      flash('err', e.message);
    }
  };

  const removeProperty = async (row: SuperProperty) => {
    if (!confirm(`${row.name} işletmesi ve tüm verileri kalıcı olarak silinsin mi? Bu işlem geri alınamaz.`)) return;
    try {
      await superDeleteProperty(row.id);
      flash('ok', 'İşletme kalıcı olarak silindi.');
      await load();
      await loadRequests();
    } catch (e: any) {
      flash('err', e.message);
    }
  };

  const filtered = useMemo(
    () =>
      rows.filter(
        (r) =>
          !search ||
          r.name.toLowerCase().includes(search.toLowerCase()) ||
          r.email.toLowerCase().includes(search.toLowerCase()) ||
          r.code.toLowerCase().includes(search.toLowerCase())
      ),
    [rows, search]
  );

  const totals = useMemo(
    () => ({
      properties: rows.length,
      students: rows.reduce((a, r) => a + r.students, 0),
      beds: rows.reduce((a, r) => a + r.bedCapacity, 0),
      expired: rows.filter((r) => r.license.expired).length,
    }),
    [rows]
  );

  const submitCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await superCreateProperty(createForm);
      setCreateOpen(false);
      setCreateForm({ name: '', email: '', phone: '', city: '', plan: 'trial', adminUsername: '', adminPassword: '', adminFullName: '' });
      flash('ok', 'İşletme oluşturuldu.');
      load();
    } catch (err: any) {
      flash('err', err.message);
    } finally {
      setBusy(false);
    }
  };

  const submitLicense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!licenseFor) return;
    setBusy(true);
    try {
      await superExtendLicense(licenseFor.id, licenseForm.plan, licenseForm.days ? Number(licenseForm.days) : undefined, licenseForm.note);
      setLicenseFor(null);
      flash('ok', 'Lisans güncellendi. Kilitli hesap anında açıldı.');
      load();
    } catch (err: any) {
      flash('err', err.message);
    } finally {
      setBusy(false);
    }
  };

  const openTemp = (row: SuperProperty) => {
    setTempFor(row);
    setTempPreset(2);
    setTempCustomHours('');
    setTempNote('');
  };

  const submitTemp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tempFor) return;
    const hours = tempPreset === 'custom' ? Number(tempCustomHours) : tempPreset;
    if (!Number.isFinite(hours) || hours <= 0) {
      flash('err', 'Geçerli bir süre girin.');
      return;
    }
    if (hours > 24 * 90) {
      flash('err', 'En fazla 90 gün (2160 saat) açılabilir.');
      return;
    }
    setTempBusy(true);
    try {
      await superGrantTempAccess(tempFor.id, { hours, note: tempNote.trim() || undefined });
      flash('ok', `${tempFor.name} için tüm özellikler ${hours} saat açıldı.`);
      setTempFor(null);
      await load();
    } catch (err: any) {
      flash('err', err.message);
    } finally {
      setTempBusy(false);
    }
  };

  const revokeTemp = async (row: SuperProperty) => {
    if (!confirm(`${row.name} için VIP Demo erken kapatılsın mı? Tüm özellikler tekrar normal paket limitlerine döner.`)) return;
    try {
      await superRevokeTempAccess(row.id);
      flash('ok', 'VIP Demo kapatıldı; müşteri normal paket limitlerine döndü.');
      await load();
    } catch (e: any) {
      flash('err', e.message);
    }
  };

  const toggleStatus = async (row: SuperProperty) => {
    try {
      await superSetStatus(row.id, row.status === 'active' ? 'suspended' : 'active');
      flash('ok', row.status === 'active' ? 'Hesap askıya alındı.' : 'Hesap yeniden aktif.');
      load();
    } catch (e: any) {
      flash('err', e.message);
    }
  };

  const saveSettings = async () => {
    if (!settings) return;
    setBusy(true);
    try {
      await superSaveSiteSettings(settings);
      flash('ok', 'Site ve vitrin ayarları kaydedildi.');
      setSettingsDirty(false);
    } catch (e: any) {
      flash('err', e.message);
    } finally {
      setBusy(false);
    }
  };

  const setSetting = (key: string, value: string) => {
    setSettings((s) => (s ? { ...s, [key]: value } : s));
    setSettingsDirty(true);
  };

  const [maintenanceBusy, setMaintenanceBusy] = useState(false);
  const toggleMaintenance = async () => {
    if (!settings || maintenanceBusy) return;
    const next = settings.maintenance_mode === '1' ? '0' : '1';
    setMaintenanceBusy(true);
    try {
      await superSaveSiteSettings({ maintenance_mode: next, maintenance_message: settings.maintenance_message || '' });
      setSettings((s) => (s ? { ...s, maintenance_mode: next } : s));
      flash('ok', next === '1' ? 'Bakım modu açıldı. Ziyaretçiler bakım ekranı görüyor.' : 'Bakım modu kapatıldı. Site yeniden yayında.');
    } catch (e: any) {
      flash('err', e.message);
    } finally {
      setMaintenanceBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-paper">
      {/* top bar */}
      <header className="sticky top-0 z-40 border-b border-navy-900/10 bg-navy-950 text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-3 sm:px-8">
          <div className="flex items-center gap-3">
            <Brand dark compact />
            <div className="hidden sm:block">
              <p className="font-display text-sm font-bold">Süper Admin</p>
              <p className="text-[11px] text-navy-100/50">{session.user.email || session.user.username}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button onClick={() => setTab('properties')} className={`rounded-xl px-3 py-2 text-sm font-semibold ${tab === 'properties' ? 'bg-white/10 text-white' : 'text-navy-100/60 hover:text-white'}`}>
              <LayoutDashboard className="mr-1.5 inline h-4 w-4" /> İşletmeler
            </button>
            <button onClick={() => { setTab('requests'); loadRequests(); }} className={`rounded-xl px-3 py-2 text-sm font-semibold ${tab === 'requests' ? 'bg-white/10 text-white' : 'text-navy-100/60 hover:text-white'}`}>
              <BellRing className="mr-1.5 inline h-4 w-4" /> Talepler{planRequests.filter((r) => r.status === 'pending').length ? ` (${planRequests.filter((r) => r.status === 'pending').length})` : ''}
            </button>
            <button onClick={() => setTab('settings')} className={`rounded-xl px-3 py-2 text-sm font-semibold ${tab === 'settings' ? 'bg-white/10 text-white' : 'text-navy-100/60 hover:text-white'}`}>
              <Settings2 className="mr-1.5 inline h-4 w-4" /> Site Ayarları
            </button>
            <button onClick={onLogout} className="ml-1 rounded-xl border border-white/10 p-2 text-navy-100/70 hover:bg-white/10 hover:text-white" aria-label="Çıkış">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {toast && (
        <div className={`fixed right-5 top-20 z-[90] flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold shadow-lg ${toast.kind === 'ok' ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'}`}>
          {toast.kind === 'ok' ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
          {toast.text}
        </div>
      )}

      <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        {tab === 'properties' ? (
          <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ['İşletme', totals.properties, Building2],
                ['Aktif misafir', totals.students, LayoutDashboard],
                ['Toplam yatak', totals.beds, CalendarPlus],
                ['Süresi dolmuş', totals.expired, AlertTriangle],
              ].map(([label, value, Icon]: any, i) => (
                <div key={i} className="rounded-2xl border border-navy-900/10 bg-white p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wide text-navy-400">{label}</p>
                    <Icon className="h-4 w-4 text-brand-500" />
                  </div>
                  <p className="mt-2 font-display text-2xl font-extrabold text-navy-900">{value}</p>
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <div className="relative w-full max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-navy-400" />
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="İşletme, e-posta veya kod ara" className={`${inputCls} pl-9`} />
              </div>
              <div className="flex gap-2">
                <button onClick={load} className="inline-flex items-center gap-1.5 rounded-xl border border-navy-900/15 bg-white px-3.5 py-2.5 text-sm font-semibold text-navy-700 hover:bg-navy-900/5">
                  <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Yenile
                </button>
                <button onClick={() => setCreateOpen(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-3.5 py-2.5 text-sm font-bold text-white hover:bg-navy-800">
                  <Plus className="h-4 w-4" /> Yeni İşletme
                </button>
              </div>
            </div>

            <div className="mt-4 overflow-hidden rounded-2xl border border-navy-900/10 bg-white">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-sm">
                  <thead className="bg-navy-900/[0.03] text-left text-xs uppercase tracking-wide text-navy-500">
                    <tr>
                      <th className="px-4 py-3">İşletme</th>
                      <th className="px-4 py-3">Kayıtlı e-posta</th>
                      <th className="px-4 py-3">Paket</th>
                      <th className="px-4 py-3">Kalan gün</th>
                      <th className="px-4 py-3">Doluluk</th>
                      <th className="px-4 py-3">Durum</th>
                      <th className="px-4 py-3 text-right">İşlem</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-navy-900/5">
                    {filtered.map((r) => (
                      <tr key={r.id} className="hover:bg-navy-900/[0.02]">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-navy-900">{r.name}</p>
                          <p className="font-mono text-[11px] text-navy-400">{r.code} · {r.city || '—'}</p>
                        </td>
                        <td className="px-4 py-3 text-navy-600">
                          <span className="inline-flex items-center gap-1.5"><Mail className="h-3.5 w-3.5 text-navy-300" /> {r.email}</span>
                        </td>
                        <td className="px-4 py-3 font-medium text-navy-700">
                          <div>{r.license.planName}</div>
                          {r.license.hasFullAccess && (
                            <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 ring-1 ring-amber-300">
                              <Sparkles className="h-3 w-3" /> VIP Demo Aktif ({remainingLabel(r.license.tempFullAccessUntil)} kaldı)
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${r.license.hasFullAccess ? 'bg-amber-50 text-amber-700 ring-amber-200' : daysBadge(r.license.daysRemaining)}`}>
                            {r.license.hasFullAccess ? 'Sınırsız' : r.license.expired ? 'Süresi doldu' : `${r.license.daysRemaining} gün`}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-navy-600">
                          {r.occupiedBeds}/{r.bedCapacity} yatak · {r.students} kişi
                        </td>
                        <td className="px-4 py-3">
                          <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${r.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                            {r.status === 'active' ? 'Aktif' : 'Askıda'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            {r.license.hasFullAccess ? (
                              <button
                                onClick={() => revokeTemp(r)}
                                className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2.5 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-200"
                              >
                                <XCircle className="h-3.5 w-3.5" /> Erken Kapat
                              </button>
                            ) : (
                              <button
                                onClick={() => openTemp(r)}
                                className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-amber-700 hover:bg-amber-100"
                              >
                                <Sparkles className="h-3.5 w-3.5" /> Tüm Özellikleri Aç
                              </button>
                            )}
                            <button
                              onClick={() => { setLicenseFor(r); setLicenseForm({ plan: 'monthly', days: '', note: '' }); }}
                              className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2.5 py-1.5 text-xs font-bold text-brand-700 hover:bg-brand-100"
                            >
                              <CalendarPlus className="h-3.5 w-3.5" /> Lisans Yükselt
                            </button>
                            <button
                              onClick={() => toggleStatus(r)}
                              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold ${r.status === 'active' ? 'bg-rose-50 text-rose-700 hover:bg-rose-100' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}`}
                            >
                              {r.status === 'active' ? <PauseCircle className="h-3.5 w-3.5" /> : <PlayCircle className="h-3.5 w-3.5" />}
                              {r.status === 'active' ? 'Askıya Al' : 'Aç'}
                            </button>
                            <button
                              onClick={() => removeProperty(r)}
                              title="İşletmeyi kalıcı sil"
                              className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {!filtered.length && (
                      <tr>
                        <td colSpan={7} className="px-4 py-10 text-center text-navy-400">
                          {loading ? t('common.loading') : 'Kayıt bulunamadı.'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : tab === 'requests' ? (
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-navy-900">Paket Değişikliği Talepleri</h2>
                <p className="mt-1 text-sm text-navy-500">İşletmelerin yükseltme ve düşürme talepleri. Ödemeyi aldıktan sonra “Onayla ve uygula” ile lisansı güncelleyin.</p>
              </div>
              <button onClick={loadRequests} className="inline-flex items-center gap-1.5 rounded-xl border border-navy-900/15 bg-white px-3.5 py-2.5 text-sm font-semibold text-navy-700 hover:bg-navy-900/5">
                <RefreshCw className="h-4 w-4" /> Yenile
              </button>
            </div>
            <div className="overflow-hidden rounded-2xl border border-navy-900/10 bg-white">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[980px] text-sm">
                  <thead className="bg-navy-900/[0.03] text-left text-xs uppercase tracking-wide text-navy-500">
                    <tr>
                      <th className="px-4 py-3">İşletme</th>
                      <th className="px-4 py-3">İstenen</th>
                      <th className="px-4 py-3">Mevcut</th>
                      <th className="px-4 py-3">Not</th>
                      <th className="px-4 py-3">Tarih</th>
                      <th className="px-4 py-3">Durum</th>
                      <th className="px-4 py-3 text-right">İşlem</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-navy-900/5">
                    {planRequests.map((r) => (
                      <tr key={r.id} className="hover:bg-navy-900/[0.02]">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-navy-900">{r.property_name}</p>
                          <p className="font-mono text-[11px] text-navy-400">{r.property_code} · {r.property_email}</p>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700">{r.requested_plan}</span>
                            <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${r.request_type === 'downgrade' ? 'bg-slate-100 text-slate-600' : 'bg-emerald-50 text-emerald-700'}`}>
                              {r.request_type === 'downgrade' ? 'Düşürme' : 'Yükseltme'}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-navy-600">{r.current_plan || '—'}</td>
                        <td className="max-w-[220px] px-4 py-3 text-xs text-navy-500">{r.note || '—'}</td>
                        <td className="px-4 py-3 text-xs text-navy-400">{new Date(r.created_at).toLocaleString('tr-TR')}</td>
                        <td className="px-4 py-3">
                          <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${r.status === 'pending' ? 'bg-amber-50 text-amber-700' : r.status === 'contacted' ? 'bg-sky-50 text-sky-700' : 'bg-slate-100 text-slate-600'}`}>
                            {r.status === 'pending' ? 'Bekliyor' : r.status === 'contacted' ? 'İletişimde' : 'Kapatıldı'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          {r.status !== 'closed' && (
                            <button onClick={() => updatePlanRequest(r.id, { apply: true })} className="mr-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100">
                              Onayla ve uygula
                            </button>
                          )}
                          {r.status !== 'contacted' && r.status !== 'closed' && (
                            <button onClick={() => updatePlanRequest(r.id, { status: 'contacted' })} className="mr-1 rounded-lg bg-brand-50 px-2.5 py-1.5 text-xs font-bold text-brand-700 hover:bg-brand-100">
                              İletişime geçtim
                            </button>
                          )}
                          {r.status !== 'closed' && (
                            <button onClick={() => updatePlanRequest(r.id, { status: 'closed' })} className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-200">
                              Kapat
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                    {!planRequests.length && (
                      <tr><td colSpan={7} className="px-4 py-10 text-center text-navy-400">Henüz talep yok.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
            <div className="rounded-2xl border border-navy-900/10 bg-white p-6">
              <h2 className="font-display text-xl font-bold text-navy-900">Site &amp; Vitrin Ayarları</h2>
              <p className="mt-1 text-sm text-navy-500">Anasayfa, iletişim ve yasal metinler buradan yönetilir. Kod yazmanız gerekmez.</p>

              <div className={`mt-5 rounded-2xl border p-4 ${settings?.maintenance_mode === '1' ? 'border-red-300 bg-red-50' : 'border-navy-900/10 bg-paper/60'}`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 font-display text-sm font-bold text-navy-900">
                      Bakım Modu
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${settings?.maintenance_mode === '1' ? 'bg-red-600 text-white' : 'bg-emerald-100 text-emerald-700'}`}>
                        {settings?.maintenance_mode === '1' ? 'AÇIK' : 'KAPALI'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-navy-500">Açıkken ziyaretçiler bakım ekranı görür; süper admin paneli etkilenmez.</p>
                  </div>
                  <button
                    type="button"
                    onClick={toggleMaintenance}
                    disabled={maintenanceBusy}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50 ${settings?.maintenance_mode === '1' ? 'bg-navy-900 hover:bg-navy-800' : 'bg-amber-600 hover:bg-amber-700'}`}
                  >
                    {maintenanceBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                    {settings?.maintenance_mode === '1' ? 'Bakım Modunu Kapat' : 'Bakım Modunu Aç'}
                  </button>
                </div>
                <div className="mt-3">
                  <label className={labelCls}>Bakım mesajı</label>
                  <textarea rows={2} className={inputCls} value={settings?.maintenance_message || ''} onChange={(e) => setSetting('maintenance_message', e.target.value)} />
                </div>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div><label className={labelCls}>Site adı</label><input className={inputCls} value={settings?.siteName || ''} onChange={(e) => setSetting('siteName', e.target.value)} /></div>
                <div><label className={labelCls}>Alt başlık</label><input className={inputCls} value={settings?.siteSubtitle || ''} onChange={(e) => setSetting('siteSubtitle', e.target.value)} /></div>
                <div><label className={labelCls}>WhatsApp (905XXXXXXXXX)</label><input className={inputCls} value={settings?.whatsapp || ''} onChange={(e) => setSetting('whatsapp', e.target.value)} /></div>
                <div><label className={labelCls}>Telefon</label><input className={inputCls} value={settings?.phone || ''} onChange={(e) => setSetting('phone', e.target.value)} /></div>
                <div><label className={labelCls}>E-posta</label><input className={inputCls} value={settings?.email || ''} onChange={(e) => setSetting('email', e.target.value)} /></div>
                <div><label className={labelCls}>Çalışma saatleri</label><input className={inputCls} value={settings?.workingHours || ''} onChange={(e) => setSetting('workingHours', e.target.value)} /></div>
                <div className="sm:col-span-2"><label className={labelCls}>Adres</label><input className={inputCls} value={settings?.address || ''} onChange={(e) => setSetting('address', e.target.value)} /></div>
                <div className="sm:col-span-2"><label className={labelCls}>Hakkımızda metni</label><textarea rows={5} className={inputCls} value={settings?.about || ''} onChange={(e) => setSetting('about', e.target.value)} /></div>
                <div className="sm:col-span-2"><label className={labelCls}>KVKK Aydınlatma Metni</label><textarea rows={5} className={inputCls} value={settings?.kvkk_text || ''} onChange={(e) => setSetting('kvkk_text', e.target.value)} /></div>
                <div className="sm:col-span-2"><label className={labelCls}>Çerez Politikası</label><textarea rows={4} className={inputCls} value={settings?.cookie_policy_text || ''} onChange={(e) => setSetting('cookie_policy_text', e.target.value)} /></div>
                <div className="sm:col-span-2"><label className={labelCls}>Gizlilik Politikası</label><textarea rows={4} className={inputCls} value={settings?.privacy_policy_text || ''} onChange={(e) => setSetting('privacy_policy_text', e.target.value)} /></div>
                <div className="sm:col-span-2"><label className={labelCls}>Kullanım Koşulları</label><textarea rows={4} className={inputCls} value={settings?.terms_text || ''} onChange={(e) => setSetting('terms_text', e.target.value)} /></div>
              </div>

              <div className="mt-6 rounded-2xl border border-navy-900/10 bg-paper/60 p-4">
                <h3 className="font-display text-sm font-bold text-navy-900">E-posta (SMTP) Ayarları</h3>
                <p className="mt-1 text-xs text-navy-500">Doğrulama kodları ve iletişim bildirimleri bu ayarlarla gönderilir. Boş bırakılırsa kodlar sunucu konsoluna yazılır (geliştirme).</p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div><label className={labelCls}>SMTP Host</label><input className={inputCls} value={settings?.smtp_host || ''} onChange={(e) => setSetting('smtp_host', e.target.value)} placeholder="mail.polimersoft.com" /></div>
                  <div><label className={labelCls}>SMTP Port</label><input className={inputCls} value={settings?.smtp_port || ''} onChange={(e) => setSetting('smtp_port', e.target.value)} placeholder="587" /></div>
                  <div><label className={labelCls}>SMTP Kullanıcı</label><input className={inputCls} value={settings?.smtp_user || ''} onChange={(e) => setSetting('smtp_user', e.target.value)} placeholder="info@polimersoft.com" /></div>
                  <div><label className={labelCls}>SMTP Şifre</label><input type="password" className={inputCls} value={settings?.smtp_pass || ''} onChange={(e) => setSetting('smtp_pass', e.target.value)} placeholder="••••••••" /></div>
                  <div className="sm:col-span-2"><label className={labelCls}>Gönderen (From)</label><input className={inputCls} value={settings?.smtp_from || ''} onChange={(e) => setSetting('smtp_from', e.target.value)} placeholder="Polimersoft <info@polimersoft.com>" /></div>
                  <div className="sm:col-span-2">
                    <label className="flex items-center gap-2 text-sm text-navy-700">
                      <input type="checkbox" checked={settings?.smtp_secure === '1'} onChange={(e) => setSetting('smtp_secure', e.target.checked ? '1' : '0')} className="h-4 w-4 accent-brand-500" />
                      Güvenli bağlantı (SSL/TLS — port 465 için)
                    </label>
                  </div>
                </div>
                <p className="mt-3 text-xs text-navy-400">Not: CAPTCHA gizli anahtarları güvenlik gereği yalnızca sunucu ortam değişkenleri ile (.env) verilmelidir: TURNSTILE_SECRET_KEY / RECAPTCHA_SECRET_KEY. Anahtar yoksa yerleşik SVG matematik CAPTCHA otomatik devrededir.</p>
              </div>

              <div className="mt-6 flex items-center gap-3">
                <button onClick={saveSettings} disabled={busy || !settingsDirty} className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-navy-800 disabled:opacity-50">
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} Kaydet
                </button>
                {settingsDirty && <span className="text-xs font-medium text-amber-600">Kaydedilmemiş değişiklikler var.</span>}
              </div>
            </div>

            <aside className="space-y-3">
              <div className="rounded-2xl border border-navy-900/10 bg-white p-5">
                <h3 className="flex items-center gap-2 font-display text-sm font-bold text-navy-900"><Settings2 className="h-4 w-4 text-brand-500" /> İpucu</h3>
                <p className="mt-2 text-sm leading-relaxed text-navy-500">WhatsApp numarasını ülke koduyla, boşluksuz yazın. Örnek: 905551112233. Paket kartlarındaki butonlar bu numaraya yönlenir.</p>
              </div>
              <div className="rounded-2xl border border-navy-900/10 bg-navy-950 p-5 text-white">
                <h3 className="font-display text-sm font-bold">Yasal metinler</h3>
                <p className="mt-2 text-xs leading-relaxed text-navy-100/60">Veri sorumlusu tüm metinlerde yalnızca “Polimersoft” olarak geçmelidir. Şirket unvanı veya şahıs adı eklemeyin.</p>
              </div>
            </aside>
          </div>
        )}
      </main>

      {createOpen && (
        <Modal title="Yeni İşletme Ekle" onClose={() => setCreateOpen(false)}>
          <form onSubmit={submitCreate} className="space-y-3.5">
            <div><label className={labelCls}>İşletme adı *</label><input required className={inputCls} value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className={labelCls}>E-posta *</label><input required type="email" className={inputCls} value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} /></div>
              <div><label className={labelCls}>Telefon</label><input className={inputCls} value={createForm.phone} onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className={labelCls}>Şehir</label><input className={inputCls} value={createForm.city} onChange={(e) => setCreateForm({ ...createForm, city: e.target.value })} /></div>
              <div>
                <label className={labelCls}>Başlangıç paketi</label>
                <select className={inputCls} value={createForm.plan} onChange={(e) => setCreateForm({ ...createForm, plan: e.target.value })}>
                  {PLAN_OPTIONS.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
                </select>
              </div>
            </div>
            <div className="rounded-xl border border-navy-900/10 bg-paper/60 p-3">
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-navy-500">Yönetici hesabı</p>
              <div className="space-y-3">
                <div><label className={labelCls}>Kullanıcı adı (boşsa e-posta)</label><input className={inputCls} value={createForm.adminUsername} onChange={(e) => setCreateForm({ ...createForm, adminUsername: e.target.value })} /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className={labelCls}>Ad soyad</label><input className={inputCls} value={createForm.adminFullName} onChange={(e) => setCreateForm({ ...createForm, adminFullName: e.target.value })} /></div>
                  <div><label className={labelCls}>Şifre</label><input className={inputCls} value={createForm.adminPassword} onChange={(e) => setCreateForm({ ...createForm, adminPassword: e.target.value })} placeholder="Boş bırakılırsa rastgele üretilir" /></div>
                </div>
              </div>
            </div>
            <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 py-3 text-sm font-bold text-white hover:bg-navy-800 disabled:opacity-60">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} İşletmeyi oluştur
            </button>
          </form>
        </Modal>
      )}

      {tempFor && (
        <Modal title={`Tüm Özellikleri Geçici Aç — ${tempFor.name}`} onClose={() => !tempBusy && setTempFor(null)}>
          <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-sm text-amber-900">
            Mevcut paket: <strong>{tempFor.license.planName}</strong> · Bitiş: <strong>{tempFor.license.endDate}</strong>. Müşterinin planı, bitiş tarihi ve deneme paketi değişmez; yalnızca seçilen süre boyunca tüm limitler ve özellikler açılır.
          </div>
          <form onSubmit={submitTemp} className="space-y-4">
            <div>
              <label className={labelCls}>Hazır süre</label>
              <div className="grid grid-cols-4 gap-2">
                {TEMP_PRESETS.map((h) => (
                  <button
                    type="button"
                    key={h}
                    onClick={() => setTempPreset(h)}
                    className={`rounded-xl border px-2 py-2.5 text-sm font-bold transition ${tempPreset === h ? 'border-amber-400 bg-amber-100 text-amber-900' : 'border-navy-900/15 bg-white text-navy-600 hover:bg-navy-900/5'}`}
                  >
                    {h} Saat
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className={labelCls}>Özel süre (saat)</label>
              <input
                type="number"
                min={0.1}
                step="0.5"
                className={inputCls}
                placeholder="Örn: 12"
                value={tempPreset === 'custom' ? tempCustomHours : ''}
                onFocus={() => setTempPreset('custom')}
                onChange={(e) => { setTempPreset('custom'); setTempCustomHours(e.target.value); }}
              />
              <p className="mt-1 text-xs text-navy-400">Hazır seçeneklerden birine tıklarsanız özel süre yerine o süre kullanılır.</p>
            </div>
            <div>
              <label className={labelCls}>Not</label>
              <textarea rows={2} className={inputCls} placeholder="Örn: Demo görüşmesi, müşteri talebi..." value={tempNote} onChange={(e) => setTempNote(e.target.value)} />
            </div>
            <div className="rounded-xl border border-navy-900/10 bg-paper/60 p-3 text-xs text-navy-500">
              Seçilen süre: <strong className="text-navy-800">{tempPreset === 'custom' ? (Number(tempCustomHours) > 0 ? `${Number(tempCustomHours)} saat` : '—') : `${tempPreset} saat`}</strong>
            </div>
            <button disabled={tempBusy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-3 text-sm font-bold text-navy-950 hover:bg-amber-400 disabled:opacity-60">
              {tempBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} Tüm özellikleri aç
            </button>
          </form>
        </Modal>
      )}

      {licenseFor && (
        <Modal title={`Lisans Yükselt / Uzat — ${licenseFor.name}`} onClose={() => setLicenseFor(null)}>
          <div className="mb-4 rounded-xl border border-navy-900/10 bg-paper/70 p-3 text-sm text-navy-600">
            Mevcut paket: <strong>{licenseFor.license.planName}</strong> · Bitiş: <strong>{licenseFor.license.endDate}</strong> ({licenseFor.license.daysRemaining} gün)
          </div>
          <form onSubmit={submitLicense} className="space-y-3.5">
            <div>
              <label className={labelCls}>Paket</label>
              <select className={inputCls} value={licenseForm.plan} onChange={(e) => setLicenseForm({ ...licenseForm, plan: e.target.value })}>
                {PLAN_OPTIONS.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Özel gün (boşsa paket süresi)</label>
              <input type="number" min={1} className={inputCls} placeholder="Örn: 45" value={licenseForm.days} onChange={(e) => setLicenseForm({ ...licenseForm, days: e.target.value })} />
            </div>
            <div><label className={labelCls}>Not</label><input className={inputCls} placeholder="Ödeme referansı vb." value={licenseForm.note} onChange={(e) => setLicenseForm({ ...licenseForm, note: e.target.value })} /></div>
            <p className="text-xs text-navy-400">Süre, mevcut lisans hâlâ geçerliyse bitiş tarihinden itibaren eklenir.</p>
            <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-500 py-3 text-sm font-bold text-navy-950 hover:bg-brand-400 disabled:opacity-60">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarPlus className="h-4 w-4" />} Lisansı kaydet
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}
