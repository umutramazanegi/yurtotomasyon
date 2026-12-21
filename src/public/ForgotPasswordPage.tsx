import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, KeyRound, Loader2, Mail, RotateCcw, ArrowLeft } from 'lucide-react';
import AuthLayout from './AuthLayout';
import Captcha from '../components/Captcha';
import { forgotPassword, resetPassword } from '../api';

export default function ForgotPasswordPage({ navigate }: { navigate: (p: string) => void }) {
  const [step, setStep] = useState<'request' | 'reset' | 'done'>('request');
  const [identifier, setIdentifier] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [captcha, setCaptcha] = useState({ captchaToken: '', captchaAnswer: '' });
  const [captchaKey, setCaptchaKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (cooldown <= 0) {
      if (timerRef.current) window.clearInterval(timerRef.current);
      return;
    }
    timerRef.current = window.setInterval(() => {
      setCooldown((c) => {
        if (c <= 1) {
          if (timerRef.current) window.clearInterval(timerRef.current);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [cooldown > 0]);

  const request = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!identifier.trim()) {
      setError('Lütfen e-posta veya kullanıcı adınızı girin.');
      return;
    }
    setLoading(true);
    try {
      const res = await forgotPassword(identifier.trim(), captcha);
      setCooldown(res.cooldown || 60);
      setInfo(res.message);
      setStep('reset');
    } catch (err: any) {
      setError(err.message || 'İstek gönderilemedi.');
      setCaptchaKey((k) => k + 1);
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await forgotPassword(identifier.trim(), captcha);
      setCooldown(res.cooldown || 60);
      setInfo('Yeni kod gönderildi.');
    } catch (err: any) {
      if (err?.code === 'COOLDOWN') setCooldown(err?.payload?.cooldown || 60);
      setError(err.message || 'Kod gönderilemedi.');
    } finally {
      setLoading(false);
    }
  };

  const reset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!/^\d{6}$/.test(code)) {
      setError('Lütfen 6 haneli kodu girin.');
      return;
    }
    if (password.length < 8) {
      setError('Yeni şifre en az 8 karakter olmalı.');
      return;
    }
    setLoading(true);
    try {
      await resetPassword(identifier.trim(), code, password);
      setStep('done');
    } catch (err: any) {
      setError(err.message || 'Şifre güncellenemedi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      navigate={navigate}
      title="Şifre Sıfırlama"
      subtitle={step === 'done' ? 'Şifreniz güncellendi.' : 'E-posta adresinize sıfırlama kodu gönderelim.'}
      footer={
        <button onClick={() => navigate('/login')} className="inline-flex items-center gap-1.5 font-bold text-brand-400 hover:text-brand-300">
          <ArrowLeft className="h-4 w-4" /> Giriş ekranına dön
        </button>
      }
    >
      {step === 'done' ? (
        <div className="space-y-4">
          <div className="flex items-start gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-4 text-sm text-emerald-200">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Şifreniz başarıyla güncellendi. Yeni şifrenizle giriş yapabilirsiniz.</span>
          </div>
          <button onClick={() => navigate('/login')} className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-500 py-3 text-sm font-bold text-navy-950 hover:bg-brand-400">
            <KeyRound className="h-4 w-4" /> Giriş yap
          </button>
        </div>
      ) : step === 'request' ? (
        <form onSubmit={request} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-navy-100/60">E-posta veya kullanıcı adı</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-white/35" />
              <input
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                autoComplete="username"
                placeholder="ornek@isletme.com"
                className="w-full rounded-xl border border-white/10 bg-white/5 py-3 pl-10 pr-4 text-sm text-white placeholder-white/25 outline-none transition focus:border-brand-400/60 focus:ring-2 focus:ring-brand-500/30"
              />
            </div>
          </div>
          <Captcha resetSignal={captchaKey} onChange={(v) => setCaptcha({ captchaToken: v.captchaToken, captchaAnswer: v.captchaAnswer })} />
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 p-3 text-xs text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> <span>{error}</span>
            </div>
          )}
          <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-500 py-3 text-sm font-bold text-navy-950 hover:bg-brand-400 disabled:opacity-60">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />} Sıfırlama kodu gönder
          </button>
        </form>
      ) : (
        <form onSubmit={reset} className="space-y-4">
          {info && (
            <div className="flex items-start gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs text-emerald-200">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> <span>{info}</span>
            </div>
          )}
          <p className="text-[11px] leading-relaxed text-navy-100/50">
            E-posta gelmediyse spam / gereksiz klasörünü kontrol etmeyi unutmayın.
          </p>
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-navy-100/60">6 Haneli Kod</label>
            <input
              inputMode="numeric"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
              placeholder="000000"
              className="w-full rounded-xl border border-white/10 bg-white/5 py-3 text-center text-2xl font-mono tracking-[0.5em] text-white placeholder-white/20 outline-none focus:border-brand-400/60 focus:ring-2 focus:ring-brand-500/30"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-navy-100/60">Yeni Şifre</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              placeholder="En az 8 karakter"
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white placeholder-white/25 outline-none focus:border-brand-400/60 focus:ring-2 focus:ring-brand-500/30"
            />
          </div>
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 p-3 text-xs text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> <span>{error}</span>
            </div>
          )}
          <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-500 py-3 text-sm font-bold text-navy-950 hover:bg-brand-400 disabled:opacity-60">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />} Şifreyi güncelle
          </button>
          <button type="button" onClick={resend} disabled={loading || cooldown > 0} className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 py-2.5 text-sm font-semibold text-white/70 hover:bg-white/5 disabled:opacity-40">
            <RotateCcw className="h-4 w-4" /> {cooldown > 0 ? `Kodu tekrar gönder (${cooldown}s)` : 'Kodu tekrar gönder'}
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
