import React, { useState } from 'react';
import { 
  CreditCard, 
  TrendingUp, 
  AlertCircle, 
  Plus, 
  Search, 
  CheckCircle, 
  X, 
  Filter, 
  DollarSign,
  Layers,
  Trash2,
  Calendar
} from 'lucide-react';
import { Payment, Student } from '../types';

interface PaymentsProps {
  payments: Payment[];
  students: Student[];
  onAddPayment: (payment: Omit<Payment, 'id' | 'date'>) => void;
  onAddMultiplePayments?: (payments: Omit<Payment, 'id' | 'date'>[]) => void;
  onUpdatePaymentStatus?: (id: string, status: 'Ödendi' | 'Bekliyor' | 'Gecikti') => void;
  onDeletePayment?: (id: string) => void;
}

export default function Payments({ 
  payments, 
  students, 
  onAddPayment, 
  onAddMultiplePayments,
  onUpdatePaymentStatus,
  onDeletePayment
}: PaymentsProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Tümü' | 'Ödendi' | 'Bekliyor' | 'Gecikti'>('Tümü');
  const [showAddPaymentModal, setShowAddPaymentModal] = useState(false);
  const [showInstallmentModal, setShowInstallmentModal] = useState(false);
  const [paymentToDeleteId, setPaymentToDeleteId] = useState<string | null>(null);

  // Form states (Single payment)
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [amount, setAmount] = useState('');
  const [month, setMonth] = useState('Temmuz 2026');
  const [status, setStatus] = useState<'Ödendi' | 'Bekliyor' | 'Gecikti'>('Ödendi');

  // Form states (Installment / Taksitlendirme)
  const [selectedInstStudentId, setSelectedInstStudentId] = useState('');
  const [instTotalAmount, setInstTotalAmount] = useState('');
  const [instCount, setInstCount] = useState(5);
  const [instStartMonth, setInstStartMonth] = useState('Eylül 2026');
  const [instStatus, setInstStatus] = useState<'Ödendi' | 'Bekliyor' | 'Gecikti'>('Bekliyor');

  // Calculations
  const totalCollected = payments
    .filter(p => p.status === 'Ödendi')
    .reduce((acc, curr) => acc + curr.amount, 0);

  const totalPending = payments
    .filter(p => p.status === 'Bekliyor')
    .reduce((acc, curr) => acc + curr.amount, 0);

  const totalOverdue = payments
    .filter(p => p.status === 'Gecikti')
    .reduce((acc, curr) => acc + curr.amount, 0);

  // Filtering payments
  const filteredPayments = payments.filter(payment => {
    const matchesSearch = payment.studentName.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          payment.month.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'Tümü' || payment.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleAddPaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const student = students.find(s => s.id === selectedStudentId);
    if (!student) return;

    onAddPayment({
      studentId: selectedStudentId,
      studentName: `${student.name} ${student.surname}`,
      amount: parseFloat(amount) || 0,
      status,
      month
    });

    // Reset Form
    setSelectedStudentId('');
    setAmount('');
    setMonth('Temmuz 2026');
    setStatus('Ödendi');
    setShowAddPaymentModal(false);
  };

  // Helper to increment Turkish month names
  const incrementTurkishMonth = (startMonthStr: string, index: number): string => {
    const months = [
      'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 
      'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'
    ];
    // StartMonthStr is like "Eylül 2026"
    const parts = startMonthStr.split(' ');
    let monthName = parts[0];
    let year = parseInt(parts[1]) || new Date().getFullYear();

    let monthIndex = months.indexOf(monthName);
    if (monthIndex === -1) monthIndex = 8; // fallback to Eylül

    const targetIndex = (monthIndex + index) % 12;
    const extraYears = Math.floor((monthIndex + index) / 12);
    
    return `${months[targetIndex]} ${year + extraYears}`;
  };

  const handleInstallmentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const student = students.find(s => s.id === selectedInstStudentId);
    if (!student || !onAddMultiplePayments) return;

    const total = parseFloat(instTotalAmount) || 0;
    const count = instCount || 1;
    const instAmount = Math.round((total / count) * 100) / 100; // round to 2 decimals

    const newPayments = [];
    for (let i = 0; i < count; i++) {
      const targetMonth = incrementTurkishMonth(instStartMonth, i);
      newPayments.push({
        studentId: selectedInstStudentId,
        studentName: `${student.name} ${student.surname}`,
        amount: instAmount,
        status: instStatus,
        month: targetMonth
      });
    }

    onAddMultiplePayments(newPayments);

    // Reset Form
    setSelectedInstStudentId('');
    setInstTotalAmount('');
    setInstCount(5);
    setInstStartMonth('Eylül 2026');
    setInstStatus('Bekliyor');
    setShowInstallmentModal(false);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
        <div>
          <h2 className="text-2xl font-sans font-bold text-slate-900 tracking-tight">Ödeme & Taksit Yönetimi</h2>
          <p className="text-sm text-slate-500">Yurt taksitleri, aidat ödemeleri, gecikmiş borçlar, tahsilat raporları ve taksitlendirme sihirbazı.</p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3 self-start md:self-auto">
          {onAddMultiplePayments && (
            <button
              onClick={() => setShowInstallmentModal(true)}
              className="flex items-center justify-center space-x-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-4 py-2.5 rounded-xl transition-all shadow-sm cursor-pointer text-sm"
            >
              <Layers className="h-4.5 w-4.5" />
              <span>Öğrenci Taksitlendir</span>
            </button>
          )}

          <button
            onClick={() => setShowAddPaymentModal(true)}
            className="flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-4 py-2.5 rounded-xl transition-all shadow-sm cursor-pointer text-sm"
          >
            <Plus className="h-4.5 w-4.5" />
            <span>Yeni Ödeme Kaydı Gir</span>
          </button>
        </div>
      </div>

      {/* Revenue Widgets */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Toplam Tahsil Edilen</span>
            <h3 className="text-2xl font-extrabold text-emerald-600 mt-1">{totalCollected.toLocaleString('tr-TR')} ₺</h3>
            <span className="text-[10px] text-slate-400 mt-1 block">Bu ayki toplam başarılı ödeme</span>
          </div>
          <div className="p-4 bg-emerald-50 text-emerald-600 rounded-2xl">
            <TrendingUp className="h-6 w-6" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Bekleyen Taksitler</span>
            <h3 className="text-2xl font-extrabold text-amber-500 mt-1">{totalPending.toLocaleString('tr-TR')} ₺</h3>
            <span className="text-[10px] text-slate-400 mt-1 block">Ödeme günü yaklaşan toplam taksit</span>
          </div>
          <div className="p-4 bg-amber-50 text-amber-500 rounded-2xl">
            <CreditCard className="h-6 w-6" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Geciken Ödemeler</span>
            <h3 className="text-2xl font-extrabold text-rose-600 mt-1">{totalOverdue.toLocaleString('tr-TR')} ₺</h3>
            <span className="text-[10px] text-slate-400 mt-1 block">Vadesi geçen ödenmemiş toplam miktar</span>
          </div>
          <div className="p-4 bg-rose-50 text-rose-600 rounded-2xl">
            <AlertCircle className="h-6 w-6" />
          </div>
        </div>
      </div>

      {/* Filters bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4.5 w-4.5 text-slate-400" />
          <input
            type="text"
            placeholder="Öğrenci ismine veya aya göre arama yapın..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-slate-700"
          />
        </div>

        {/* Status selection */}
        <div className="flex items-center space-x-2 shrink-0">
          <Filter className="h-4 w-4 text-slate-400" />
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Durum Filtresi</span>
          <div className="flex bg-slate-50 p-1 rounded-xl">
            {(['Tümü', 'Ödendi', 'Bekliyor', 'Gecikti'] as const).map((statusVal) => (
              <button
                key={statusVal}
                onClick={() => setStatusFilter(statusVal)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  statusFilter === statusVal
                    ? 'bg-white text-slate-900 shadow-sm border border-slate-100'
                    : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                {statusVal}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/75 border-b border-slate-100 text-slate-400 text-xs font-bold uppercase tracking-wider">
                <th className="px-6 py-4">Öğrenci Adı Soyadı</th>
                <th className="px-6 py-4">Dönem / Ay</th>
                <th className="px-6 py-4">Miktar</th>
                <th className="px-6 py-4">İşlem Tarihi</th>
                <th className="px-6 py-4">Ödeme Durumu</th>
                <th className="px-6 py-4 text-right">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredPayments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                    Ödeme kaydı bulunamadı.
                  </td>
                </tr>
              ) : (
                filteredPayments.slice().reverse().map((payment) => (
                  <tr key={payment.id} className="hover:bg-slate-50/40 transition-colors">
                    <td className="px-6 py-4 font-semibold text-slate-900">{payment.studentName}</td>
                    <td className="px-6 py-4 text-slate-500 font-medium">{payment.month}</td>
                    <td className="px-6 py-4 font-mono font-bold text-slate-800">{payment.amount.toLocaleString('tr-TR')} ₺</td>
                    <td className="px-6 py-4 text-slate-400 font-mono text-xs">{payment.date || '—'}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                        payment.status === 'Ödendi'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                          : payment.status === 'Bekliyor'
                            ? 'bg-amber-50 text-amber-700 border border-amber-100'
                            : 'bg-rose-50 text-rose-700 border border-rose-100'
                      }`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${
                          payment.status === 'Ödendi'
                            ? 'bg-emerald-500'
                            : payment.status === 'Bekliyor'
                              ? 'bg-amber-500'
                              : 'bg-rose-500'
                        }`}></span>
                        <span>{payment.status}</span>
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end space-x-1.5">
                        {payment.status !== 'Ödendi' && onUpdatePaymentStatus && (
                          <button
                            onClick={() => onUpdatePaymentStatus(payment.id, 'Ödendi')}
                            className="text-xs bg-emerald-50 text-emerald-700 border border-emerald-100 hover:bg-emerald-100 px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer"
                            title="Ödeme Al (Ödendi Olarak İşaretle)"
                          >
                            Ödeme Al
                          </button>
                        )}
                        {onDeletePayment && (
                          <button
                            onClick={() => {
                              setPaymentToDeleteId(payment.id);
                            }}
                            className="p-1.5 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition-colors border border-transparent hover:border-rose-100"
                            title="Ödeme Kaydını Sil"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Taksitlendirme Sihirbazı Modal */}
      {showInstallmentModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-xl max-w-md w-full overflow-hidden flex flex-col">
            {/* Header */}
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Layers className="h-5 w-5 text-emerald-600" />
                <h3 className="font-sans font-bold text-slate-900">Öğrenci Taksitlendirme Sihirbazı</h3>
              </div>
              <button
                onClick={() => setShowInstallmentModal(false)}
                className="p-1 hover:bg-slate-200 text-slate-400 hover:text-slate-600 rounded-full transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleInstallmentSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Taksitlendirilecek Öğrenci</label>
                <select
                  value={selectedInstStudentId}
                  onChange={(e) => setSelectedInstStudentId(e.target.value)}
                  required
                  className="w-full bg-slate-50 border border-slate-200 text-slate-700 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">-- Öğrenci Seçiniz --</option>
                  {students.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.name} {student.surname}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Toplam Sözleşme / Kayıt Tutarı (₺)</label>
                <input
                  type="number"
                  required
                  min="1"
                  placeholder="Örn: 45000"
                  value={instTotalAmount}
                  onChange={(e) => setInstTotalAmount(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Taksit Sayısı</label>
                  <select
                    value={instCount}
                    onChange={(e) => setInstCount(parseInt(e.target.value) || 1)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="1">Peşin (1 Taksit)</option>
                    <option value="2">2 Taksit</option>
                    <option value="3">3 Taksit</option>
                    <option value="4">4 Taksit</option>
                    <option value="5">5 Taksit</option>
                    <option value="6">6 Taksit</option>
                    <option value="8">8 Taksit</option>
                    <option value="10">10 Taksit</option>
                    <option value="12">12 Taksit</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">İlk Taksit Ayı</label>
                  <input
                    type="text"
                    required
                    placeholder="Örn: Eylül 2026"
                    value={instStartMonth}
                    onChange={(e) => setInstStartMonth(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Başlangıç Ödeme Durumu</label>
                <select
                  value={instStatus}
                  onChange={(e) => setInstStatus(e.target.value as 'Ödendi' | 'Bekliyor' | 'Gecikti')}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="Bekliyor">Bekliyor (Tebliğ Edildi)</option>
                  <option value="Ödendi">Ödendi (Peşin Tahsil Edildi)</option>
                </select>
              </div>

              {instTotalAmount && (
                <div className="p-4 bg-emerald-50/50 border border-emerald-100 rounded-xl text-xs space-y-1">
                  <span className="font-bold text-slate-700 block text-[10px] uppercase tracking-wider">Taksit Dağılımı Özeti:</span>
                  <div className="text-slate-600">
                    Süreç boyunca her ay <strong className="text-emerald-700">{Math.round((parseFloat(instTotalAmount) / instCount) * 100) / 100} ₺</strong> tutarında toplam <strong>{instCount} adet</strong> ödeme kaydı otomatik oluşturulacaktır.
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowInstallmentModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 font-medium text-sm transition-all cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-medium text-sm transition-all shadow-sm cursor-pointer animate-pulse"
                >
                  Taksitleri Oluştur
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Payment Modal */}
      {showAddPaymentModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-xl max-w-md w-full overflow-hidden flex flex-col">
            {/* Header */}
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <CreditCard className="h-5 w-5 text-indigo-600" />
                <h3 className="font-sans font-bold text-slate-900">Ödeme Kaydı Ekle</h3>
              </div>
              <button
                onClick={() => setShowAddPaymentModal(false)}
                className="p-1 hover:bg-slate-200 text-slate-400 hover:text-slate-600 rounded-full transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleAddPaymentSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Öğrenci</label>
                <select
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  required
                  className="w-full bg-slate-50 border border-slate-200 text-slate-700 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">-- Öğrenci Seçiniz --</option>
                  {students.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.name} {student.surname}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Miktar (₺)</label>
                <input
                  type="number"
                  required
                  placeholder="4500"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Ödeme Dönemi (Ay/Yıl)</label>
                <input
                  type="text"
                  required
                  value={month}
                  onChange={(e) => setMonth(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Ödeme Durumu</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as 'Ödendi' | 'Bekliyor' | 'Gecikti')}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="Ödendi">Ödendi (Tahsil Edildi)</option>
                  <option value="Bekliyor">Bekliyor (Tebliğ Edildi)</option>
                  <option value="Gecikti">Gecikti (Vadesi Geçti)</option>
                </select>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddPaymentModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 font-medium text-sm transition-all cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium text-sm transition-all shadow-sm cursor-pointer"
                >
                  Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Kayıt Kalıcı Olarak Silinsin mi? Modal (Payments) */}
      {paymentToDeleteId && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-xl max-w-md w-full overflow-hidden flex flex-col">
            {/* Header */}
            <div className="px-6 py-5 bg-rose-50/50 border-b border-rose-100 flex items-center space-x-3">
              <div className="p-2 bg-rose-100 text-rose-600 rounded-xl shrink-0">
                <Trash2 className="h-6 w-6" />
              </div>
              <div className="flex-1">
                <h3 className="font-sans font-bold text-slate-900 text-lg">Kayıt Kalıcı Olarak Silinsin mi?</h3>
                <p className="text-xs text-slate-500 mt-0.5">Bu işlem geri alınamaz.</p>
              </div>
            </div>

            {/* Body */}
            <div className="p-6 text-sm text-slate-600">
              {(() => {
                const p = payments.find(pay => pay.id === paymentToDeleteId);
                if (!p) return "Seçilen ödeme kaydı bulunamadı.";
                return (
                  <div className="space-y-3">
                    <p>
                      Aşağıdaki ödeme kaydı veritabanından kalıcı olarak silinecektir:
                    </p>
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 font-medium space-y-1 text-slate-700">
                      <div className="flex justify-between"><span className="text-slate-400">Öğrenci:</span> <span>{p.studentName}</span></div>
                      <div className="flex justify-between"><span className="text-slate-400">Dönem / Ay:</span> <span>{p.month}</span></div>
                      <div className="flex justify-between"><span className="text-slate-400">Tutar:</span> <span className="font-mono text-slate-900 font-bold">{p.amount.toLocaleString('tr-TR')} ₺</span></div>
                      <div className="flex justify-between"><span className="text-slate-400">Durum:</span> <span>{p.status}</span></div>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end space-x-3">
              <button
                type="button"
                onClick={() => setPaymentToDeleteId(null)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 font-medium text-sm transition-all cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onDeletePayment) {
                    onDeletePayment(paymentToDeleteId);
                  }
                  setPaymentToDeleteId(null);
                }}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-medium text-sm transition-all shadow-sm cursor-pointer"
              >
                Kalıcı Olarak Sil
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
