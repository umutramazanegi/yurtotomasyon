import React, { useEffect, useState } from 'react';
import { Loader2, KeyRound, LogOut, CheckCircle2, AlertTriangle } from 'lucide-react';
import { Brand } from './components/Brand';
import PublicApp from './public/PublicApp';
import PublicBoardPage from './public/PublicBoardPage';
import Dashboard from './components/Dashboard';
import SuperAdmin from './components/SuperAdmin';
import * as api from './api';
import type { PlanDef, SessionData, SiteSettings } from './types';

function ForcePasswordChange({
  session,
  onDone,
  onLogout,
}: {
  session: SessionData;
  onDone: (fresh: SessionData) => void;
  onLogout: () => void;
}) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError('Yeni şifre en az 8 karakter olmalı.');
      return;
    }
    if (password !== confirm) {
      setError('Şifreler birbiriyle eşleşmiyor.');
      return;
    }
    setBusy(true);
    try {
      await api.changePassword(password);
      const fresh = await api.me();
      if (!fresh) {
        setError('Oturum yenilenemedi. Lütfen tekrar giriş yapın.');
        return;
      }
      onDone(fresh);
    } catch (err: any) {
      setError(err?.message || 'Şifre güncellenemedi.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-navy-950 px-4 py-10 text-white">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white text-navy-900 shadow-2xl">
        <div className="bg-navy-950 px-7 py-7 text-white">
          <Brand dark />
          <span className="mt-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-500/20 text-brand-400">
            <KeyRound className="h-6 w-6" />
          </span>
          <h1 className="mt-4 font-display text-2xl font-extrabold">Yeni Şifreni Belirle</h1>
          <p className="mt-1.5 text-sm text-navy-100/60">
            {session.user.fullName || session.user.username}, hesabınızın şifresi yönetici tarafından sıfırlandı. Devam etmek için yeni bir şifre belirleyin.
          </p>
        </div>
        <form onSubmit={submit} className="space-y-4 p-7">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-navy-500">Yeni şifre</label>
            <input
              type="password"
              autoComplete="new-password"
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="En az 8 karakter"
              className="w-full rounded-xl border border-navy-900/15 bg-white px-3.5 py-2.5 text-sm text-navy-900 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-navy-500">Yeni şifre (tekrar)</label>
            <input
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Şifreyi tekrar yazın"
              className="w-full rounded-xl border border-navy-900/15 bg-white px-3.5 py-2.5 text-sm text-navy-900 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
            />
          </div>
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-500 py-3 text-sm font-bold text-navy-950 hover:bg-brand-400 disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            Şifreyi kaydet ve panele gir
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-navy-900/10 py-2.5 text-xs font-semibold text-navy-500 hover:bg-navy-900/5"
          >
            <LogOut className="h-3.5 w-3.5" /> Oturumu kapat
          </button>
        </form>
      </div>
    </div>
  );
}

export default function App() {
  const [path, setPath] = useState(() => window.location.pathname || '/');
  const [session, setSession] = useState<SessionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [plans, setPlans] = useState<PlanDef[]>([]);

  const navigate = (to: string) => {
    if (to !== window.location.pathname) window.history.pushState({}, '', to);
    setPath(to);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  useEffect(() => {
    const onPop = () => setPath(window.location.pathname || '/');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Keep the license / suspension state fresh while the panel is open.
  useEffect(() => {
    if (!session) return;
    const timer = setInterval(async () => {
      const fresh = await api.me();
      if (!fresh) {
        setSession(null);
        return;
      }
      setSession(fresh);
    }, 60000);
    return () => clearInterval(timer);
  }, [session?.user.id]);

  useEffect(() => {
    (async () => {
      const [me, site, planList] = await Promise.all([api.me(), api.getSiteSettings().catch(() => null), api.getPlans().catch(() => [])]);
      setSession(me);
      if (site) setSettings(site);
      if (Array.isArray(planList)) setPlans(planList);
      setLoading(false);
    })();
  }, []);

  const handleSession = (s: SessionData) => {
    setSession(s);
    navigate(s.user.role === 'super_admin' ? '/super-admin' : '/');
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } finally {
      setSession(null);
      navigate('/');
    }
  };

  const handleStopImpersonation = async () => {
    try {
      await api.impersonationStop();
    } catch {
      /* fall through to session refresh */
    }
    const fresh = await api.me();
    setSession(fresh);
    navigate(fresh?.user.role === 'super_admin' ? '/super-admin' : '/');
  };

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-navy-950 text-white">
        <Brand dark />
        <Loader2 className="h-6 w-6 animate-spin text-brand-400" />
      </div>
    );
  }

  const boardMatch = path.match(/^\/pano\/([^/]+)/);
  if (boardMatch) {
    return <PublicBoardPage code={decodeURIComponent(boardMatch[1])} />;
  }

  if (session) {
    if (session.mustChangePassword && !session.impersonation) {
      return (
        <ForcePasswordChange
          session={session}
          onDone={(fresh) => {
            setSession(fresh);
            navigate(fresh.user.role === 'super_admin' ? '/super-admin' : '/');
          }}
          onLogout={handleLogout}
        />
      );
    }
    if (session.user.role === 'super_admin') {
      return <SuperAdmin session={session} onLogout={handleLogout} />;
    }
    return <Dashboard session={session} onLogout={handleLogout} onStopImpersonation={handleStopImpersonation} />;
  }

  return (
    <PublicApp
      path={path}
      navigate={navigate}
      settings={settings}
      plans={plans}
      onSession={handleSession}
    />
  );
}
