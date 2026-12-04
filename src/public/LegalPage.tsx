import React from 'react';
import { ArrowLeft, FileText } from 'lucide-react';
import { useI18n } from '../i18n';
import type { SiteSettings } from '../types';

const MAP: Record<string, { key: keyof SiteSettings | string; title: string }> = {
  '/kvkk': { key: 'kvkk_text', title: 'legal.kvkk' },
  '/cerez-politikasi': { key: 'cookie_policy_text', title: 'legal.cookie' },
  '/gizlilik-politikasi': { key: 'privacy_policy_text', title: 'legal.privacy' },
  '/kullanim-kosullari': { key: 'terms_text', title: 'legal.terms' },
};

export default function LegalPage({
  path,
  settings,
  navigate,
}: {
  path: string;
  settings: SiteSettings | null;
  navigate: (p: string) => void;
}) {
  const { t, lang } = useI18n();
  const meta = MAP[path] || MAP['/kvkk'];
  const text = (settings?.[meta.key as string] as string) || '';

  return (
    <div className="bg-paper py-14">
      <div className="mx-auto max-w-3xl px-5 sm:px-8">
        <button onClick={() => navigate('/')} className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy-500 hover:text-navy-900">
          <ArrowLeft className="h-4 w-4" /> {t('legal.back')}
        </button>
        <div className="mt-5 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-900 text-brand-400">
            <FileText className="h-5 w-5" />
          </span>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-navy-900">{t(meta.title)}</h1>
        </div>
        {lang !== 'tr' && (
          <p className="mt-4 rounded-xl border border-amber-500/20 bg-amber-50 px-4 py-3 text-sm text-amber-800">{t('legal.binding')}</p>
        )}
        <article className="mt-6 whitespace-pre-line rounded-2xl border border-navy-900/10 bg-white p-6 text-sm leading-7 text-navy-600 sm:p-8">
          {text || t('common.loading')}
        </article>
        <p className="mt-6 text-xs text-navy-400">
          {t('footer.rights')} · {settings?.siteName || 'Polimersoft'}
        </p>
      </div>
    </div>
  );
}
