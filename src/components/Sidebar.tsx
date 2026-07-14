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
  X
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  dormitoryName: string;
  setDormitoryName: (name: string) => void;
}

export default function Sidebar({ activeTab, setActiveTab, dormitoryName, setDormitoryName }: SidebarProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [tempName, setTempName] = useState(dormitoryName);

  useEffect(() => {
    setTempName(dormitoryName);
  }, [dormitoryName]);
  const menuItems = [
    { id: 'overview', name: 'Genel Bakış', icon: LayoutDashboard },
    { id: 'students', name: 'Öğrenci Yönetimi', icon: Users },
    { id: 'rooms', name: 'Oda Yönetimi', icon: BedDouble },
    { id: 'cafeteria', name: 'Yemekhane Takibi', icon: Utensils },
    { id: 'payments', name: 'Ödeme Geçmişi', icon: CreditCard },
    { id: 'issues', name: 'Arıza Bildirimleri', icon: Wrench },
    { id: 'setup', name: 'SQL & Setup Rehberi', icon: Database },
  ];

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
                  title="Yurt İsmini Değiştir"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
            <p className="text-[11px] text-indigo-300 font-medium mt-0.5">Otomasyon Sistemi</p>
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

      <div className="p-4 border-t border-slate-800 bg-slate-950/40 text-center">
        <span className="inline-flex items-center space-x-2 text-xs font-mono text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
          <span>MSSQL LocalDB Aktif</span>
        </span>
      </div>
    </div>
  );
}
