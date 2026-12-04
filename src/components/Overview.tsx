import React, { useState, useEffect } from 'react';
import { 
  Users, 
  BedDouble, 
  CreditCard, 
  Wrench, 
  LogIn, 
  LogOut, 
  ArrowRightLeft, 
  CheckCircle2, 
  AlertTriangle,
  Pencil,
  Check,
  X,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Search,
  Filter,
  Trash,
  Info,
  Megaphone,
  Copy,
  ExternalLink,
  Share2
} from 'lucide-react';
import { Student, Room, StudentLog, Payment, Issue, Announcement } from '../types';

interface OverviewProps {
  students: Student[];
  rooms: Room[];
  payments: Payment[];
  issues: Issue[];
  logs: StudentLog[];
  announcements?: Announcement[];
  propertyCode?: string;
  onAddLog: (studentId: string, type: 'giriş' | 'çıkış', notes?: string) => void;
  onDeleteLog?: (id: string) => void;
  onClearAllLogs?: () => void;
  setActiveTab: (tab: string) => void;
  dormitoryName: string;
  setDormitoryName: (name: string) => void;
}

export default function Overview({ 
  students, 
  rooms, 
  payments, 
  issues, 
  logs, 
  announcements = [],
  propertyCode,
  onAddLog,
  onDeleteLog,
  onClearAllLogs,
  setActiveTab,
  dormitoryName,
  setDormitoryName
}: OverviewProps) {
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [logType, setLogType] = useState<'giriş' | 'çıkış'>('giriş');
  const [logNotes, setLogNotes] = useState('');
  const [logSuccess, setLogSuccess] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [localDormitoryName, setLocalDormitoryName] = useState(dormitoryName);

  // Calendar and advanced log tracking states
  const today = new Date();
  const [calendarYear, setCalendarYear] = useState(today.getFullYear());
  const [calendarMonth, setCalendarMonth] = useState(today.getMonth());
  const [selectedDateStr, setSelectedDateStr] = useState<string | null>(null);
  const [logSearch, setLogSearch] = useState('');
  const [logFilterType, setLogFilterType] = useState<'all' | 'giriş' | 'çıkış'>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [showClearAllConfirm, setShowClearAllConfirm] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('calendar'); // Default to calendar view as requested!

  useEffect(() => {
    setLocalDormitoryName(dormitoryName);
  }, [dormitoryName]);

  // Dynamic calculations
  const totalStudents = students.filter(s => s.status === 'Aktif').length;
  
  const getRoomOccupantsCount = (roomNo: string) => {
    return students.filter(s => s.roomNumber === roomNo && s.status === 'Aktif').length;
  };

  const occupiedRoomsCount = rooms.filter(r => getRoomOccupantsCount(r.roomNumber) > 0 || (r.currentCount && r.currentCount > 0)).length;
  const totalRoomsCount = rooms.length;
  
  // Total rooms capacity vs current filled capacity
  const totalCapacity = rooms.reduce((acc, curr) => acc + curr.capacity, 0);
  const totalFilled = rooms.reduce((acc, curr) => acc + Math.max(curr.currentCount || 0, getRoomOccupantsCount(curr.roomNumber)), 0);

  // Payments calculations
  const completedPayments = payments.filter(p => p.status === 'Ödendi');
  const totalCollected = completedPayments.reduce((acc, curr) => acc + curr.amount, 0);
  const pendingPayments = payments.filter(p => p.status === 'Bekliyor');
  const totalPending = pendingPayments.reduce((acc, curr) => acc + curr.amount, 0);

  // Issues calculations
  const activeIssuesCount = issues.filter(i => i.status !== 'Çözüldü').length;

  // Handle Quick Log
  const handleQuickLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId) return;
    
    onAddLog(selectedStudentId, logType, logNotes);
    setLogSuccess(true);
    setLogNotes('');
    
    setTimeout(() => {
      setLogSuccess(false);
    }, 3000);
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Upper header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
        <div>
          {isEditingName ? (
            <div className="flex items-center space-x-2">
              <input
                type="text"
                value={localDormitoryName}
                onChange={(e) => setLocalDormitoryName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    if (localDormitoryName.trim()) {
                      setDormitoryName(localDormitoryName.trim());
                      setIsEditingName(false);
                    }
                  } else if (e.key === 'Escape') {
                    setLocalDormitoryName(dormitoryName);
                    setIsEditingName(false);
                  }
                }}
                className="border border-slate-300 rounded px-2.5 py-1 text-xl font-sans font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                autoFocus
              />
              <button
                onClick={() => {
                  if (localDormitoryName.trim()) {
                    setDormitoryName(localDormitoryName.trim());
                    setIsEditingName(false);
                  }
                }}
                className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                title="Kaydet"
              >
                <Check className="h-4.5 w-4.5" />
              </button>
              <button
                onClick={() => {
                  setLocalDormitoryName(dormitoryName);
                  setIsEditingName(false);
                }}
                className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                title="İptal"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center space-x-2">
              <h2 className="text-2xl font-sans font-bold text-slate-900 tracking-tight">{dormitoryName}</h2>
              <button 
                onClick={() => {
                  setLocalDormitoryName(dormitoryName);
                  setIsEditingName(true);
                }}
                className="p-1 text-slate-400 hover:text-indigo-600 rounded hover:bg-slate-100 transition-colors cursor-pointer"
                title="Apart Adını Değiştir"
              >
                <Pencil className="h-4 w-4" />
              </button>
            </div>
          )}
          <p className="text-sm text-slate-500">Apartın anlık doluluk, ödeme, yemekhane ve arıza durum raporu.</p>
        </div>
        <div className="flex items-center space-x-2 text-xs font-mono text-slate-500 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
          <span>Son Güncelleme: 14.07.2026 08:13</span>
        </div>
      </div>

      {/* Grid Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Stat 1: Students */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Kayıtlı Üye</span>
            <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-3xl font-bold text-slate-900">{totalStudents}</h3>
            <p className="text-xs text-slate-400 mt-1">Aktif konaklayan üye sayısı</p>
          </div>
        </div>

        {/* Stat 2: Rooms */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Oda Doluluğu</span>
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
              <BedDouble className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-3xl font-bold text-slate-900">
              {totalFilled} / {totalCapacity}
            </h3>
            <div className="w-full bg-slate-100 h-2 rounded-full mt-2 overflow-hidden">
              <div 
                className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${(totalFilled / totalCapacity) * 100}%` }}
              ></div>
            </div>
            <p className="text-xs text-slate-400 mt-2">
              {occupiedRoomsCount} aktif oda kullanılıyor ({totalRoomsCount} oda içinden)
            </p>
          </div>
        </div>

        {/* Stat 3: Payments */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Tahsil Edilen (Aylık)</span>
            <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
              <CreditCard className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-3xl font-bold text-slate-900">{totalCollected.toLocaleString('tr-TR')} ₺</h3>
            <p className="text-xs text-amber-600 font-medium mt-1">
              Bekleyen: {totalPending.toLocaleString('tr-TR')} ₺
            </p>
          </div>
        </div>

        {/* Stat 4: Active Issues */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500 font-sans">Aktif Arızalar</span>
            <div className={`p-3 rounded-xl ${activeIssuesCount > 0 ? 'bg-rose-50 text-rose-600' : 'bg-slate-50 text-slate-600'}`}>
              <Wrench className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-3xl font-bold text-slate-900">{activeIssuesCount}</h3>
            <p className="text-xs text-slate-400 mt-1">
              {activeIssuesCount > 0 ? 'Müdahale bekleyen teknik arıza var' : 'Tüm sistemler sorunsuz çalışıyor'}
            </p>
          </div>
        </div>
      </div>

      {/* Announcements board */}
      <div className="rounded-2xl border border-navy-900/10 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-navy-950"><Megaphone className="h-4.5 w-4.5" /></span>
            <div>
              <h3 className="font-display font-bold text-slate-900">Duyurular</h3>
              <p className="text-xs text-slate-500">Tesis sakinlerine yayınlanan güncel duyurular</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {propertyCode && (
              <button
                onClick={() => window.open(`/pano/${propertyCode}`, '_blank')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-navy-900/15 px-3 py-1.5 text-xs font-semibold text-navy-700 hover:bg-navy-900/5"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Tesis panosunu aç
              </button>
            )}
            <button
              onClick={() => setActiveTab('announcements')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-navy-800"
            >
              Yönet
            </button>
          </div>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {announcements
            .filter((a) => a.active !== false)
            .slice(0, 4)
            .map((a) => (
              <div key={a.id} className="rounded-xl border border-slate-100 bg-slate-50/60 p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold text-slate-900">{a.title}</p>
                  <span className="shrink-0 text-[11px] text-slate-400">{a.date}</span>
                </div>
                <p className="mt-1 line-clamp-3 whitespace-pre-line text-sm text-slate-600">{a.content}</p>
                <button
                  onClick={() => { navigator.clipboard?.writeText(`${a.title}\n\n${a.content}`); }}
                  className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-brand-700 hover:text-brand-600"
                >
                  <Copy className="h-3 w-3" /> Metni kopyala
                </button>
              </div>
            ))}
          {!announcements.filter((a) => a.active !== false).length && (
            <div className="md:col-span-2 rounded-xl border border-dashed border-slate-200 bg-slate-50/40 p-8 text-center text-sm text-slate-400">
              Henüz yayınlanmış duyuru yok. “Yönet” ile ilk duyurunuzu ekleyin.
            </div>
          )}
        </div>
      </div>

      {/* Main Grid Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Quick Actions & Entry/Exit Panel */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-6">
          <div className="flex items-center space-x-2 border-b border-slate-100 pb-4">
            <ArrowRightLeft className="h-5 w-5 text-indigo-500" />
            <h3 className="font-sans font-bold text-slate-900">Üye Giriş / Çıkış Geçiş Paneli</h3>
          </div>

          <form onSubmit={handleQuickLog} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 uppercase mb-1">Üye Seçin</label>
              <select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 text-slate-700 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                required
              >
                <option value="">-- Üye Seçiniz --</option>
                {students.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.name} {student.surname} ({student.roomNumber}. Oda)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 uppercase mb-1">İşlem Tipi</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setLogType('giriş')}
                  className={`flex items-center justify-center space-x-2 py-2 px-3 rounded-xl border text-sm font-medium transition-colors ${
                    logType === 'giriş'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  <LogIn className="h-4 w-4" />
                  <span>Aparta Giriş</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLogType('çıkış')}
                  className={`flex items-center justify-center space-x-2 py-2 px-3 rounded-xl border text-sm font-medium transition-colors ${
                    logType === 'çıkış'
                      ? 'bg-amber-50 border-amber-200 text-amber-700'
                      : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  <LogOut className="h-4 w-4" />
                  <span>Aparttan Çıkış</span>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 uppercase mb-1">Not / Açıklama (İsteğe Bağlı)</label>
              <input
                type="text"
                value={logNotes}
                onChange={(e) => setLogNotes(e.target.value)}
                placeholder="Örn: Hafta sonu izni, Geç saat giriş"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-slate-900 text-white rounded-xl py-2.5 font-medium text-sm hover:bg-slate-800 transition-colors shadow-sm"
            >
              İşlemi Kaydet
            </button>

            {logSuccess && (
              <div className="flex items-center space-x-2 text-emerald-600 bg-emerald-50 border border-emerald-100 p-3 rounded-xl text-xs">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Giriş/Çıkış kaydı veritabanına başarıyla eklendi!</span>
              </div>
            )}
          </form>

          <div className="border-t border-slate-100 pt-4 space-y-3">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Hızlı İşlemler</h4>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-2">
              <button onClick={() => setActiveTab('students')} className="text-left px-3 py-2 bg-slate-50 hover:bg-indigo-50/50 rounded-xl transition-colors border border-slate-100 group">
                <span className="text-xs font-semibold text-slate-700 block group-hover:text-indigo-600">Öğrenci Kaydı</span>
                <span className="text-[10px] text-slate-400">Yeni öğrenci</span>
              </button>
              <button onClick={() => setActiveTab('payments')} className="text-left px-3 py-2 bg-slate-50 hover:bg-emerald-50/50 rounded-xl transition-colors border border-slate-100 group">
                <span className="text-xs font-semibold text-slate-700 block group-hover:text-emerald-600">Ödeme Tahsilatı</span>
                <span className="text-[10px] text-slate-400">Yeni ödeme al</span>
              </button>
              <button onClick={() => setActiveTab('rooms')} className="text-left px-3 py-2 bg-slate-50 hover:bg-amber-50/50 rounded-xl transition-colors border border-slate-100 group">
                <span className="text-xs font-semibold text-slate-700 block group-hover:text-amber-600">Oda İşlemleri</span>
                <span className="text-[10px] text-slate-400">Oda durumu</span>
              </button>
              <button onClick={() => setActiveTab('cafeteria')} className="text-left px-3 py-2 bg-slate-50 hover:bg-rose-50/50 rounded-xl transition-colors border border-slate-100 group">
                <span className="text-xs font-semibold text-slate-700 block group-hover:text-rose-600">Yemek İşlemleri</span>
                <span className="text-[10px] text-slate-400">Menü ve Yoklama</span>
              </button>
              <button onClick={() => setActiveTab('payments')} className="text-left px-3 py-2 bg-slate-50 hover:bg-red-50/50 rounded-xl transition-colors border border-slate-100 group">
                <span className="text-xs font-semibold text-slate-700 block group-hover:text-red-600">Gider Kaydı</span>
                <span className="text-[10px] text-slate-400">Yeni gider ekle</span>
              </button>
              <button onClick={() => setActiveTab('issues')} className="text-left px-3 py-2 bg-slate-50 hover:bg-blue-50/50 rounded-xl transition-colors border border-slate-100 group">
                <span className="text-xs font-semibold text-slate-700 block group-hover:text-blue-600">Arıza Bildir</span>
                <span className="text-[10px] text-slate-400">Yeni arıza aç</span>
              </button>
            </div>
          </div>
        </div>

        {/* Middle and Right: Active logs / Recent Activity (2 columns wide) */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm lg:col-span-2 flex flex-col space-y-4">
          
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-4 gap-4">
            <div className="flex items-center space-x-2">
              <ArrowRightLeft className="h-5 w-5 text-indigo-500" />
              <div>
                <h3 className="font-sans font-bold text-slate-900 text-base">Üye Giriş / Çıkış Takip Sistemi</h3>
                <p className="text-xs text-slate-500">Günlük ve aylık geçiş takibi, takvim ve veri temizliği</p>
              </div>
            </div>
            
            {/* View Mode Toggle & Clear All */}
            <div className="flex items-center space-x-2 shrink-0">
              <div className="bg-slate-100 p-0.5 rounded-xl border border-slate-200/60 flex">
                <button
                  type="button"
                  onClick={() => setViewMode('calendar')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    viewMode === 'calendar' 
                      ? 'bg-white text-slate-800 shadow-sm' 
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Takvim Görünümü
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    viewMode === 'list' 
                      ? 'bg-white text-slate-800 shadow-sm' 
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Kayıt Listesi
                </button>
              </div>

              {logs.length > 0 && (
                <div className="relative shrink-0">
                  {showClearAllConfirm ? (
                    <div className="flex items-center space-x-1.5 bg-rose-50 border border-rose-200 p-1 rounded-xl animate-fade-in absolute right-0 top-0 -translate-y-1 z-10 shadow-lg shrink-0 whitespace-nowrap">
                      <span className="text-[10px] font-bold text-rose-700 px-1">Tümünü sil?</span>
                      <button
                        type="button"
                        onClick={() => {
                          if (onClearAllLogs) onClearAllLogs();
                          setShowClearAllConfirm(false);
                        }}
                        className="p-1 bg-rose-600 text-white rounded-lg hover:bg-rose-700 transition-colors cursor-pointer"
                        title="Evet, hepsini sil"
                      >
                        <Check className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowClearAllConfirm(false)}
                        className="p-1 bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300 transition-colors cursor-pointer"
                        title="İptal"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowClearAllConfirm(true)}
                      className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors border border-slate-150 cursor-pointer"
                      title="Tüm Kayıtları Temizle"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Search and Quick Filters Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-100">
            {/* Search Input */}
            <div className="relative col-span-1 sm:col-span-2">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                <Search className="h-4 w-4" />
              </span>
              <input
                type="text"
                placeholder="Üye adı veya notlarda ara..."
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                className="w-full bg-white border border-slate-250 pl-9 pr-8 py-1.5 rounded-xl text-xs font-semibold text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
              />
              {logSearch && (
                <button
                  type="button"
                  onClick={() => setLogSearch('')}
                  className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Log Type Dropdown */}
            <div>
              <select
                value={logFilterType}
                onChange={(e) => setLogFilterType(e.target.value as 'all' | 'giriş' | 'çıkış')}
                className="w-full bg-white border border-slate-250 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer"
              >
                <option value="all">Tüm Geçişler</option>
                <option value="giriş">Sadece Girişler</option>
                <option value="çıkış">Sadece Çıkışlar</option>
              </select>
            </div>
          </div>

          {/* CALENDAR SECTION (if viewMode === 'calendar') */}
          {viewMode === 'calendar' && (() => {
            const MONTH_NAMES = [
              'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
              'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'
            ];
            const WEEK_DAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

            const getDaysInMonth = (year: number, month: number) => {
              return new Date(year, month + 1, 0).getDate();
            };

            const getStartDayOfWeek = (year: number, month: number) => {
              const day = new Date(year, month, 1).getDay();
              return day === 0 ? 6 : day - 1;
            };

            const handlePrevMonth = () => {
              if (calendarMonth === 0) {
                setCalendarMonth(11);
                setCalendarYear(prev => prev - 1);
              } else {
                setCalendarMonth(prev => prev - 1);
              }
              setSelectedDateStr(null);
            };

            const handleNextMonth = () => {
              if (calendarMonth === 11) {
                setCalendarMonth(0);
                setCalendarYear(prev => prev + 1);
              } else {
                setCalendarMonth(prev => prev + 1);
              }
              setSelectedDateStr(null);
            };

            return (
              <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-100 space-y-3 animate-fade-in">
                {/* Calendar Month Selector */}
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={handlePrevMonth}
                    className="p-1 hover:bg-white rounded-lg border border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-800 transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <div className="flex items-center space-x-2">
                    <Calendar className="h-4 w-4 text-indigo-500" />
                    <span className="font-sans font-bold text-slate-800 text-xs tracking-tight">
                      {MONTH_NAMES[calendarMonth]} {calendarYear}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleNextMonth}
                    className="p-1 hover:bg-white rounded-lg border border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-800 transition-colors cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                {/* Weekdays Row */}
                <div className="grid grid-cols-7 gap-1 text-center">
                  {WEEK_DAYS.map((day, idx) => (
                    <span key={idx} className="text-[10px] font-bold text-slate-400 uppercase tracking-wider py-1">
                      {day}
                    </span>
                  ))}
                </div>

                {/* Days Grid */}
                <div className="grid grid-cols-7 gap-1">
                  {/* Empty padding boxes for previous month's days offset */}
                  {Array.from({ length: getStartDayOfWeek(calendarYear, calendarMonth) }).map((_, idx) => (
                    <div key={`empty-${idx}`} className="h-10 bg-transparent rounded-lg"></div>
                  ))}

                  {/* Days list */}
                  {Array.from({ length: getDaysInMonth(calendarYear, calendarMonth) }).map((_, idx) => {
                    const dayNum = idx + 1;
                    const dateStr = `${calendarYear}-${String(calendarMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
                    
                    // Count logs for this day
                    const dayLogs = logs.filter(log => log.timestamp.split(' ')[0] === dateStr);
                    const entryCount = dayLogs.filter(log => log.type === 'giriş').length;
                    const exitCount = dayLogs.filter(log => log.type === 'çıkış').length;
                    
                    const isSelected = selectedDateStr === dateStr;
                    const isToday = today.getFullYear() === calendarYear && 
                                    today.getMonth() === calendarMonth && 
                                    today.getDate() === dayNum;

                    return (
                      <button
                        key={`day-${dayNum}`}
                        type="button"
                        onClick={() => {
                          setSelectedDateStr(isSelected ? null : dateStr);
                        }}
                        className={`h-10 rounded-lg flex flex-col items-center justify-between p-1 transition-all text-[11px] font-bold cursor-pointer relative ${
                          isSelected 
                            ? 'bg-indigo-600 text-white shadow-sm' 
                            : isToday
                              ? 'bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100/70'
                              : dayLogs.length > 0
                                ? 'bg-white border border-slate-200 text-slate-800 hover:bg-slate-100/80 hover:border-slate-300'
                                : 'bg-white text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                        }`}
                      >
                        <span>{dayNum}</span>
                        
                        {/* Dots/Counts container */}
                        <div className="flex items-center space-x-1 mt-0.5">
                          {entryCount > 0 && (
                            <span className={`w-1 h-1 rounded-full ${isSelected ? 'bg-white' : 'bg-emerald-500'}`} title={`${entryCount} Giriş`} />
                          )}
                          {exitCount > 0 && (
                            <span className={`w-1 h-1 rounded-full ${isSelected ? 'bg-white' : 'bg-amber-500'}`} title={`${exitCount} Çıkış`} />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Selected filter active status banner */}
                <div className="flex items-center justify-between bg-white px-3 py-2 rounded-xl border border-slate-100 text-[11px]">
                  <div className="flex items-center space-x-2 text-slate-600">
                    <Info className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                    <span className="truncate">
                      {selectedDateStr ? (
                        <>
                          Filtre: <strong>{selectedDateStr.split('-')[2]} {MONTH_NAMES[parseInt(selectedDateStr.split('-')[1]) - 1]} {selectedDateStr.split('-')[0]}</strong> günü geçişleri
                        </>
                      ) : (
                        <>
                          Filtre: <strong>{MONTH_NAMES[calendarMonth]} {calendarYear}</strong> ayı genel raporu
                        </>
                      )}
                    </span>
                  </div>
                  {selectedDateStr && (
                    <button
                      type="button"
                      onClick={() => setSelectedDateStr(null)}
                      className="text-indigo-600 hover:text-indigo-800 font-bold hover:underline cursor-pointer shrink-0 ml-2"
                    >
                      Tüm Ayı Göster
                    </button>
                  )}
                </div>
              </div>
            );
          })()}

          {/* LOGS SCROLLABLE LIST */}
          <div className="flex-1 overflow-y-auto max-h-[340px] space-y-2 pr-1 min-h-[180px]">
            {(() => {
              const filteredLogs = logs.filter(log => {
                const [logDate] = log.timestamp.split(' ');
                
                const matchesSearch = logSearch.trim() === '' || 
                  log.studentName.toLowerCase().includes(logSearch.toLowerCase()) ||
                  (log.notes && log.notes.toLowerCase().includes(logSearch.toLowerCase()));
                  
                const matchesType = logFilterType === 'all' || log.type === logFilterType;
                
                if (selectedDateStr) {
                  return logDate === selectedDateStr && matchesSearch && matchesType;
                }
                
                if (viewMode === 'calendar') {
                  const [y, m] = logDate.split('-');
                  const matchesMonth = parseInt(y) === calendarYear && (parseInt(m) - 1) === calendarMonth;
                  return matchesMonth && matchesSearch && matchesType;
                }
                
                return matchesSearch && matchesType;
              });

              if (filteredLogs.length === 0) {
                return (
                  <div className="text-center py-12 text-slate-400 text-xs flex flex-col items-center justify-center space-y-2">
                    <Calendar className="h-8 w-8 text-slate-300 animate-pulse" />
                    <span>
                      {selectedDateStr 
                        ? "Seçilen güne ait geçiş kaydı bulunamadı."
                        : "Belirtilen kriterlerde veya bu ayda geçiş kaydı bulunamadı."}
                    </span>
                    {(logSearch || logFilterType !== 'all') && (
                      <button
                        type="button"
                        onClick={() => { setLogSearch(''); setLogFilterType('all'); }}
                        className="text-xs text-indigo-600 font-semibold hover:underline mt-1 cursor-pointer"
                      >
                        Filtreleri Temizle
                      </button>
                    )}
                  </div>
                );
              }

              return filteredLogs.slice().reverse().map((log) => {
                const isConfirming = confirmDeleteId === log.id;

                return (
                  <div 
                    key={log.id} 
                    className="flex items-center justify-between p-2.5 bg-slate-50 hover:bg-slate-100/70 rounded-xl border border-slate-100/80 transition-colors group"
                  >
                    <div className="flex items-center space-x-2.5 min-w-0">
                      <div className={`p-1.5 rounded-full shrink-0 ${
                        log.type === 'giriş' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                      }`}>
                        {log.type === 'giriş' ? <LogIn className="h-3.5 w-3.5" /> : <LogOut className="h-3.5 w-3.5" />}
                      </div>
                      <div className="min-w-0">
                        <span className="text-xs font-semibold text-slate-900 block truncate">{log.studentName}</span>
                        <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
                          <span className={`text-[8px] font-bold uppercase tracking-wider px-1 py-0.2 rounded shrink-0 ${
                            log.type === 'giriş' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                          }`}>
                            {log.type === 'giriş' ? 'Giriş' : 'Çıkış'}
                          </span>
                          {log.notes && (
                            <span className="text-[11px] text-slate-500 truncate max-w-[120px] sm:max-w-[200px]" title={log.notes}>
                              • {log.notes}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 shrink-0 pl-1">
                      <span className="text-[10px] font-mono text-slate-400" title={log.timestamp}>
                        {log.timestamp.includes(' ') ? log.timestamp.split(' ')[1] : log.timestamp}
                      </span>
                      
                      {/* Interactive Delete with Inline Confirmation */}
                      <div className="relative flex items-center">
                        {isConfirming ? (
                          <div className="flex items-center space-x-1 bg-white border border-rose-200 p-0.5 rounded-lg shadow-sm animate-fade-in shrink-0 z-10">
                            <button
                              type="button"
                              onClick={() => {
                                if (onDeleteLog) onDeleteLog(log.id);
                                setConfirmDeleteId(null);
                              }}
                              className="p-0.5 bg-rose-600 text-white rounded hover:bg-rose-700 transition-colors cursor-pointer"
                              title="Silmeyi Onayla"
                            >
                              <Check className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="p-0.5 bg-slate-200 text-slate-700 rounded hover:bg-slate-300 transition-colors cursor-pointer"
                              title="Vazgeç"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(log.id)}
                            className="p-1 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100 cursor-pointer"
                            title="Kalıcı Olarak Sil"
                          >
                            <Trash className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              });
            })()}
          </div>
        </div>
      </div>

      {/* Critical Status Alerts */}
      {issues.filter(i => i.status === 'Yeni').length > 0 && (
        <div className="bg-rose-50 border border-rose-100 rounded-2xl p-5 flex items-start space-x-4">
          <div className="p-2.5 bg-rose-500 text-white rounded-xl">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h4 className="font-sans font-bold text-rose-900">Müdahale Bekleyen Acil Arızalar</h4>
            <p className="text-sm text-rose-700 mt-1">
              Dormitory bakım listesinde onaylanmamış ve işlem yapılmamış yeni arızalar bulunuyor. Arıza Bildirimleri sekmesinden teknik personele iş ataması yapabilirsiniz.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
