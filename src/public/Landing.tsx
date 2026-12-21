import React, { useState } from 'react';
import {
  ArrowRight, BedDouble, FileSignature, Receipt, MessageCircle, Wrench, DoorOpen,
  BarChart3, ShieldCheck, Check, Sparkles, LayoutGrid, Star, Phone, Mail, MapPin,
  Clock, ChevronDown, Wallet, CalendarClock, Users, Building2, Zap, Play,
  Megaphone, Utensils, Smartphone, Eye,
} from 'lucide-react';
import { useI18n } from '../i18n';
import Captcha from '../components/Captcha';
import { submitContact } from '../api';
import type { PlanDef, SiteSettings } from '../types';

interface LandingProps {
  navigate: (path: string) => void;
  settings: SiteSettings | null;
  plans: PlanDef[];
}

export const waLink = (phone: string, message: string) =>
  `https://wa.me/${(phone || '').replace(/[^0-9]/g, '')}?text=${encodeURIComponent(message)}`;

const planKeyLabel: Record<string, string> = {
  trial: 'pricing.trial',
  monthly: 'pricing.monthly',
  quarterly: 'pricing.quarterly',
  semiannual: 'pricing.semiannual',
  yearly: 'pricing.yearly',
};

export default function Landing({ navigate, settings, plans }: LandingProps) {
  const { t, lang } = useI18n();
  const phone = settings?.whatsapp || '905000000000';

  const modules = [
    { icon: BedDouble, title: 'm1.title', desc: 'm1.desc', tone: 'bg-brand-50 text-brand-600' },
    { icon: FileSignature, title: 'm2.title', desc: 'm2.desc', tone: 'bg-sky-50 text-sky-600' },
    { icon: Receipt, title: 'm3.title', desc: 'm3.desc', tone: 'bg-emerald-50 text-emerald-600' },
    { icon: MessageCircle, title: 'm4.title', desc: 'm4.desc', tone: 'bg-green-50 text-green-600' },
    { icon: Wrench, title: 'm5.title', desc: 'm5.desc', tone: 'bg-amber-50 text-amber-600' },
    { icon: DoorOpen, title: 'm6.title', desc: 'm6.desc', tone: 'bg-indigo-50 text-indigo-600' },
    { icon: BarChart3, title: 'm7.title', desc: 'm7.desc', tone: 'bg-rose-50 text-rose-600' },
    { icon: Users, title: 'm8.title', desc: 'm8.desc', tone: 'bg-violet-50 text-violet-600' },
  ];

  const faqs = [
    ['faq.q1', 'faq.a1'],
    ['faq.q2', 'faq.a2'],
    ['faq.q3', 'faq.a3'],
    ['faq.q4', 'faq.a4'],
    ['faq.q5', 'faq.a5'],
  ];

  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });
  const [contactKvkk, setContactKvkk] = useState(false);
  const [contactMarketing, setContactMarketing] = useState(false);
  const [contactCaptcha, setContactCaptcha] = useState({ captchaToken: '', captchaAnswer: '' });
  const [contactCaptchaKey, setContactCaptchaKey] = useState(0);
  const [contactState, setContactState] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [contactLoading, setContactLoading] = useState(false);

  const submitContactForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactState(null);
    if (!contactForm.name || !contactForm.email || !contactForm.message) {
      setContactState({ kind: 'err', text: 'Lütfen tüm alanları doldurun.' });
      return;
    }
    if (!contactKvkk) {
      setContactState({ kind: 'err', text: 'KVKK Aydınlatma Metni\'ni okuyup onaylamanız gerekir.' });
      return;
    }
    setContactLoading(true);
    try {
      const res = await submitContact({ ...contactForm, kvkk: contactKvkk, marketing: contactMarketing, ...contactCaptcha });
      setContactState({ kind: 'ok', text: res.message || 'Mesajınız alındı.' });
      setContactForm({ name: '', email: '', message: '' });
      setContactKvkk(false);
      setContactMarketing(false);
      setContactCaptchaKey((k) => k + 1);
    } catch (err: any) {
      setContactState({ kind: 'err', text: err.message || 'Mesaj gönderilemedi.' });
      setContactCaptchaKey((k) => k + 1);
    } finally {
      setContactLoading(false);
    }
  };

  const beds = [
    'occ', 'occ', 'empty', 'res', 'occ', 'empty',
    'empty', 'occ', 'occ', 'empty', 'res', 'occ',
    'occ', 'occ', 'empty', 'empty', 'occ', 'occ',
    'res', 'empty', 'occ', 'occ', 'empty', 'empty',
  ];

  return (
    <div>
      {/* ============================ HERO ============================ */}
      <section className="relative overflow-hidden bg-navy-950 text-white">
        <div className="absolute inset-0 bg-blueprint-dark opacity-60" />
        <div className="absolute -top-40 left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-brand-500/20 blur-[140px]" />
        <div className="absolute bottom-0 right-0 h-72 w-72 rounded-full bg-sky-500/10 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl gap-14 px-5 pb-20 pt-16 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:pb-28 lg:pt-24">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-brand-300">
              <Sparkles className="h-3.5 w-3.5 text-brand-400" />
              {t('hero.badge')}
            </span>
            <h1 className="mt-6 font-display text-balance text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.35rem]">
              {t('hero.title1')}
              <span className="mt-1 block text-brand-400">{t('hero.title2')}</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-navy-100/75 sm:text-lg">{t('hero.subtitle')}</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                onClick={() => navigate('/register')}
                className="group inline-flex items-center gap-2 rounded-xl bg-brand-500 px-6 py-3.5 text-sm font-bold text-navy-950 shadow-lg shadow-brand-500/25 transition-all hover:bg-brand-400"
              >
                {t('hero.cta1')}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>
              <a
                href="#modules"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-6 py-3.5 text-sm font-semibold text-white/85 transition-colors hover:bg-white/5"
              >
                <Play className="h-4 w-4" />
                {t('hero.cta2')}
              </a>
            </div>
            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-white/10 pt-6">
              {[['hero.stat1', 'hero.stat1v'], ['hero.stat2', 'hero.stat2v'], ['hero.stat3', 'hero.stat3v']].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-[11px] uppercase tracking-wide text-navy-100/50">{t(label)}</dt>
                  <dd className="mt-1 font-display text-lg font-bold text-white sm:text-xl">{t(value)}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Dashboard preview */}
          <div className="relative animate-fade-up [animation-delay:120ms]">
            <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-tr from-brand-500/20 via-transparent to-sky-400/10 blur-2xl" />
            <div className="relative rotate-1 rounded-[1.6rem] border border-white/15 bg-white/[0.06] p-2 shadow-2xl shadow-black/40 backdrop-blur">
              <div className="rounded-[1.2rem] bg-white p-5 text-navy-900 shadow-xl">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-navy-400">A Blok · 2. Kat</p>
                    <h3 className="font-display text-lg font-bold">{t('preview.title')}</h3>
                  </div>
                  <span className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                    <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-emerald-500" /> Canlı
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-6 gap-2">
                  {beds.map((b, i) => (
                    <div
                      key={i}
                      className={`flex h-10 items-center justify-center rounded-lg text-[10px] font-bold ${
                        b === 'occ'
                          ? 'bg-navy-900 text-white'
                          : b === 'res'
                          ? 'bg-brand-500 text-white'
                          : 'border border-dashed border-navy-900/20 bg-navy-900/[0.03] text-navy-300'
                      }`}
                    >
                      <BedDouble className="h-4 w-4 opacity-80" />
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap gap-3 text-[11px] font-medium text-navy-500">
                  <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded bg-navy-900" /> {t('preview.occupancy')}</span>
                  <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded border border-dashed border-navy-900/30" /> {t('preview.empty')}</span>
                  <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded bg-brand-500" /> {t('preview.reserved')}</span>
                </div>
                <div className="mt-5 rounded-xl bg-navy-950 p-4 text-white">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-navy-100/60">{t('preview.payments')}</p>
                    <Wallet className="h-4 w-4 text-brand-400" />
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-lg bg-white/5 py-2">
                      <p className="text-[10px] text-emerald-300">{t('preview.collected')}</p>
                      <p className="mt-0.5 text-sm font-bold">148.500</p>
                    </div>
                    <div className="rounded-lg bg-white/5 py-2">
                      <p className="text-[10px] text-amber-300">{t('preview.pending')}</p>
                      <p className="mt-0.5 text-sm font-bold">23.000</p>
                    </div>
                    <div className="rounded-lg bg-white/5 py-2">
                      <p className="text-[10px] text-rose-300">{t('preview.overdue')}</p>
                      <p className="mt-0.5 text-sm font-bold">6.500</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="absolute -bottom-5 -left-4 hidden animate-floaty items-center gap-2 rounded-2xl border border-white/10 bg-navy-900/90 px-4 py-3 shadow-xl backdrop-blur sm:flex">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400"><Check className="h-4 w-4" /></span>
              <div>
                <p className="text-[11px] text-navy-100/60">Aidat</p>
                <p className="text-sm font-bold text-white">Tahsil edildi</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================ MODULES ============================ */}
      <section id="modules" className="relative bg-paper py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-bold uppercase tracking-wide text-brand-700">
              <LayoutGrid className="h-3.5 w-3.5" /> {t('nav.modules')}
            </span>
            <h2 className="mt-4 font-display text-balance text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl">{t('modules.title')}</h2>
            <p className="mt-3 text-base leading-relaxed text-navy-600">{t('modules.subtitle')}</p>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {modules.map((m, i) => {
              const Icon = m.icon;
              return (
                <div
                  key={i}
                  className="group rounded-2xl border border-navy-900/[0.07] bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-brand-500/30 hover:shadow-xl hover:shadow-navy-900/5"
                >
                  <span className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${m.tone}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-display text-base font-bold leading-snug text-navy-900">{t(m.title)}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-navy-500">{t(m.desc)}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============================ RESIDENCE BOARD (new feature) ============================ */}
      <section id="board" className="relative overflow-hidden bg-white py-20 sm:py-24">
        <div className="absolute inset-0 bg-blueprint opacity-[0.35]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-[1fr_1.05fr]">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-navy-900 px-3 py-1 text-xs font-bold uppercase tracking-wide text-brand-300">
              <Sparkles className="h-3.5 w-3.5" /> {t('board.badge')}
            </span>
            <h2 className="mt-4 font-display text-balance text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl">
              {t('board.title')}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-navy-600">{t('board.subtitle')}</p>

            <ul className="mt-7 space-y-4">
              {[
                { icon: Megaphone, title: 'board.f1', desc: 'board.f1d', tone: 'bg-brand-50 text-brand-600' },
                { icon: Utensils, title: 'board.f2', desc: 'board.f2d', tone: 'bg-emerald-50 text-emerald-600' },
                { icon: Smartphone, title: 'board.f3', desc: 'board.f3d', tone: 'bg-sky-50 text-sky-600' },
              ].map((f, i) => {
                const Icon = f.icon;
                return (
                  <li key={i} className="flex gap-3.5">
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${f.tone}`}>
                      <Icon className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="font-display text-base font-bold text-navy-900">{t(f.title)}</p>
                      <p className="mt-0.5 text-sm leading-relaxed text-navy-500">{t(f.desc)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
            <button
              onClick={() => navigate('/register')}
              className="group mt-8 inline-flex items-center gap-2 rounded-xl bg-navy-900 px-6 py-3.5 text-sm font-bold text-white transition-colors hover:bg-navy-800"
            >
              {t('hero.cta1')}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>

          {/* Mock board preview */}
          <div className="relative">
            <div className="absolute -inset-3 rounded-[2rem] bg-gradient-to-tr from-brand-500/15 via-transparent to-sky-400/10 blur-2xl" />
            <div className="relative overflow-hidden rounded-[1.6rem] border border-navy-900/10 bg-navy-950 p-2 shadow-2xl shadow-navy-900/25">
              <div className="rounded-[1.2rem] bg-navy-950 p-5 text-white ring-1 ring-white/10">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-brand-400">
                      <Building2 className="h-4.5 w-4.5" />
                    </span>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-400">Tesis Panosu</p>
                      <p className="font-display text-sm font-bold">{t('board.previewTitle')}</p>
                    </div>
                  </div>
                  <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[10px] font-bold text-emerald-300">
                    <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-emerald-400" /> Canlı
                  </span>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-navy-100/50">
                      <Megaphone className="h-3.5 w-3.5 text-brand-400" /> {t('board.previewAnn')}
                    </p>
                    <div className="rounded-xl border border-brand-500/30 bg-white/[0.06] p-3">
                      <p className="text-xs font-bold text-white">{t('board.sampleAnn')}</p>
                      <p className="mt-1 text-[11px] leading-relaxed text-navy-100/60">{t('board.sampleAnnBody')}</p>
                      <p className="mt-2 text-[10px] text-navy-100/35">04.12.2026</p>
                    </div>
                  </div>

                  <div>
                    <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-navy-100/50">
                      <Utensils className="h-3.5 w-3.5 text-emerald-400" /> {t('board.previewMenu')}
                    </p>
                    <div className="overflow-hidden rounded-xl border border-white/10">
                      <table className="w-full text-[11px]">
                        <tbody className="divide-y divide-white/5">
                          {[
                            ['Pazartesi', 'Mercimek', 'İzmir Köfte'],
                            ['Salı', 'Ezogelin', 'Tavuk Sote'],
                            ['Çarşamba', 'Yayla', 'Kuru Fasulye'],
                          ].map((r) => (
                            <tr key={r[0]} className="hover:bg-white/[0.03]">
                              <td className="whitespace-nowrap px-2.5 py-2 font-semibold text-brand-300">{r[0]}</td>
                              <td className="px-2.5 py-2 text-navy-100/70">{r[1]}</td>
                              <td className="px-2.5 py-2 text-navy-100/70">{r[2]}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between rounded-xl bg-white/[0.04] px-3 py-2 ring-1 ring-white/10">
                  <span className="font-mono text-[11px] text-navy-100/50">apart.polimersoft.com/pano/PLM-XXXXXX</span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-brand-500 px-2 py-1 text-[10px] font-bold text-navy-950">
                    <Eye className="h-3 w-3" /> Girişsiz
                  </span>
                </div>
              </div>
            </div>
            <div className="absolute -bottom-4 -left-4 hidden items-center gap-2 rounded-2xl border border-navy-900/10 bg-white px-4 py-3 shadow-xl sm:flex">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><Check className="h-4 w-4" /></span>
              <div>
                <p className="text-[11px] text-navy-400">Menü güncellendi</p>
                <p className="text-sm font-bold text-navy-900">Anında yayında</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================ STEPS ============================ */}
      <section id="features" className="bg-white py-16 sm:py-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-3">
          {[
            { icon: Building2, t: lang === 'tr' ? 'İşletmenizi tanımlayın' : 'Describe your property', d: lang === 'tr' ? 'İşletme adı ve giriş bilgileriyle hesabınızı açın. Blok, kat ve odalarınızı ekleyin.' : 'Create your account with the business name and login details. Add blocks, floors and rooms.' },
            { icon: Users, t: lang === 'tr' ? 'Kayıtları içeri aktarın' : 'Bring your records in', d: lang === 'tr' ? 'Öğrenci ve misafir kayıtlarını ekleyin; mevcut Excel listenizi bizimle paylaşın.' : 'Add student and guest records, or share your existing Excel list with us.' },
            { icon: Zap, t: lang === 'tr' ? 'Günlük işe başlayın' : 'Start the daily work', d: lang === 'tr' ? 'Doluluk, taksit ve giriş-çıkış kayıtlarını tek ekrandan yönetin.' : 'Manage occupancy, instalments and check-in records from one screen.' },
          ].map((s, i) => {
            const Icon = s.icon;
            return (
              <div key={i} className="relative flex gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-white">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-brand-600">0{i + 1}</p>
                  <h3 className="mt-1 font-display text-lg font-bold text-navy-900">{s.t}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-navy-500">{s.d}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ============================ PRICING ============================ */}
      <section id="pricing" className="relative overflow-hidden bg-navy-900 py-20 text-white sm:py-24">
        <div className="absolute inset-0 bg-blueprint-dark opacity-50" />
        <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-bold uppercase tracking-wide text-brand-300">
              <Receipt className="h-3.5 w-3.5" /> {t('nav.pricing')}
            </span>
            <h2 className="mt-4 font-display text-balance text-3xl font-extrabold tracking-tight sm:text-4xl">{t('pricing.title')}</h2>
            <p className="mt-3 text-navy-100/70">{t('pricing.subtitle')}</p>
          </div>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {plans.map((p) => {
              const isTrial = p.key === 'trial';
              const isFeatured = p.key === 'quarterly';
              return (
                <div
                  key={p.key}
                  className={`relative flex flex-col rounded-2xl border p-5 transition-transform hover:-translate-y-1 ${
                    isFeatured
                      ? 'border-brand-400/60 bg-white text-navy-900 shadow-2xl shadow-brand-500/20 lg:-translate-y-2'
                      : 'border-white/10 bg-white/[0.04] text-white'
                  }`}
                >
                  {isFeatured && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-brand-500 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-navy-950">
                      {t('pricing.popular')}
                    </span>
                  )}
                  <p className={`text-sm font-bold ${isFeatured ? 'text-brand-700' : 'text-brand-300'}`}>{t(planKeyLabel[p.key] || 'pricing.monthly')}</p>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="font-display text-3xl font-extrabold">{isTrial ? '7' : p.days}</span>
                    <span className={`text-xs ${isFeatured ? 'text-navy-500' : 'text-navy-100/60'}`}>{t('pricing.days')}</span>
                  </div>
                  <ul className={`mt-4 flex-1 space-y-2 text-xs ${isFeatured ? 'text-navy-600' : 'text-navy-100/70'}`}>
                    <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-emerald-500" /> {p.maxBeds < 0 ? t('pricing.unlimited') : `${p.maxBeds} ${t('pricing.beds')}`}</li>
                    <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-emerald-500" /> {p.maxBranches < 0 ? t('pricing.unlimited') : `${p.maxBranches} ${t('pricing.branches')}`}</li>
                    <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-emerald-500" /> {isTrial ? (lang === 'tr' ? 'Tüm modüller' : 'All modules') : (lang === 'tr' ? 'Destek dahil' : 'Includes support')}</li>
                  </ul>
                  {isTrial ? (
                    <button
                      onClick={() => navigate('/register')}
                      className={`mt-5 w-full rounded-xl px-3 py-2.5 text-sm font-bold transition-colors ${
                        isFeatured ? 'bg-brand-500 text-white hover:bg-brand-600' : 'bg-white text-navy-900 hover:bg-brand-400'
                      }`}
                    >
                      {t('pricing.trialBtn')}
                    </button>
                  ) : (
                    <a
                      href={waLink(phone, `Merhaba, Polimersoft Apart ve Yurt Yönetim Sistemi için ${t(planKeyLabel[p.key])} paketi hakkında bilgi almak ve lisans satın almak istiyorum.`)}
                      target="_blank"
                      rel="noreferrer"
                      className={`mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-bold transition-colors ${
                        isFeatured ? 'bg-navy-900 text-white hover:bg-navy-800' : 'border border-white/15 text-white hover:bg-white/10'
                      }`}
                    >
                      <MessageCircle className="h-4 w-4" /> {t('pricing.contactBtn')}
                    </a>
                  )}
                </div>
              );
            })}
          </div>
          <p className="mt-6 text-center text-xs text-navy-100/50">{t('pricing.note')}</p>
          <div className="mx-auto mt-5 max-w-3xl rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-center text-[11px] leading-relaxed text-navy-100/70">
            <strong className="text-white">Ön Bilgilendirme:</strong> Sitede online ödeme veya checkout bulunmaz; fiyatlar, KDV dahil tutarlar ve ön bilgilendirme satın alma öncesinde tarafınıza iletilir. Hizmet dijitaldir, ödeme onaylandığında lisans hesabınıza elektronik olarak tanımlanır. 6502 sayılı Kanun m.15/1-ğ uyarınca dijital hizmetin ifasına başlandığı anda cayma hakkı kullanılamaz; ifaya başlanmamışsa 14 gün içinde iade edilir. Abonelik süre sonunda otomatik yenilenmez; talebiniz üzerine uzatılır. İptal ve iade taleplerinizi info@polimersoft.com veya WhatsApp üzerinden iletebilirsiniz. Ayrıntılar için{' '}
            <button type="button" onClick={() => navigate('/kvkk')} className="font-semibold text-brand-300 underline underline-offset-2">KVKK ve Ön Bilgilendirme</button>{' '}
            metnine bakın.
          </div>
        </div>
      </section>

      {/* ============================ ABOUT + CONTACT ============================ */}
      <section id="about" className="bg-paper py-20 sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-bold uppercase tracking-wide text-brand-700">
              <Star className="h-3.5 w-3.5" /> {t('about.title')}
            </span>
            <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-navy-900">{settings?.siteName || 'Polimersoft'}</h2>
            <p className="mt-4 whitespace-pre-line text-base leading-relaxed text-navy-600">{settings?.about}</p>
            <div className="mt-6 flex items-center gap-3 rounded-2xl border border-navy-900/10 bg-white p-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><ShieldCheck className="h-5 w-5" /></span>
              <p className="text-sm text-navy-600">{lang === 'tr' ? 'Veriler işletmenize özel izole alanda tutulur. Her işletme yalnızca kendi kayıtlarını görür.' : 'Data is isolated per property. Each business only sees its own records.'}</p>
            </div>
          </div>
          <div id="contact" className="rounded-3xl border border-navy-900/10 bg-white p-7 shadow-sm sm:p-9">
            <h3 className="font-display text-2xl font-bold text-navy-900">{t('contact.title')}</h3>
            <p className="mt-2 text-sm text-navy-500">{settings?.siteSubtitle}</p>
            <div className="mt-6 space-y-4">
              {[
                { icon: Phone, label: t('contact.phone'), value: settings?.phone },
                { icon: Mail, label: t('contact.email'), value: settings?.email },
                { icon: MapPin, label: t('contact.address'), value: settings?.address },
                { icon: Clock, label: t('contact.hours'), value: settings?.workingHours },
              ].map((row, i) => {
                const Icon = row.icon;
                return (
                  <div key={i} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy-900/5 text-navy-700"><Icon className="h-4 w-4" /></span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-navy-400">{row.label}</p>
                      <p className="text-sm font-medium text-navy-800 break-words">{row.value || '—'}</p>
                    </div>
                  </div>
                );
              })}
            </div>
            <a
              href={waLink(phone, 'Merhaba, Polimersoft Apart ve Yurt Yönetim Sistemi hakkında bilgi almak istiyorum.')}
              target="_blank"
              rel="noreferrer"
              className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-5 py-3 text-sm font-bold text-white transition-opacity hover:opacity-90"
            >
              <MessageCircle className="h-4 w-4" /> {t('contact.whatsapp')}
            </a>

            <form onSubmit={submitContactForm} className="mt-7 space-y-3 border-t border-navy-900/10 pt-6">
              <p className="text-sm font-bold text-navy-900">Bize yazın</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  required
                  value={contactForm.name}
                  onChange={(e) => setContactForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Adınız"
                  className="w-full rounded-xl border border-navy-900/15 bg-white px-3.5 py-2.5 text-sm text-navy-900 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                />
                <input
                  required
                  type="email"
                  value={contactForm.email}
                  onChange={(e) => setContactForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="E-posta"
                  className="w-full rounded-xl border border-navy-900/15 bg-white px-3.5 py-2.5 text-sm text-navy-900 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                />
              </div>
              <textarea
                required
                rows={3}
                value={contactForm.message}
                onChange={(e) => setContactForm((f) => ({ ...f, message: e.target.value }))}
                placeholder="Mesajınız"
                className="w-full rounded-xl border border-navy-900/15 bg-white px-3.5 py-2.5 text-sm text-navy-900 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
              />
              <label className="flex items-start gap-2.5 rounded-xl border border-navy-900/10 bg-paper/60 p-3 text-xs leading-relaxed text-navy-600">
                <input type="checkbox" checked={contactKvkk} onChange={(e) => setContactKvkk(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-brand-500" />
                <span>
                  <button type="button" onClick={() => navigate('/kvkk')} className="font-semibold text-brand-600 underline-offset-2 hover:underline">{t('legal.kvkk')}</button>
                  &apos;ni okudum, aydınlatıldım.
                </span>
              </label>
              <label className="flex items-start gap-2.5 rounded-xl border border-navy-900/10 bg-paper/60 p-3 text-xs leading-relaxed text-navy-600">
                <input type="checkbox" checked={contactMarketing} onChange={(e) => setContactMarketing(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-brand-500" />
                <span>Ürün, kampanya ve duyurular hakkında e-posta veya SMS ile bilgilendirilmek istiyorum. Bu izni dilediğim zaman geri alabileceğimi biliyorum.</span>
              </label>
              <div className="rounded-xl border border-navy-900/10 bg-paper/60 p-3 [&_label]:text-navy-500 [&_input]:border-navy-900/15 [&_input]:bg-white [&_input]:text-navy-900 [&_input]:placeholder-navy-400">
                <Captcha resetSignal={contactCaptchaKey} onChange={(v) => setContactCaptcha({ captchaToken: v.captchaToken, captchaAnswer: v.captchaAnswer })} />
              </div>
              {contactState && (
                <p className={`rounded-xl px-3 py-2 text-xs font-medium ${contactState.kind === 'ok' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                  {contactState.text}
                </p>
              )}
              <button
                type="submit"
                disabled={contactLoading}
                className="w-full rounded-xl bg-navy-900 py-3 text-sm font-bold text-white transition-colors hover:bg-navy-800 disabled:opacity-60"
              >
                {contactLoading ? 'Gönderiliyor…' : 'Mesajı gönder'}
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* ============================ FAQ ============================ */}
      <section id="faq" className="bg-white py-20 sm:py-24">
        <div className="mx-auto max-w-3xl px-5 sm:px-8">
          <div className="text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-navy-900/5 px-3 py-1 text-xs font-bold uppercase tracking-wide text-navy-700">
              <CalendarClock className="h-3.5 w-3.5" /> {t('nav.faq')}
            </span>
            <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl">{t('faq.title')}</h2>
          </div>
          <div className="mt-10 space-y-3">
            {faqs.map(([q, a], i) => (
              <div key={i} className="overflow-hidden rounded-2xl border border-navy-900/10 bg-paper/60">
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-start"
                  aria-expanded={openFaq === i}
                >
                  <span className="font-semibold text-navy-900">{t(q)}</span>
                  <ChevronDown className={`h-4 w-4 shrink-0 text-navy-400 transition-transform ${openFaq === i ? 'rotate-180' : ''}`} />
                </button>
                {openFaq === i && <p className="px-5 pb-5 text-sm leading-relaxed text-navy-600">{t(a)}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============================ CTA ============================ */}
      <section className="bg-paper pb-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-brand-500 px-7 py-12 text-navy-950 sm:px-12 sm:py-14">
            <div className="absolute inset-0 bg-blueprint opacity-30" />
            <div className="relative flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{t('cta.title')}</h2>
                <p className="mt-2 max-w-xl text-sm font-medium text-navy-900/70">{t('cta.subtitle')}</p>
              </div>
              <button
                onClick={() => navigate('/register')}
                className="group inline-flex shrink-0 items-center gap-2 rounded-xl bg-navy-950 px-6 py-3.5 text-sm font-bold text-white transition-colors hover:bg-navy-800"
              >
                {t('cta.button')}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
