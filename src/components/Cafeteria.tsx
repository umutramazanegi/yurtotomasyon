import React, { useState } from 'react';
import { 
  Utensils, 
  Calendar, 
  Clock, 
  Plus, 
  UserCheck, 
  FileText, 
  X, 
  CheckCircle2, 
  Edit 
} from 'lucide-react';
import { MealMenu, MealLog, Student } from '../types';

interface CafeteriaProps {
  menu: MealMenu[];
  logs: MealLog[];
  students: Student[];
  onAddMealLog: (studentId: string, mealType: 'Sabah' | 'Öğle' | 'Akşam') => void;
  onUpdateMenu: (updatedMenu: MealMenu) => void;
}

export default function Cafeteria({ 
  menu, 
  logs, 
  students, 
  onAddMealLog, 
  onUpdateMenu 
}: CafeteriaProps) {
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [mealType, setMealType] = useState<'Sabah' | 'Öğle' | 'Akşam'>('Öğle');
  const [logSuccess, setLogSuccess] = useState(false);
  const [editingMenuItem, setEditingMenuItem] = useState<MealMenu | null>(null);

  // Edit Menu Form States
  const [soup, setSoup] = useState('');
  const [mainCourse, setMainCourse] = useState('');
  const [sideDish, setSideDish] = useState('');
  const [dessertOrFruit, setDessertOrFruit] = useState('');

  const [menuUpdateSuccess, setMenuUpdateSuccess] = useState(false);

  // Handle logging meal consumption
  const handleLogMealSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId) return;

    onAddMealLog(selectedStudentId, mealType);
    setLogSuccess(true);
    setSelectedStudentId('');

    setTimeout(() => {
      setLogSuccess(false);
    }, 3000);
  };

  // Open Edit Modal for a day
  const handleOpenEdit = (item: MealMenu) => {
    setEditingMenuItem(item);
    setSoup(item.soup);
    setMainCourse(item.mainCourse);
    setSideDish(item.sideDish);
    setDessertOrFruit(item.dessertOrFruit);
  };

  // Handle updating meal menu
  const handleUpdateMenuSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMenuItem) return;

    onUpdateMenu({
      ...editingMenuItem,
      soup,
      mainCourse,
      sideDish,
      dessertOrFruit
    });

    setEditingMenuItem(null);
    setMenuUpdateSuccess(true);
    setTimeout(() => {
      setMenuUpdateSuccess(false);
    }, 4000);
  };

  // Stats (real local date)
  const now = new Date();
  const todayDateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const todayLogs = logs.filter(log => (log.timestamp || '').startsWith(todayDateStr));
  const morningCount = todayLogs.filter(l => l.mealType === 'Sabah').length;
  const afternoonCount = todayLogs.filter(l => l.mealType === 'Öğle').length;
  const eveningCount = todayLogs.filter(l => l.mealType === 'Akşam').length;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
        <div>
          <h2 className="text-2xl font-sans font-bold text-slate-900 tracking-tight">Yemekhane Takibi</h2>
          <p className="text-sm text-slate-500">Haftalık yemek menüsü yönetimi, günlük yemek dağıtımı ve üye porsiyon takipleri.</p>
        </div>
      </div>

      {/* Grid: Stats and quick logging */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Quick Meal Logging */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-5">
          <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
            <UserCheck className="h-5 w-5 text-indigo-500" />
            <h3 className="font-sans font-bold text-slate-900">Yemek Dağıtım Kaydı</h3>
          </div>

          <form onSubmit={handleLogMealSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Üye</label>
              <select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                required
                className="w-full bg-slate-50 border border-slate-200 text-slate-700 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Öğün Seçimi</label>
              <div className="grid grid-cols-3 gap-2">
                {(['Sabah', 'Öğle', 'Akşam'] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setMealType(type)}
                    className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-colors ${
                      mealType === type
                        ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                        : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-slate-900 text-white rounded-xl py-2.5 font-semibold text-sm hover:bg-slate-800 transition-colors shadow-sm cursor-pointer"
            >
              Yemek Geçişi Ver
            </button>

            {logSuccess && (
              <div className="flex items-center space-x-2 text-emerald-600 bg-emerald-50 border border-emerald-100 p-3 rounded-xl text-xs">
                <CheckCircle2 className="h-4.5 w-4.5 shrink-0" />
                <span>Yemek porsiyonu başarıyla kaydedildi!</span>
              </div>
            )}
          </form>

          {/* Today's Distribution Stats */}
          <div className="border-t border-slate-100 pt-4 space-y-3">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Bugünkü Yemek Dağılımı</h4>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-2 bg-indigo-50/50 rounded-xl border border-indigo-100/50">
                <span className="text-slate-500 block text-[10px]">Sabah</span>
                <strong className="text-indigo-700 text-base">{morningCount}</strong>
              </div>
              <div className="p-2 bg-emerald-50/50 rounded-xl border border-emerald-100/50">
                <span className="text-slate-500 block text-[10px]">Öğle</span>
                <strong className="text-emerald-700 text-base">{afternoonCount}</strong>
              </div>
              <div className="p-2 bg-amber-50/50 rounded-xl border border-amber-100/50">
                <span className="text-slate-500 block text-[10px]">Akşam</span>
                <strong className="text-amber-700 text-base">{eveningCount}</strong>
              </div>
            </div>
          </div>
        </div>

        {/* Meal Logs Table (2 columns) */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm lg:col-span-2 flex flex-col h-[380px] overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3.5 mb-4">
            <div className="flex items-center space-x-2">
              <Clock className="h-5 w-5 text-indigo-500" />
              <h3 className="font-sans font-bold text-slate-900">Anlık Yemek Geçiş Kayıtları</h3>
            </div>
            <span className="text-[11px] font-mono text-slate-400">Yemekhane Barkod/Geçiş Logu</span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 pr-2">
            {logs.length === 0 ? (
              <div className="text-center py-12 text-slate-400">Henüz yemek geçiş kaydı yok.</div>
            ) : (
              logs.slice().reverse().map((log) => (
                <div key={log.id} className="flex items-center justify-between p-3 bg-slate-50 hover:bg-slate-100/50 rounded-xl border border-slate-100 transition-colors">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                      <Utensils className="h-4 w-4" />
                    </div>
                    <div>
                      <span className="text-sm font-semibold text-slate-900">{log.studentName}</span>
                      <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800 uppercase tracking-wide">
                        {log.mealType} Öğünü
                      </span>
                    </div>
                  </div>
                  <span className="text-xs font-mono text-slate-400">{log.timestamp}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Weekly Menu Section (Bento Grid) */}
      <div className="space-y-4">
        {menuUpdateSuccess && (
          <div className="flex items-center space-x-2 text-emerald-700 bg-emerald-50 border border-emerald-200 p-4 rounded-2xl text-xs font-semibold shadow-sm animate-fade-in">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <span>Haftalık yemek menüsü başarıyla güncellendi.</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-2">
            <Calendar className="h-5 w-5 text-indigo-500" />
            <h3 className="font-sans font-bold text-slate-900">Haftalık Yemek Listesi</h3>
          </div>
          <p className="text-xs text-slate-400">Her günün yanındaki <strong>Düzenle</strong> ile çorbayı, ana yemeği ve tatlıyı değiştirin. Değişiklik anında kaydedilir ve tesis panosuna yansır.</p>
        </div>

        {menu.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 p-8 text-center text-sm text-slate-500">
            Bu işletme için henüz yemek listesi oluşmadı. Sayfayı yenileyin; sistem otomatik olarak 7 günlük başlangıç menüsünü oluşturur.
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-4">
          {menu.map((day) => (
            <div key={day.id} className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-3">
                  <span className="font-bold text-sm text-slate-950">{day.dayName}</span>
                  <button 
                    onClick={() => handleOpenEdit(day)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-600 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 transition-colors cursor-pointer"
                    title="Yemek menüsünü düzenle"
                  >
                    <Edit className="h-3 w-3" /> Düzenle
                  </button>
                </div>

                <div className="space-y-3.5">
                  <div className="space-y-0.5">
                    <span className="text-[9px] font-bold text-indigo-500 uppercase tracking-wider block">Çorba</span>
                    <p className="text-xs font-medium text-slate-700">{day.soup}</p>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[9px] font-bold text-indigo-500 uppercase tracking-wider block">Ana Yemek</span>
                    <p className="text-xs font-medium text-slate-700">{day.mainCourse}</p>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[9px] font-bold text-indigo-500 uppercase tracking-wider block">Yan Yemek</span>
                    <p className="text-xs font-medium text-slate-700">{day.sideDish}</p>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[9px] font-bold text-indigo-500 uppercase tracking-wider block">Tatlı / Meyve</span>
                    <p className="text-xs font-medium text-slate-700">{day.dessertOrFruit}</p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Edit Menu Modal */}
      {editingMenuItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-xl max-w-md w-full overflow-hidden flex flex-col">
            {/* Header */}
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Utensils className="h-5 w-5 text-indigo-600" />
                <h3 className="font-sans font-bold text-slate-900">{editingMenuItem.dayName} Menüsü Düzenle</h3>
              </div>
              <button
                onClick={() => setEditingMenuItem(null)}
                className="p-1 hover:bg-slate-200 text-slate-400 hover:text-slate-600 rounded-full transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleUpdateMenuSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Çorba</label>
                <input
                  type="text"
                  required
                  value={soup}
                  onChange={(e) => setSoup(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Ana Yemek</label>
                <input
                  type="text"
                  required
                  value={mainCourse}
                  onChange={(e) => setMainCourse(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Yan Yemek</label>
                <input
                  type="text"
                  required
                  value={sideDish}
                  onChange={(e) => setSideDish(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Tatlı / Meyve</label>
                <input
                  type="text"
                  required
                  value={dessertOrFruit}
                  onChange={(e) => setDessertOrFruit(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingMenuItem(null)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 font-medium text-sm transition-all cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium text-sm transition-all shadow-sm cursor-pointer"
                >
                  Değişiklikleri Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
