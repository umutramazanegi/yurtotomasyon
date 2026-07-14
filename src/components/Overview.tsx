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
  X
} from 'lucide-react';
import { Student, Room, StudentLog, Payment, Issue } from '../types';

interface OverviewProps {
  students: Student[];
  rooms: Room[];
  payments: Payment[];
  issues: Issue[];
  logs: StudentLog[];
  onAddLog: (studentId: string, type: 'giriş' | 'çıkış', notes?: string) => void;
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
  onAddLog,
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

  useEffect(() => {
    setLocalDormitoryName(dormitoryName);
  }, [dormitoryName]);

  // Dynamic calculations
  const totalStudents = students.filter(s => s.status === 'Aktif').length;
  const occupiedRoomsCount = rooms.filter(r => r.currentCount > 0).length;
  const totalRoomsCount = rooms.length;
  
  // Total rooms capacity vs current filled capacity
  const totalCapacity = rooms.reduce((acc, curr) => acc + curr.capacity, 0);
  const totalFilled = rooms.reduce((acc, curr) => acc + curr.currentCount, 0);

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
                title="Yurt Adını Değiştir"
              >
                <Pencil className="h-4 w-4" />
              </button>
            </div>
          )}
          <p className="text-sm text-slate-500">Yurdun anlık doluluk, ödeme, yemekhane ve arıza durum raporu.</p>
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
            <span className="text-sm font-medium text-slate-500">Kayıtlı Öğrenci</span>
            <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-3xl font-bold text-slate-900">{totalStudents}</h3>
            <p className="text-xs text-slate-400 mt-1">Aktif konaklayan öğrenci sayısı</p>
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

      {/* Main Grid Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Quick Actions & Entry/Exit Panel */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-6">
          <div className="flex items-center space-x-2 border-b border-slate-100 pb-4">
            <ArrowRightLeft className="h-5 w-5 text-indigo-500" />
            <h3 className="font-sans font-bold text-slate-900">Öğrenci Giriş / Çıkış Geçiş Paneli</h3>
          </div>

          <form onSubmit={handleQuickLog} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 uppercase mb-1">Öğrenci Seçin</label>
              <select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 text-slate-700 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                required
              >
                <option value="">-- Öğrenci Seçiniz --</option>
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
                  <span>Yurda Giriş</span>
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
                  <span>Yurttan Çıkış</span>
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
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Hızlı Erişim Menüsü</h4>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => setActiveTab('students')} className="text-left px-3 py-2 bg-slate-50 hover:bg-indigo-50/50 rounded-xl transition-colors border border-slate-100 group">
                <span className="text-xs font-semibold text-slate-700 block group-hover:text-indigo-600">Öğrenci Kaydı</span>
                <span className="text-[10px] text-slate-400">Yeni öğrenci ekle</span>
              </button>
              <button onClick={() => setActiveTab('issues')} className="text-left px-3 py-2 bg-slate-50 hover:bg-indigo-50/50 rounded-xl transition-colors border border-slate-100 group">
                <span className="text-xs font-semibold text-slate-700 block group-hover:text-indigo-600">Arıza Bildir</span>
                <span className="text-[10px] text-slate-400">Yeni arıza kaydı aç</span>
              </button>
            </div>
          </div>
        </div>

        {/* Middle and Right: Active logs / Recent Activity (2 columns wide) */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm lg:col-span-2 flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
            <div className="flex items-center space-x-2">
              <ArrowRightLeft className="h-5 w-5 text-indigo-500" />
              <h3 className="font-sans font-bold text-slate-900">Anlık Öğrenci Giriş / Çıkış Takip Sistemi</h3>
            </div>
            <span className="text-[11px] font-mono text-slate-400">Tüm Kayıtlar (LocalDB)</span>
          </div>

          <div className="flex-1 overflow-y-auto max-h-[380px] space-y-3 pr-2">
            {logs.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-sm">Henüz giriş/çıkış kaydı girilmemiş.</div>
            ) : (
              logs.slice().reverse().map((log) => (
                <div key={log.id} className="flex items-center justify-between p-3.5 bg-slate-50 hover:bg-slate-100/60 rounded-xl border border-slate-100/80 transition-colors">
                  <div className="flex items-center space-x-3">
                    <div className={`p-2 rounded-full ${
                      log.type === 'giriş' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                    }`}>
                      {log.type === 'giriş' ? <LogIn className="h-4 w-4" /> : <LogOut className="h-4 w-4" />}
                    </div>
                    <div>
                      <span className="text-sm font-semibold text-slate-900">{log.studentName}</span>
                      <div className="flex items-center space-x-2 mt-0.5">
                        <span className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md ${
                          log.type === 'giriş' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                        }`}>
                          Yurda {log.type} yaptı
                        </span>
                        {log.notes && (
                          <span className="text-xs text-slate-500 truncate max-w-[150px]">
                            • {log.notes}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-mono text-slate-400 shrink-0">{log.timestamp}</span>
                </div>
              ))
            )}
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
