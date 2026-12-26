import React, { useState } from 'react';
import { AlertCircle, Loader2, UserPlus } from 'lucide-react';
import AuthLayout from './AuthLayout';
import GoogleButton, { AuthDivider } from './GoogleButton';
import Captcha from '../components/Captcha';
import { useI18n } from '../i18n';
import { register } from '../api';

const field =
  'w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white placeholder-white/25 outline-none transition focus:border-brand-400/60 focus:ring-2 focus:ring-brand-500/30';

export default function RegisterPage({
  navigate,
  onRegistered,
}: {
  navigate: (p: string) => void;
  onRegistered: (email: string) => void;
}) {
  const { t } = useI18n();
  const [form, setForm] = useState({ businessName: '', username: '', email: '', phone: '', city: '', password: '' });
  const [kvkk, setKvkk] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [captcha, setCaptcha] = useState({ captchaToken: '', captchaAnswer: '' });
  const [captchaKey, setCaptchaKey] = useState(0);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!form.businessName || !form.username || !form.email || !form.password) {
      setError('Zorunlu alanları doldurun.');
      return;
    }
    if (form.password.length < 8) {
      setError('Şifre en az 8 karakter olmalı.');
      return;
    }
    if (!kvkk) {
      setError(t('register.kvkk'));
      return;
    }
    setLoading(true);
    try {
      const res = await register({ ...form, kvkkAccepted: kvkk, marketingAccepted: marketing, ...captcha });
      sessionStorage.setItem('pending_verify_email', res.email);
      onRegistered(res.email);
    } catch (err: any) {
      setError(err.message || 'Kayıt tamamlanamadı.');
      setCaptchaKey((k) => k + 1);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      navigate={navigate}
      title={t('register.title')}
      subtitle={t('register.subtitle')}
      footer={
        <>
          {t('register.haveAccount')}{' '}
          <button onClick={() => navigate('/login')} className="font-bold text-brand-400 hover:text-brand-300">
            {t('register.login')}
          </button>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-3.5">
        <GoogleButton />
        <p className="text-center text-[11px] leading-relaxed text-navy-100/50">{t('auth.googleKvkk')}</p>
        <AuthDivider />
        <input className={field} placeholder={`${t('register.business')} *`} value={form.businessName} onChange={set('businessName')} required />
        <div className="grid grid-cols-2 gap-3">
          <input className={field} placeholder={`${t('register.username')} *`} value={form.username} onChange={set('username')} autoComplete="username" required />
          <input className={field} placeholder={t('register.city')} value={form.city} onChange={set('city')} />
        </div>
        <input className={field} type="email" placeholder={`${t('register.email')} *`} value={form.email} onChange={set('email')} autoComplete="email" required />
        <input className={field} placeholder={t('register.phone')} value={form.phone} onChange={set('phone')} />
        <input className={field} type="password" placeholder={`${t('register.password')} * (min 8)`} value={form.password} onChange={set('password')} autoComplete="new-password" required />

        <label className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs leading-relaxed text-navy-100/70">
          <input type="checkbox" checked={kvkk} onChange={(e) => setKvkk(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-brand-500" />
          <span>
            {t('register.kvkk')}{' '}
            <button type="button" onClick={() => navigate('/kvkk')} className="font-semibold text-brand-400 underline-offset-2 hover:underline">
              {t('legal.kvkk')}
            </button>
          </span>
        </label>

        <label className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs leading-relaxed text-navy-100/70">
          <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-brand-500" />
          <span>Ürün, kampanya ve duyurular hakkında e-posta veya SMS ile bilgilendirilmek istiyorum. Bu izni dilediğim zaman geri alabileceğimi biliyorum.</span>
        </label>

        <Captcha resetSignal={captchaKey} onChange={(v) => setCaptcha({ captchaToken: v.captchaToken, captchaAnswer: v.captchaAnswer })} />

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 p-3 text-xs text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-500 py-3 text-sm font-bold text-navy-950 transition-colors hover:bg-brand-400 disabled:opacity-60"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
          {t('register.submit')}
        </button>
        <p className="text-center text-[11px] text-navy-100/40">
          Kayıttan sonra e-posta adresinize 6 haneli bir doğrulama kodu göndereceğiz.
        </p>
        <p className="text-center text-[11px] leading-relaxed text-navy-100/50">
          E-posta gelmediyse spam / gereksiz klasörünü kontrol etmeyi unutmayın.
        </p>
      </form>
    </AuthLayout>
  );
}
