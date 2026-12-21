import React, { useEffect, useState } from 'react';
import { Cookie, X } from 'lucide-react';
import { useI18n } from '../i18n';

const KEY = 'polimersoft_cookie_consent';

export function openCookieSettings() {
  window.dispatchEvent(new CustomEvent('polimersoft-open-cookie'));
}

export default function CookieBanner() {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [analytics, setAnalytics] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem(KEY)) setVisible(true);
    const handler = () => {
      setVisible(true);
      setShowSettings(true);
    };
    window.addEventListener('polimersoft-open-cookie', handler);
    return () => window.removeEventListener('polimersoft-open-cookie', handler);
  }, []);

  const save = (analyticsAllowed: boolean) => {
    localStorage.setItem(KEY, JSON.stringify({ essential: true, analytics: analyticsAllowed, date: new Date().toISOString() }));
    setVisible(false);
    setShowSettings(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-[70] p-3 sm:p-5">
      <div className="mx-auto max-w-4xl overflow-hidden rounded-2xl border border-white/60 bg-white/85 shadow-2xl shadow-navy-950/25 backdrop-blur-xl">
        <div className="flex items-start gap-3 p-4 sm:p-5">
          <span className="mt-0.5 hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 sm:flex">
            <Cookie className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm leading-relaxed text-navy-800">{t('cookie.text')}</p>
            {showSettings && (
              <div className="mt-3 space-y-2 rounded-xl border border-navy-900/10 bg-white p-3">
                <label className="flex items-center justify-between gap-4 text-sm text-navy-700">
                  <span>
                    <strong className="block">Zorunlu çerezler</strong>
                    <span className="text-xs text-navy-500">Oturum ve güvenlik için gereklidir.</span>
                  </span>
                  <input type="checkbox" checked disabled className="h-4 w-4 accent-brand-500" />
                </label>
                <label className="flex items-center justify-between gap-4 text-sm text-navy-700">
                  <span>
                    <strong className="block">Analitik çerezler</strong>
                    <span className="text-xs text-navy-500">Deneyimi iyileştirmek için ölçüm yapar.</span>
                  </span>
                  <input type="checkbox" checked={analytics} onChange={(e) => setAnalytics(e.target.checked)} className="h-4 w-4 accent-brand-500" />
                </label>
              </div>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => save(true)}
                className="rounded-xl bg-navy-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-navy-800"
              >
                {t('cookie.accept')}
              </button>
              <button
                type="button"
                onClick={() => save(false)}
                className="rounded-xl border border-navy-900/15 px-4 py-2 text-sm font-semibold text-navy-700 transition-colors hover:bg-navy-900/5"
              >
                {t('cookie.essential')}
              </button>
              {!showSettings && (
                <button
                  type="button"
                  onClick={() => setShowSettings(true)}
                  className="px-2 py-2 text-sm font-semibold text-navy-500 underline-offset-4 hover:text-navy-800 hover:underline"
                >
                  {t('cookie.settings')}
                </button>
              )}
            </div>
          </div>
          <button type="button" onClick={() => setVisible(false)} className="rounded-lg p-1 text-navy-400 hover:bg-navy-900/5 hover:text-navy-700" aria-label="Kapat">
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
