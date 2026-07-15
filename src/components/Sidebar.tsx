import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Users, 
  BedDouble, 
  Utensils, 
  CreditCard, 
  Wrench, 
  Database,
  Building,
  Pencil,
  Check,
  X,
  LogOut
} from 'lucide-react';
import { AppUser } from '../types';
import { getDaysRemaining } from '../licenseUtils';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  dormitoryName: string;
  setDormitoryName: (name: string) => void;
  currentUser: AppUser | null;
  onLogout: () => void;
}

export default function Sidebar({ 
  activeTab, 
  setActiveTab, 
  dormitoryName, 
  setDormitoryName,
  currentUser,
  onLogout
}: SidebarProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [tempName, setTempName] = useState(dormitoryName);

  useEffect(() => {
    setTempName(dormitoryName);
  }, [dormitoryName]);
  const menuItems = [
    { id: 'overview', name: 'Genel Bakış', icon: LayoutDashboard },
    { id: 'students', name: 'Üye Yönetimi', icon: Users },
    { id: 'rooms', name: 'Oda Yönetimi', icon: BedDouble },
    { id: 'cafeteria', name: 'Yemekhane Takibi', icon: Utensils },
    { id: 'payments', name: 'Gelir-Gider & Bilanço', icon: CreditCard },
    { id: 'issues', name: 'Arıza Bildirimleri', icon: Wrench },
    { id: 'system', name: 'Lisans & Yedekleme', icon: Database },
  ].filter(item => {
    if (currentUser?.role === 'Admin') {
      return item.id === 'system';
    }
    return true;
  });

  const handleSaveName = () => {
    if (tempName.trim()) {
      setDormitoryName(tempName.trim());
      setIsEditing(false);
    }
  };

  const handleCancelName = () => {
    setTempName(dormitoryName);
    setIsEditing(false);
  };

  return (
    <div id="sidebar-container" className="w-64 bg-slate-900 text-slate-100 flex flex-col border-r border-slate-800 h-screen sticky top-0 shrink-0">
      <div className="p-5 border-b border-slate-800 flex flex-col space-y-3">
        <div className="flex items-center space-x-3">
          <Building className="h-8 w-8 text-indigo-400 shrink-0" />
          <div className="flex-1 min-w-0">
            {currentUser?.role === 'Admin' ? (
              <div>
                <h1 className="font-sans font-bold text-base tracking-tight text-white truncate" title="Sistem Yönetimi">
                  Polimersoft Panel
                </h1>
                <p className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider mt-0.5">Sistem Yönetimi</p>
              </div>
            ) : (
              <>
                {isEditing ? (
                  <div className="flex flex-col space-y-1.5">
                    <input
                      type="text"
                      value={tempName}
                      onChange={(e) => setTempName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSaveName();
                        if (e.key === 'Escape') handleCancelName();
                      }}
                      className="bg-slate-800 text-white text-sm font-sans font-semibold rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-indigo-500 w-full"
                      autoFocus
                    />
                    <div className="flex space-x-1 justify-end">
                      <button
                        onClick={handleSaveName}
                        className="p-1 hover:bg-slate-700 text-emerald-400 rounded transition-colors"
                        title="Kaydet"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={handleCancelName}
                        className="p-1 hover:bg-slate-700 text-rose-400 rounded transition-colors"
                        title="İptal"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between group">
                    <h1 className="font-sans font-bold text-base tracking-tight text-white truncate mr-1" title={dormitoryName}>
                      {dormitoryName}
                    </h1>
                    <button
                      onClick={() => { setTempName(dormitoryName); setIsEditing(true); }}
                      className="p-1 text-slate-500 hover:text-slate-300 rounded hover:bg-slate-800 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-all shrink-0"
                      title="Apart İsmini Değiştir"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
                <p className="text-[11px] text-indigo-300 font-medium mt-0.5">Otomasyon Sistemi</p>
              </>
            )}
          </div>
        </div>
      </div>
      
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              id={`sidebar-tab-${item.id}`}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-150 ${
                isActive 
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10' 
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
              }`}
            >
              <Icon className={`h-5 w-5 ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'}`} />
              <span>{item.name}</span>
            </button>
          );
        })}
      </nav>

      {/* Active User Information & Logout */}
      {currentUser && (
        <div className="p-4 border-t border-slate-800 bg-slate-950/20 flex flex-col space-y-3 shrink-0">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center font-bold text-white shadow-md text-sm uppercase">
              {currentUser.fullName.slice(0, 2)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-white truncate leading-tight">{currentUser.fullName}</p>
              <div className="flex items-center space-x-1.5 mt-0.5">
                <span className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${
                  currentUser.role === 'Admin' ? 'bg-indigo-500/10 text-indigo-300 border border-indigo-500/20' : 'bg-slate-800 text-slate-400'
                }`}>
                  {currentUser.role}
                </span>
                <span className="text-[9px] text-slate-500 font-mono">@{currentUser.username}</span>
              </div>
              <div className="mt-1.5">
                {currentUser.role === 'Admin' ? (
                  <span className="text-[10px] text-emerald-400 font-bold bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">Lisans: Sınırsız / Süresiz</span>
                ) : (
                  (() => {
                    const days = currentUser.licenseExpiresAt ? getDaysRemaining(currentUser.licenseExpiresAt) : 0;
                    return (
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                        days <= 15 
                          ? 'bg-amber-500/10 text-amber-300 border-amber-500/20' 
                          : 'bg-indigo-500/10 text-indigo-300 border-indigo-500/20'
                      }`}>
                        Lisans: {days > 0 ? `${days} Gün Kaldı` : 'Süresi Doldu'}
                      </span>
                    );
                  })()
                )}
              </div>
            </div>
          </div>
          
          <button
            onClick={onLogout}
            className="w-full py-2 px-3 border border-slate-800 hover:border-slate-700 bg-slate-900/50 hover:bg-slate-800/50 text-slate-400 hover:text-white rounded-xl text-xs font-semibold transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Oturumu Kapat</span>
          </button>
        </div>
      )}

      <div className="p-4 border-t border-slate-800/80 bg-slate-950/50 text-center shrink-0">
        <div className="text-[10px] text-slate-500 font-sans leading-relaxed">
          <p className="font-semibold text-slate-400">Polimersoft</p>
          <p className="mt-0.5 text-[9px] text-slate-600">Sistem Lisans Sahibi © 2026</p>
        </div>
      </div>
    </div>
  );
}
