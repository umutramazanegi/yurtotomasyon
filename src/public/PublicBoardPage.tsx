import React, { useEffect, useState } from 'react';
import { Megaphone, Utensils, CalendarDays, Loader2, Building2, Sparkles } from 'lucide-react';
import { getPublicBoard, type PublicBoard } from '../api';

const dayOrder = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

export default function PublicBoardPage({ code }: { code: string }) {
  const [board, setBoard] = useState<PublicBoard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const data = await getPublicBoard(code);
        if (alive) setBoard(data);
      } catch (e: any) {
        if (alive) setError(e.message || 'Pano yüklenemedi.');
      } finally {
        if (alive) setLoading(false);
      }
    };
    load();
    const timer = setInterval(load, 60000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [code]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-navy-950 text-white">
        <Loader2 className="h-7 w-7 animate-spin text-brand-400" />
      </div>
    );
  }

  if (error || !board) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-navy-950 p-6 text-center text-white">
        <Building2 className="h-10 w-10 text-brand-400" />
        <h1 className="font-display text-2xl font-bold">Pano bulunamadı</h1>
        <p className="max-w-sm text-sm text-navy-100/60">{error || 'Bu bağlantı geçerli değil. Lütfen işletme kodunu kontrol edin.'}</p>
      </div>
    );
  }

  const menu = [...board.menu].sort((a, b) => dayOrder.indexOf(a.dayName) - dayOrder.indexOf(b.dayName));

  return (
    <div className="min-h-screen bg-navy-950 pb-16 text-white">
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-blueprint-dark opacity-50" />
        <div className="absolute -top-24 left-1/2 h-72 w-[640px] -translate-x-1/2 rounded-full bg-brand-500/20 blur-[120px]" />
        <header className="relative mx-auto max-w-5xl px-5 pb-10 pt-12 sm:px-8">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/15">
              <Building2 className="h-6 w-6 text-brand-400" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-400">Tesis Panosu</p>
              <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">{board.property.name}</h1>
            </div>
          </div>
          <p className="mt-2 text-sm text-navy-100/50">
            {board.property.city ? `${board.property.city} · ` : ''}Kod: <span className="font-mono text-navy-100/80">{board.property.code}</span>
          </p>
        </header>
      </div>

      <main className="mx-auto grid max-w-5xl gap-8 px-5 sm:px-8 lg:grid-cols-[1.1fr_0.9fr]">
        {/* Announcements */}
        <section>
          <div className="mb-4 flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-navy-950"><Megaphone className="h-4.5 w-4.5" /></span>
            <h2 className="font-display text-lg font-bold">Duyurular</h2>
          </div>
          <div className="space-y-3">
            {board.announcements.map((a, i) => (
              <article
                key={a.id}
                className={`rounded-2xl border p-5 ${i === 0 ? 'border-brand-500/40 bg-white/[0.06]' : 'border-white/10 bg-white/[0.03]'}`}
              >
                {i === 0 && (
                  <span className="mb-2 inline-flex items-center gap-1 rounded-full bg-brand-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand-300">
                    <Sparkles className="h-3 w-3" /> Güncel
                  </span>
                )}
                <h3 className="font-display text-base font-bold text-white">{a.title}</h3>
                <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-navy-100/70">{a.content}</p>
                <p className="mt-3 flex items-center gap-1.5 text-[11px] text-navy-100/40"><CalendarDays className="h-3.5 w-3.5" /> {a.date}</p>
              </article>
            ))}
            {!board.announcements.length && (
              <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-10 text-center text-sm text-navy-100/50">
                Şu anda yayınlanmış duyuru yok.
              </div>
            )}
          </div>
        </section>

        {/* Weekly menu */}
        <section>
          <div className="mb-4 flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-brand-400"><Utensils className="h-4.5 w-4.5" /></span>
            <h2 className="font-display text-lg font-bold">Haftalık Yemek Listesi</h2>
          </div>
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
            <table className="w-full text-sm">
              <thead className="bg-white/[0.04] text-left text-[11px] uppercase tracking-wide text-navy-100/50">
                <tr>
                  <th className="px-4 py-2.5">Gün</th>
                  <th className="px-4 py-2.5">Çorba</th>
                  <th className="px-4 py-2.5">Ana Yemek</th>
                  <th className="px-4 py-2.5">Yan Yemek</th>
                  <th className="px-4 py-2.5">Tatlı / Meyve</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {menu.map((m) => (
                  <tr key={m.dayName} className="hover:bg-white/[0.03]">
                    <td className="whitespace-nowrap px-4 py-2.5 font-semibold text-brand-300">{m.dayName}</td>
                    <td className="px-4 py-2.5 text-navy-100/75">{m.soup}</td>
                    <td className="px-4 py-2.5 text-navy-100/75">{m.mainCourse}</td>
                    <td className="px-4 py-2.5 text-navy-100/75">{m.sideDish}</td>
                    <td className="px-4 py-2.5 text-navy-100/75">{m.dessertOrFruit}</td>
                  </tr>
                ))}
                {!menu.length && <tr><td colSpan={5} className="px-4 py-8 text-center text-navy-100/40">Menü henüz girilmemiş.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      <footer className="mx-auto mt-12 max-w-5xl px-5 text-center text-xs text-navy-100/30 sm:px-8">
        Polimersoft · Bu pano otomatik güncellenir.
      </footer>
    </div>
  );
}
