import React, { useState } from 'react';
import { ArrowRight, LogIn, Menu, MessageCircle, X } from 'lucide-react';
import { Brand } from '../components/Brand';
import LanguageSwitcher from '../components/LanguageSwitcher';
import CookieBanner, { openCookieSettings } from '../components/CookieBanner';
import { useI18n } from '../i18n';
import type { PlanDef, SessionData, SiteSettings } from '../types';
import Landing, { waLink } from './Landing';
import LoginPage from './LoginPage';
import RegisterPage from './RegisterPage';
import VerifyEmailPage from './VerifyEmailPage';
import ForgotPasswordPage from './ForgotPasswordPage';
import LegalPage from './LegalPage';

const LEGAL_PATHS = ['/kvkk', '/cerez-politikasi', '/gizlilik-politikasi', '/kullanim-kosullari'];

export default function PublicApp({
  path,
  navigate,
  settings,
  plans,
  onSession,
}: {
  path: string;
  navigate: (p: string) => void;
  settings: SiteSettings | null;
  plans: PlanDef[];
  onSession: (s: SessionData) => void;
}) {
  const { t } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);

  if (path === '/verify') {
    return <VerifyEmailPage navigate={navigate} onSession={onSession} />;
  }
  if (path === '/forgot-password') {
    return <ForgotPasswordPage navigate={navigate} />;
  }
  const isAuth = path === '/login' || path === '/register' || path === '/super-admin';
  if (isAuth) {
    if (path === '/register') {
      return (
        <RegisterPage
          navigate={navigate}
          onRegistered={() => navigate('/verify')}
        />
      );
    }
    return <LoginPage navigate={navigate} onSession={onSession} />;
  }

  const isLegal = LEGAL_PATHS.includes(path);
  const phone = settings?.whatsapp || '905000000000';

  const goSection = (id: string) => {
    setMenuOpen(false);
    if (path !== '/') {
      navigate('/');
      setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 80);
    } else {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const navLinks: [string, string][] = [
    ['features', t('nav.features')],
    ['modules', t('nav.modules')],
    ['pricing', t('nav.pricing')],
    ['faq', t('nav.faq')],
    ['contact', t('nav.contact')],
  ];

  return (
    <div className="min-h-screen bg-paper">
      <header className="sticky top-0 z-50 border-b border-navy-900/[0.06] bg-paper/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-3.5 sm:px-8">
          <button onClick={() => navigate('/')} aria-label="Polimersoft">
            <Brand />
          </button>
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Ana menü">
            {navLinks.map(([id, label]) => (
              <button
                key={id}
                onClick={() => goSection(id)}
                className="rounded-xl px-3.5 py-2 text-sm font-semibold text-navy-600 transition-colors hover:bg-navy-900/5 hover:text-navy-900"
              >
                {label}
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-1">
            <LanguageSwitcher />
            <button
              onClick={() => navigate('/login')}
              className="hidden items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold text-navy-700 transition-colors hover:bg-navy-900/5 sm:flex"
            >
              <LogIn className="h-4 w-4" /> {t('nav.login')}
            </button>
            <button
              onClick={() => navigate('/register')}
              className="hidden items-center gap-1.5 rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-navy-800 sm:flex"
            >
              {t('nav.trial')} <ArrowRight className="h-4 w-4" />
            </button>
            <button onClick={() => setMenuOpen((o) => !o)} className="rounded-xl p-2 text-navy-700 hover:bg-navy-900/5 lg:hidden" aria-label="Menü">
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <div className="border-t border-navy-900/5 bg-paper px-5 py-3 lg:hidden">
            <div className="flex flex-col">
              {navLinks.map(([id, label]) => (
                <button key={id} onClick={() => goSection(id)} className="rounded-lg px-3 py-2.5 text-start text-sm font-semibold text-navy-700 hover:bg-navy-900/5">
                  {label}
                </button>
              ))}
              <div className="mt-2 flex gap-2">
                <button onClick={() => navigate('/login')} className="flex-1 rounded-xl border border-navy-900/15 px-4 py-2.5 text-sm font-bold text-navy-800">
                  {t('nav.login')}
                </button>
                <button onClick={() => navigate('/register')} className="flex-1 rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-bold text-white">
                  {t('nav.trial')}
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      <main>
        {isLegal ? (
          <LegalPage path={path} settings={settings} navigate={navigate} />
        ) : (
          <Landing navigate={navigate} settings={settings} plans={plans} />
        )}
      </main>

      <footer className="border-t border-white/10 bg-navy-950 text-navy-100/70">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <Brand dark />
            <p className="mt-4 max-w-xs text-sm leading-relaxed">{t('footer.tagline')}</p>
            <a
              href={waLink(phone, 'Merhaba, Polimersoft hakkında bilgi almak istiyorum.')}
              target="_blank"
              rel="noreferrer"
              className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-brand-400 hover:text-brand-300"
            >
              <MessageCircle className="h-4 w-4" /> {t('contact.whatsapp')}
            </a>
          </div>
          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-wide text-white">{t('footer.product')}</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {navLinks.slice(0, 4).map(([id, label]) => (
                <li key={id}>
                  <button onClick={() => goSection(id)} className="hover:text-white">{label}</button>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-wide text-white">{t('footer.legal')}</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {[
                ['/kvkk', 'footer.kvkk'],
                ['/cerez-politikasi', 'footer.cookiePolicy'],
                ['/gizlilik-politikasi', 'footer.privacy'],
                ['/kullanim-kosullari', 'footer.terms'],
              ].map(([href, label]) => (
                <li key={href}>
                  <button onClick={() => navigate(href)} className="text-start hover:text-white">{t(label)}</button>
                </li>
              ))}
              <li>
                <button onClick={openCookieSettings} className="hover:text-white">{t('footer.cookies')}</button>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-wide text-white">{t('footer.contact')}</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>info@polimersoft.com</li>
              <li>+90 543 507 33 42</li>
              <li>Gaziosmanpaşa, İstanbul</li>
              <li>{settings?.workingHours}</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-5 py-5 text-xs text-navy-100/40 sm:flex-row sm:px-8">
            <p>© {new Date().getFullYear()} Polimersoft. {t('footer.rights')}</p>
            <p>Polimersoft · Gaziosmanpaşa, İstanbul · +90 543 507 33 42 · info@polimersoft.com</p>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp */}
      <a
        href={waLink(phone, 'Merhaba, Polimersoft Apart ve Yurt Yönetim Sistemi hakkında bilgi almak istiyorum.')}
        target="_blank"
        rel="noreferrer"
        className="fixed bottom-5 right-5 z-[60] flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-xl shadow-black/20 transition-transform hover:scale-105"
        aria-label="WhatsApp"
      >
        <MessageCircle className="h-7 w-7" />
      </a>

      <CookieBanner />
    </div>
  );
}
