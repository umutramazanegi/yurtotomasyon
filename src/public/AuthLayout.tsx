import React from 'react';
import { ArrowLeft, BedDouble, ShieldCheck, Sparkles } from 'lucide-react';
import { Brand } from '../components/Brand';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { useI18n } from '../i18n';

export default function AuthLayout({
  children,
  title,
  subtitle,
  footer,
  navigate,
}: {
  children: React.ReactNode;
  title: string;
  subtitle: string;
  footer: React.ReactNode;
  navigate: (p: string) => void;
}) {
  const { t } = useI18n();
  return (
    <div className="relative min-h-screen overflow-hidden bg-navy-950 text-white">
      <div className="absolute inset-0 bg-blueprint-dark opacity-50" />
      <div className="absolute -left-24 top-10 h-96 w-96 rounded-full bg-brand-500/20 blur-[120px]" />
      <div className="absolute -right-20 bottom-0 h-96 w-96 rounded-full bg-sky-500/15 blur-[120px]" />

      <header className="relative z-20 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <button onClick={() => navigate('/')} className="flex items-center gap-3" aria-label="Polimersoft">
          <Brand dark />
        </button>
        <div className="flex items-center gap-1">
          <button
            onClick={() => navigate('/')}
            className="hidden items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white sm:flex"
          >
            <ArrowLeft className="h-4 w-4" /> {t('common.backHome')}
          </button>
          <LanguageSwitcher dark />
        </div>
      </header>

      <div className="relative z-10 mx-auto grid max-w-7xl gap-10 px-5 pb-16 pt-4 sm:px-8 lg:grid-cols-2 lg:items-center lg:gap-16 lg:pt-10">
        {/* Left story */}
        <div className="hidden lg:block">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-brand-300">
            <Sparkles className="h-3.5 w-3.5 text-brand-400" /> Polimersoft
          </span>
          <h1 className="mt-6 font-display text-balance text-4xl font-extrabold leading-tight tracking-tight xl:text-5xl">
            {t('auth.story')}
          </h1>
          <p className="mt-4 max-w-md text-base leading-relaxed text-navy-100/70">{t('auth.storyDesc')}</p>

          <div className="mt-8 grid max-w-md grid-cols-4 gap-2">
            {['occ', 'occ', 'empty', 'occ', 'empty', 'occ', 'res', 'occ', 'occ', 'empty', 'occ', 'occ'].map((b, i) => (
              <div
                key={i}
                className={`flex h-10 items-center justify-center rounded-lg ${
                  b === 'occ' ? 'bg-white/10 text-brand-300' : b === 'res' ? 'bg-brand-500/80 text-white' : 'border border-dashed border-white/15 text-white/25'
                }`}
              >
                <BedDouble className="h-4 w-4" />
              </div>
            ))}
          </div>

          <div className="mt-8 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4 max-w-md">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <p className="text-sm text-navy-100/70">{t('auth.security')}</p>
          </div>
        </div>

        {/* Right card */}
        <div className="mx-auto w-full max-w-md">
          <div className="glass-dark rounded-3xl p-7 shadow-2xl shadow-black/40 sm:p-9">
            <h2 className="font-display text-2xl font-bold text-white">{title}</h2>
            <p className="mt-1.5 text-sm text-navy-100/60">{subtitle}</p>
            <div className="mt-6">{children}</div>
            <div className="mt-6 border-t border-white/10 pt-5 text-center text-sm text-navy-100/60">{footer}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
