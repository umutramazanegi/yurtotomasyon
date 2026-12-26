import React, { useEffect, useState } from 'react';
import { AlertCircle, Eye, EyeOff, Lock, Loader2, LogIn, User, ShieldAlert } from 'lucide-react';
import AuthLayout from './AuthLayout';
import GoogleButton, { AuthDivider } from './GoogleButton';
import Captcha from '../components/Captcha';
import { useI18n } from '../i18n';
import { login } from '../api';
import type { SessionData } from '../types';

const OAUTH_ERROR_KEYS: Record<string, string> = {
  disabled: 'auth.oauth.disabled',
  denied: 'auth.oauth.denied',
  state: 'auth.oauth.state',
  token: 'auth.oauth.token',
  email: 'auth.oauth.email',
  inactive: 'auth.oauth.inactive',
  signup: 'auth.oauth.signup',
};

function readOauthErrorCode(): string | null {
  try {
    return new URLSearchParams(window.location.search).get('oauth_error');
  } catch {
    return null;
  }
}

export default function LoginPage({
  navigate,
  onSession,
}: {
  navigate: (p: string) => void;
  onSession: (s: SessionData) => void;
}) {
  const { t } = useI18n();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(() => {
    const code = readOauthErrorCode();
    if (!code) return null;
    return t(OAUTH_ERROR_KEYS[code] || 'auth.oauth.generic');
  });
  const [loading, setLoading] = useState(false);
  const [captcha, setCaptcha] = useState({ captchaToken: '', captchaAnswer: '' });
  const [captchaKey, setCaptchaKey] = useState(0);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (!params.has('oauth_error')) return;
    params.delete('oauth_error');
    const qs = params.toString();
    window.history.replaceState({}, '', `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`);
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!identifier.trim() || !password) {
      setError('Lütfen tüm alanları doldurun.');
      return;
    }
    setLoading(true);
    try {
      const session = await login(identifier.trim(), password, captcha);
      onSession(session);
    } catch (err: any) {
      if (err?.code === 'EMAIL_NOT_VERIFIED') {
        sessionStorage.setItem('pending_verify_email', err?.payload?.identifier || identifier.trim());
        navigate('/verify');
        return;
      }
      setError(err.message || 'Giriş yapılamadı.');
      setCaptchaKey((k) => k + 1);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      navigate={navigate}
      title={t('auth.loginTitle')}
      subtitle={t('auth.loginSubtitle')}
      footer={
        <>
          {t('auth.noAccount')}{' '}
          <button onClick={() => navigate('/register')} className="font-bold text-brand-400 hover:text-brand-300">
            {t('auth.register')}
          </button>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <GoogleButton />
        <AuthDivider />
        <div>
          <label htmlFor="login-identifier" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-navy-100/60">
            {t('auth.identifier')}
          </label>
          <div className="relative">
            <User className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-white/35" />
            <input
              id="login-identifier"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              autoComplete="username"
              placeholder="admin"
              className="w-full rounded-xl border border-white/10 bg-white/5 py-3 pl-10 pr-4 text-sm text-white placeholder-white/25 outline-none transition focus:border-brand-400/60 focus:ring-2 focus:ring-brand-500/30"
            />
          </div>
        </div>
        <div>
          <label htmlFor="login-password" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-navy-100/60">
            {t('auth.password')}
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-white/35" />
            <input
              id="login-password"
              type={show ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              placeholder="••••••••"
              className="w-full rounded-xl border border-white/10 bg-white/5 py-3 pl-10 pr-11 text-sm text-white placeholder-white/25 outline-none transition focus:border-brand-400/60 focus:ring-2 focus:ring-brand-500/30"
            />
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              className="absolute right-3 top-3 rounded-md p-0.5 text-white/40 hover:text-white"
              aria-label={show ? t('auth.hide') : t('auth.show')}
            >
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => navigate('/forgot-password')}
            className="text-xs font-semibold text-navy-100/60 underline-offset-4 hover:text-brand-300 hover:underline"
          >
            Şifremi unuttum
          </button>
        </div>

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
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
          {t('auth.loginBtn')}
        </button>
        <p className="flex items-center justify-center gap-1.5 text-[11px] text-navy-100/40">
          <ShieldAlert className="h-3.5 w-3.5" /> Brute-force ve bot koruması etkin.
        </p>
      </form>
    </AuthLayout>
  );
}
