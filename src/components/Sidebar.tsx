import React from 'react';
import {
  LayoutDashboard, Users, BedDouble, Utensils, CreditCard, Wrench, DoorOpen,
  BarChart3, Megaphone, ShieldCheck, FileSignature, BellRing, LogOut, UserCog,
} from 'lucide-react';
import { Brand } from './Brand';
import type { AppUser, LicenseSummary } from '../types';

interface NavItem {
  id: string;
  name: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ALL_ITEMS: NavItem[] = [
  { id: 'overview', name: 'Genel Bakış', icon: LayoutDashboard },
  { id: 'students', name: 'Öğrenci & Misafir', icon: Users },
  { id: 'rooms', name: 'Oda & Yatak Haritası', icon: BedDouble },
  { id: 'contracts', name: 'Sözleşmeler', icon: FileSignature },
  { id: 'payments', name: 'Finans & Taksit', icon: CreditCard },
  { id: 'reminders', name: 'Borç Hatırlatma', icon: BellRing },
  { id: 'maintenance', name: 'Arıza & Bakım', icon: Wrench },
  { id: 'attendance', name: 'Giriş-Çıkış & İzin', icon: DoorOpen },
  { id: 'reports', name: 'Raporlar', icon: BarChart3 },
  { id: 'announcements', name: 'Duyurular', icon: Megaphone },
  { id: 'cafeteria', name: 'Yemekhane', icon: Utensils },
  { id: 'team', name: 'Personel & Yetki', icon: ShieldCheck },
  { id: 'account', name: 'Hesap & Paket', icon: UserCog },
];

const ROLE_ACCESS: Record<string, string[]> = {
  manager: ALL_ITEMS.map((i) => i.id),
  accounting: ['overview', 'payments', 'reminders', 'reports', 'contracts'],
  reception: ['overview', 'students', 'rooms', 'contracts', 'attendance', 'announcements'],
  technical: ['overview', 'maintenance'],
};

export default function Sidebar({
  activeTab,
  setActiveTab,
  dormitoryName,
  currentUser,
  license,
  onLogout,
}: {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  dormitoryName: string;
  currentUser: AppUser;
  license?: LicenseSummary | null;
  onLogout: () => void;
}) {
  const allowed = ROLE_ACCESS[currentUser.role] || ROLE_ACCESS.manager;
  const items = ALL_ITEMS.filter((i) => allowed.includes(i.id));
  const days = license?.daysRemaining ?? 0;
  const vip = !!license?.hasFullAccess;

  return (
    <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col border-r border-white/5 bg-navy-950 text-white">
      <div className="border-b border-white/5 p-5">
        <Brand dark />
        <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.04] p-3">
          <p className="truncate text-sm font-semibold text-white" title={dormitoryName}>{dormitoryName}</p>
          <div className="mt-1.5 flex items-center gap-1.5">
            {license ? (
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${vip ? 'bg-amber-400/20 text-amber-200' : license.expired ? 'bg-rose-500/15 text-rose-300' : days <= 5 ? 'bg-amber-500/15 text-amber-300' : 'bg-emerald-500/15 text-emerald-300'}`}>
                {vip ? 'VIP Demo · Tüm özellikler' : license.expired ? 'Lisans doldu' : `${license.planName} · ${days} gün`}
              </span>
            ) : (
              <span className="text-[10px] text-navy-100/40">Lisans bilgisi yok</span>
            )}
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
        {items.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                active ? 'bg-brand-500 text-navy-950 shadow-lg shadow-brand-500/20' : 'text-navy-100/60 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon className={`h-4.5 w-4.5 ${active ? 'text-navy-950' : 'text-navy-100/50'}`} />
              <span>{item.name}</span>
            </button>
          );
        })}
      </nav>

      <div className="border-t border-white/5 p-3">
        <div className="flex items-center gap-2.5 rounded-xl bg-white/[0.04] p-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500 text-xs font-bold text-navy-950">
            {currentUser.fullName.slice(0, 2).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-white">{currentUser.fullName}</p>
            <p className="truncate text-[10px] text-navy-100/40">@{currentUser.username}</p>
          </div>
        </div>
        <button
          onClick={onLogout}
          className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 py-2 text-xs font-semibold text-navy-100/60 transition-colors hover:bg-white/5 hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" /> Oturumu Kapat
        </button>
        <p className="mt-3 text-center text-[10px] text-navy-100/25">Polimersoft © {new Date().getFullYear()}</p>
      </div>
    </aside>
  );
}
