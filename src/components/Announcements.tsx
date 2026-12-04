import React, { useState } from 'react';
import { Megaphone, Plus, Trash2, Loader2, Bell, Copy, ExternalLink, Pencil, MessageCircle, CheckCircle2 } from 'lucide-react';
import type { Announcement } from '../types';

const inputCls =
  'w-full rounded-xl border border-navy-900/15 bg-white px-3.5 py-2.5 text-sm text-navy-900 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20';
const labelCls = 'mb-1.5 block text-xs font-bold uppercase tracking-wide text-navy-500';
const today = new Date().toISOString().slice(0, 10);

export default function Announcements({
  announcements,
  propertyCode,
  onCreate,
  onDelete,
  onToggle,
  onUpdate,
}: {
  announcements: Announcement[];
  propertyCode?: string;
  onCreate: (a: Omit<Announcement, 'id'>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onToggle: (a: Announcement) => Promise<void>;
  onUpdate: (id: string, patch: Partial<Announcement>) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [form, setForm] = useState({ title: '', content: '' });

  const boardUrl = propertyCode ? `${window.location.origin}/pano/${propertyCode}` : '';

  const startCreate = () => {
    setEditing(null);
    setForm({ title: '', content: '' });
    setOpen(true);
  };

  const startEdit = (a: Announcement) => {
    setEditing(a);
    setForm({ title: a.title, content: a.content });
    setOpen(true);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (editing) {
        await onUpdate(editing.id, { title: form.title, content: form.content });
      } else {
        await onCreate({ ...form, date: today, active: true });
      }
      setOpen(false);
      setEditing(null);
      setForm({ title: '', content: '' });
    } finally {
      setBusy(false);
    }
  };

  const copy = async (a: Announcement) => {
    try {
      await navigator.clipboard.writeText(`${a.title}\n\n${a.content}`);
      setCopied(a.id);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      /* ignore */
    }
  };

  const shareWhatsApp = (a: Announcement) => {
    window.open(`https://wa.me/?text=${encodeURIComponent(`${a.title}\n\n${a.content}`)}`, '_blank');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-900">Duyurular</h1>
          <p className="mt-1 text-sm text-navy-500">Tesis sakinlerine yönelik duyuruları yayınlayın. Yayınlanan duyurular genel bakışta ve tesis panosunda görünür.</p>
        </div>
        <div className="flex gap-2">
          {boardUrl && (
            <a
              href={boardUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-navy-900/15 bg-white px-3.5 py-2.5 text-sm font-semibold text-navy-700 hover:bg-navy-900/5"
            >
              <ExternalLink className="h-4 w-4" /> Tesis panosu
            </a>
          )}
          <button onClick={startCreate} className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-navy-800">
            <Plus className="h-4 w-4" /> Yeni Duyuru
          </button>
        </div>
      </div>

      {boardUrl && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-500/20 bg-brand-50/60 p-4">
          <div className="flex items-center gap-2 text-sm text-navy-700">
            <Megaphone className="h-4 w-4 text-brand-600" />
            <span>Sakinler için paylaşılabilir pano bağlantısı:</span>
            <code className="rounded-md bg-white px-2 py-0.5 font-mono text-xs text-navy-900">{boardUrl}</code>
          </div>
          <button
            onClick={() => navigator.clipboard?.writeText(boardUrl)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-navy-800 ring-1 ring-navy-900/10 hover:bg-navy-900/5"
          >
            <Copy className="h-3.5 w-3.5" /> Bağlantıyı kopyala
          </button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {announcements.map((a) => (
          <div key={a.id} className="rounded-2xl border border-navy-900/10 bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${a.active ? 'bg-brand-50 text-brand-600' : 'bg-slate-100 text-slate-400'}`}><Megaphone className="h-4 w-4" /></span>
                <div>
                  <p className="font-semibold text-navy-900">{a.title}</p>
                  <p className="text-[11px] text-navy-400">{a.date}</p>
                </div>
              </div>
              <button
                onClick={() => onToggle(a)}
                className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${a.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}
              >
                {a.active ? 'Yayında' : 'Pasif'}
              </button>
            </div>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-navy-600">{a.content}</p>
            <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-navy-900/5 pt-3">
              <button onClick={() => startEdit(a)} className="inline-flex items-center gap-1 rounded-lg border border-navy-900/15 px-2.5 py-1.5 text-xs font-semibold text-navy-700 hover:bg-navy-900/5">
                <Pencil className="h-3.5 w-3.5" /> Düzenle
              </button>
              <button onClick={() => copy(a)} className="inline-flex items-center gap-1 rounded-lg border border-navy-900/15 px-2.5 py-1.5 text-xs font-semibold text-navy-700 hover:bg-navy-900/5">
                {copied === a.id ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />} {copied === a.id ? 'Kopyalandı' : 'Kopyala'}
              </button>
              <button onClick={() => shareWhatsApp(a)} className="inline-flex items-center gap-1 rounded-lg bg-[#25D366]/10 px-2.5 py-1.5 text-xs font-bold text-[#128C4B] hover:bg-[#25D366]/20">
                <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
              </button>
              <button onClick={() => onDelete(a.id)} className="ml-auto rounded-lg p-1.5 text-rose-500 hover:bg-rose-50" aria-label="Sil"><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
          </div>
        ))}
        {!announcements.length && (
          <div className="sm:col-span-2 rounded-2xl border border-dashed border-navy-900/15 bg-white/60 p-10 text-center text-sm text-navy-400">
            Henüz duyuru yok. “Yeni Duyuru” ile ilk duyurunuzu oluşturun.
          </div>
        )}
      </div>

      {open && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-navy-900/10 px-5 py-4">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-navy-900"><Bell className="h-5 w-5 text-brand-500" /> {editing ? 'Duyuruyu Düzenle' : 'Yeni Duyuru'}</h2>
              <button onClick={() => setOpen(false)} className="rounded-lg p-1.5 text-navy-400 hover:bg-navy-900/5">✕</button>
            </div>
            <form onSubmit={submit} className="space-y-3.5 p-5">
              <div><label className={labelCls}>Başlık *</label><input required className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Örn: Su kesintisi hakkında" /></div>
              <div><label className={labelCls}>İçerik *</label><textarea required rows={5} className={inputCls} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} placeholder="Duyuru metni…" /></div>
              <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 py-3 text-sm font-bold text-white disabled:opacity-60">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} {editing ? 'Kaydet' : 'Yayınla'}</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
