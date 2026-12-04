import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Brand } from './components/Brand';
import PublicApp from './public/PublicApp';
import PublicBoardPage from './public/PublicBoardPage';
import Dashboard from './components/Dashboard';
import SuperAdmin from './components/SuperAdmin';
import * as api from './api';
import type { PlanDef, SessionData, SiteSettings } from './types';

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
      if (!fresh) return;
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
    if (session.user.role === 'super_admin') {
      return <SuperAdmin session={session} onLogout={handleLogout} />;
    }
    return <Dashboard session={session} onLogout={handleLogout} />;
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
