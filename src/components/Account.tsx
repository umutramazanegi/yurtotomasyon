import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Crown, Loader2, Trash2, X } from 'lucide-react';
import * as api from '../api';
import type { PlanDef, PlanRequest, SessionData } from '../types';

const PLAN_LABEL: Record<string, string> = {
  trial: 'Deneme',
  monthly: 'Aylık',
  quarterly: '3 Aylık',
  semiannual: '6 Aylık',
  yearly: 'Yıllık',
};

const PLAN_ORDER = ['trial', 'monthly', 'quarterly', 'semiannual', 'yearly'];

export default function Account({ session, onLogout }: { session: SessionData; onLogout: () => void }) {
  const [plans, setPlans] = useState<PlanDef[]>([]);
  const [requests, setRequests] = useState<PlanRequest[]>([]);
  const [target, setTarget] = useState('quarterly');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [ack, setAck] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const license = session.license;
  const currentPlan = license?.plan || 'trial';
  const rank = (id: string) => PLAN_ORDER.indexOf(id);
  const direction = rank(target) > rank(currentPlan) ? 'upgrade' : rank(target) < rank(currentPlan) ? 'downgrade' : 'same';

  const load = async () => {
    try {
      const [p, r] = await Promise.all([api.getPlans(), api.fetchPlanRequests()]);
      setPlans(p);
      setRequests(r);
      const first = p.find((x) => x.key !== 'trial' && x.key !== currentPlan);
      if (first) setTarget((prev) => (prev === currentPlan ? first.key : prev));
    } catch (e: any) {
      setError(e?.message || 'Veriler yüklenemedi.');
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pending = requests.find((r) => r.status === 'pending');

  const submitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setOk(null);
    try {
      const res = await api.createPlanRequest(target, note);
      setOk(res.request_type === 'downgrade' ? 'Düşürme talebiniz alındı. Ekibimiz sizinle iletişime geçecek.' : 'Yükseltme talebiniz alındı. Ekibimiz sizinle iletişime geçecek.');
      setNote('');
      await load();
    } catch (err: any) {
      setError(err?.message || 'Talep gönderilemedi.');
    } finally {
      setBusy(false);
    }
  };

  const cancelRequest = async () => {
    setError(null);
    try {
      await api.cancelPlanRequest();
      setOk('Talep iptal edildi.');
      await load();
    } catch (err: any) {
      setError(err?.message || 'Talep iptal edilemedi.');
    }
  };

  const terminate = async () => {
    setDeleting(true);
    setError(null);
    try {
      await api.deleteAccount();
      onLogout();
    } catch (err: any) {
      setError(err?.message || 'Hesap silinemedi.');
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-navy-900">Hesap &amp; Paket</h1>
        <p className="mt-1 text-sm text-navy-500">Paketinizi yükseltmek veya düşürmek için talep gönderin. Paket değişiklikleri yönetim onayıyla uygulanır.</p>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="rounded p-1 hover:bg-rose-100"><X className="h-4 w-4" /></button>
        </div>
      )}
      {ok && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4" /> {ok}
        </div>
      )}

      <div className="rounded-2xl border border-navy-900/10 bg-white p-6">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-50 text-brand-600"><Crown className="h-5 w-5" /></span>
          <div>
            <p className="font-display text-lg font-bold text-navy-900">{license?.planName || PLAN_LABEL[currentPlan] || currentPlan}</p>
            <p className="text-xs text-navy-500">
              {license?.hasFullAccess && license.tempFullAccessUntil
                ? `VIP Demo aktif · Tüm özellikler ${new Date(license.tempFullAccessUntil).toLocaleString('tr-TR')} tarihine kadar açık`
                : license?.endDate
                  ? `Bitiş: ${new Date(license.endDate).toLocaleDateString('tr-TR')} · ${license.expired ? 'Süresi doldu' : `${license.daysRemaining} gün kaldı`}`
                  : 'Aktif lisans yok'}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-navy-900/10 bg-white p-6">
        <h2 className="font-display text-lg font-bold text-navy-900">Paket değişikliği talebi</h2>
        <p className="mt-1 text-sm text-navy-500">Yükseltme ve düşürme talepleri yönetim paneline düşer; ekibimiz ödeme ve onay sonrası lisansınızı günceller.</p>

        {pending ? (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-amber-900">
              Talebiniz alındı: {PLAN_LABEL[pending.requested_plan] || pending.requested_plan}
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${pending.request_type === 'downgrade' ? 'bg-slate-200 text-slate-700' : 'bg-brand-100 text-brand-700'}`}>
                {pending.request_type === 'downgrade' ? 'Düşürme' : 'Yükseltme'}
              </span>
            </p>
            <p className="mt-1 text-xs text-amber-800">
              Durum: <b>{pending.status === 'pending' ? 'İnceleniyor' : pending.status === 'contacted' ? 'İletişime geçildi' : 'Kapatıldı'}</b> · {new Date(pending.created_at).toLocaleString('tr-TR')}
            </p>
            {pending.note && <p className="mt-1 text-xs text-amber-800">Notunuz: {pending.note}</p>}
            <button onClick={cancelRequest} className="mt-2 text-xs font-semibold text-amber-900 underline">Talebi iptal et</button>
          </div>
        ) : (
          <form onSubmit={submitRequest} className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-navy-500">
                {direction === 'downgrade' ? 'Düşürmek' : 'Yükseltmek'} istediğiniz paket
              </label>
              <select
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                className="w-full rounded-xl border border-navy-900/15 bg-white px-3.5 py-2.5 text-sm text-navy-900 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
              >
                {(plans.length ? plans : PLAN_ORDER.map((key) => ({ key, name: PLAN_LABEL[key], days: 0, maxBeds: 0, maxBranches: 0 }))).filter((p) => p.key !== 'trial').map((p) => (
                  <option key={p.key} value={p.key} disabled={p.key === currentPlan}>
                    {p.name} ({PLAN_LABEL[p.key] || p.key}{p.days ? ` · ${p.days} gün` : ''}){p.key === currentPlan ? ' — mevcut' : ''}
                  </option>
                ))}
              </select>
              {direction !== 'same' && (
                <p className="mt-1 text-[11px] text-navy-400">
                  Bu talep <b>{direction === 'upgrade' ? 'yükseltme' : 'düşürme'}</b> olarak yönetim paneline iletilir.
                </p>
              )}
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-navy-500">Not (opsiyonel)</label>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Fatura bilgisi, ihtiyaç…"
                className="w-full rounded-xl border border-navy-900/15 bg-white px-3.5 py-2.5 text-sm text-navy-900 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={busy || direction === 'same'}
                className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-navy-800 disabled:opacity-50"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                {busy ? 'Gönderiliyor…' : direction === 'downgrade' ? 'Düşürme talebi gönder' : 'Yükseltme talebi gönder'}
              </button>
            </div>
          </form>
        )}

        {requests.length > 0 && (
          <div className="mt-5 border-t border-navy-900/5 pt-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-navy-400">Talep geçmişi</p>
            <ul className="mt-2 divide-y divide-navy-900/5 text-xs">
              {requests.map((r) => (
                <li key={r.id} className="flex items-center justify-between py-2">
                  <span className="text-navy-700">
                    {PLAN_LABEL[r.requested_plan] || r.requested_plan} <span className="text-navy-400">({r.request_type === 'downgrade' ? 'düşürme' : 'yükseltme'})</span>
                  </span>
                  <span className="flex items-center gap-2">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${r.status === 'pending' ? 'bg-amber-100 text-amber-700' : r.status === 'contacted' ? 'bg-sky-100 text-sky-700' : 'bg-slate-100 text-slate-600'}`}>
                      {r.status === 'pending' ? 'İnceleniyor' : r.status === 'contacted' ? 'İletişimde' : 'Kapatıldı'}
                    </span>
                    <span className="text-navy-400">{new Date(r.created_at).toLocaleDateString('tr-TR')}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-rose-200 bg-white p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600"><AlertTriangle className="h-5 w-5" /></span>
          <div className="flex-1">
            <h2 className="font-display text-lg font-bold text-rose-800">Üyeliğimi sonlandır</h2>
            <p className="mt-1 text-sm leading-relaxed text-navy-600">
              Bu işlem işletme hesabınızı ve tüm verilerinizi (öğrenciler, odalar, sözleşmeler, ödemeler, personel ve lisansınız) kalıcı olarak siler. Silinen hesap ve veriler geri getirilemez.
            </p>
            <button
              onClick={() => { setAck(false); setModalOpen(true); }}
              className="mt-3 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-rose-700"
            >
              <Trash2 className="h-4 w-4" /> Üyeliğimi sonlandır
            </button>
          </div>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-navy-900/10 px-5 py-4">
              <h2 className="font-display text-lg font-bold text-navy-900">Üyeliğinizi sonlandırmak üzeresiniz</h2>
              <button onClick={() => !deleting && setModalOpen(false)} className="rounded-lg p-1.5 text-navy-400 hover:bg-navy-900/5" aria-label="Kapat"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-4 p-5">
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                <p className="font-bold">Bu işlem geri alınamaz.</p>
                <p className="mt-1 text-xs leading-relaxed">
                  İşletme hesabınız, tüm öğrenci ve oda kayıtlarınız, sözleşmeleriniz, ödeme kayıtlarınız, personel hesaplarınız ve lisansınız kalıcı olarak silinecek. Onayladığınızda oturumunuz kapanacak ve bir daha bu hesapla giriş yapamayacaksınız.
                </p>
              </div>
              <label className="flex items-start gap-2 text-sm leading-relaxed text-navy-700">
                <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} className="mt-0.5 h-4 w-4 accent-rose-600" />
                <span>Hesabımın ve verilerimin kalıcı olarak silineceğini, bu işlemin geri dönüşü olmadığını anlıyorum.</span>
              </label>
              <div className="flex gap-2">
                <button onClick={() => setModalOpen(false)} disabled={deleting} className="flex-1 rounded-xl border border-navy-900/15 px-4 py-2.5 text-sm font-bold text-navy-700 hover:bg-navy-900/5 disabled:opacity-50">Vazgeç</button>
                <button onClick={terminate} disabled={!ack || deleting} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-50">
                  {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {deleting ? 'Siliniyor…' : 'Onayla ve hesabımı sil'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
