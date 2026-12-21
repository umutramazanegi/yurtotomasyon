import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, MailCheck, RotateCcw, ShieldCheck } from 'lucide-react';
import AuthLayout from './AuthLayout';
import { verifyOtp, resendOtp } from '../api';
import type { SessionData } from '../types';

export default function VerifyEmailPage({
  navigate,
  onSession,
}: {
  navigate: (p: string) => void;
  onSession: (s: SessionData) => void;
}) {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [info, setInfo] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const saved = sessionStorage.getItem('pending_verify_email') || '';
    setEmail(saved);
    if (!saved) navigate('/login');
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!/^\d{6}$/.test(code)) {
      setError('Lütfen 6 haneli kodu girin.');
      return;
    }
    setLoading(true);
    try {
      const session = await verifyOtp(email, code);
      sessionStorage.removeItem('pending_verify_email');
      onSession(session);
    } catch (err: any) {
      setError(err.message || 'Kod doğrulanamadı.');
      if (err?.code === 'OTP_LOCKED' || err?.code === 'OTP_EXPIRED') {
        setCode('');
      }
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    setError(null);
    setInfo(null);
    setResending(true);
    try {
      const res = await resendOtp(email);
      setCooldown(res.cooldown || 60);
      setInfo('Yeni doğrulama kodu gönderildi. Gelen kutunuzu ve spam klasörünü kontrol edin.');
    } catch (err: any) {
      if (err?.code === 'COOLDOWN') {
        setCooldown(err?.payload?.cooldown || 60);
        setError(err.message);
      } else {
        setError(err.message || 'Kod gönderilemedi.');
      }
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthLayout
      navigate={navigate}
      title="E-posta Doğrulama"
      subtitle="Hesabınızı etkinleştirmek için gönderdiğimiz 6 haneli kodu girin."
      footer={
        <button onClick={() => navigate('/login')} className="font-bold text-brand-400 hover:text-brand-300">
          Giriş ekranına dön
        </button>
      }
    >
      <div className="mb-5 flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500/15 text-brand-400">
          <MailCheck className="h-4.5 w-4.5" />
        </span>
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-wide text-navy-100/50">Doğrulama kodu gönderildi</p>
          <p className="truncate text-sm font-semibold text-white">{email || '—'}</p>
        </div>
      </div>

      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-navy-100/60">6 Haneli Kod</label>
          <input
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
            placeholder="000000"
            className="w-full rounded-xl border border-white/10 bg-white/5 py-3 text-center text-2xl font-mono tracking-[0.5em] text-white placeholder-white/20 outline-none transition focus:border-brand-400/60 focus:ring-2 focus:ring-brand-500/30"
          />
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 p-3 text-xs text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {info && (
          <div className="flex items-start gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs text-emerald-200">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{info}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-500 py-3 text-sm font-bold text-navy-950 transition-colors hover:bg-brand-400 disabled:opacity-60"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
          Doğrula ve giriş yap
        </button>

        <button
          type="button"
          onClick={resend}
          disabled={resending || cooldown > 0}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 py-2.5 text-sm font-semibold text-white/70 transition-colors hover:bg-white/5 disabled:opacity-40"
        >
          {resending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
          {cooldown > 0 ? `Kodu tekrar gönder (${cooldown}s)` : 'Kodu tekrar gönder'}
        </button>
        <p className="text-center text-[11px] text-navy-100/40">
          Kod 10 dakika geçerlidir. 5 hatalı denemeden sonra yeni kod istemeniz gerekir.
        </p>
        <p className="text-center text-[11px] leading-relaxed text-navy-100/50">
          E-posta gelmediyse spam / gereksiz klasörünü kontrol etmeyi unutmayın.
        </p>
      </form>
    </AuthLayout>
  );
}
