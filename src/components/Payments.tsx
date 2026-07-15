import React, { useState } from 'react';
import { 
  CreditCard, 
  TrendingUp, 
  TrendingDown,
  AlertCircle, 
  Plus, 
  Search, 
  CheckCircle, 
  X, 
  Filter, 
  DollarSign,
  Layers,
  Trash2,
  Calendar,
  FileSpreadsheet,
  Zap,
  Droplets,
  Flame,
  Briefcase,
  Receipt,
  Download,
  Wallet,
  Coins,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { Payment, Student, Expense } from '../types';

interface PaymentsProps {
  payments: Payment[];
  students: Student[];
  onAddPayment: (payment: Omit<Payment, 'id' | 'date'>) => void;
  onAddMultiplePayments?: (payments: Omit<Payment, 'id' | 'date'>[]) => void;
  onUpdatePaymentStatus?: (id: string, status: 'Ödendi' | 'Bekliyor' | 'Gecikti') => void;
  onDeletePayment?: (id: string) => void;
  expenses?: Expense[];
  onAddExpense?: (expense: Omit<Expense, 'id'>) => void;
  onDeleteExpense?: (id: string) => void;
}

export default function Payments({ 
  payments, 
  students, 
  onAddPayment, 
  onAddMultiplePayments,
  onUpdatePaymentStatus,
  onDeletePayment,
  expenses = [],
  onAddExpense,
  onDeleteExpense
}: PaymentsProps) {
  // Navigation tabs
  const [activeSubTab, setActiveSubTab] = useState<'balance' | 'income' | 'expenses'>('balance');

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Tümü' | 'Ödendi' | 'Bekliyor' | 'Gecikti'>('Tümü');
  const [expenseCategoryFilter, setExpenseCategoryFilter] = useState<string>('Tümü');

  // Modals
  const [showAddPaymentModal, setShowAddPaymentModal] = useState(false);
  const [showInstallmentModal, setShowInstallmentModal] = useState(false);
  const [showAddExpenseModal, setShowAddExpenseModal] = useState(false);
  const [paymentToDeleteId, setPaymentToDeleteId] = useState<string | null>(null);
  const [expenseToDeleteId, setExpenseToDeleteId] = useState<string | null>(null);

  // Single payment form states
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [amount, setAmount] = useState('');
  const [month, setMonth] = useState('Temmuz 2026');
  const [status, setStatus] = useState<'Ödendi' | 'Bekliyor' | 'Gecikti'>('Ödendi');

  // Installment / Taksitlendirme form states
  const [selectedInstStudentId, setSelectedInstStudentId] = useState('');
  const [instTotalAmount, setInstTotalAmount] = useState('');
  const [instCount, setInstCount] = useState(5);
  const [instStartMonth, setInstStartMonth] = useState('Eylül 2026');
  const [instStatus, setInstStatus] = useState<'Ödendi' | 'Bekliyor' | 'Gecikti'>('Bekliyor');

  // Expense form states
  const [expenseCategory, setExpenseCategory] = useState<'Elektrik' | 'Su' | 'Doğalgaz' | 'Personel' | 'Temizlik' | 'Yemekhane' | 'Diğer'>('Elektrik');
  const [expenseTitle, setExpenseTitle] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState(() => {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  });
  const [expenseNotes, setExpenseNotes] = useState('');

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

  const totalExpenses = expenses.reduce((acc, curr) => acc + curr.amount, 0);

  // Net Gain (Total Collected - Total Expenses)
  const netProfit = totalCollected - totalExpenses;

  // Filter Payments
  const filteredPayments = payments.filter(payment => {
    const matchesSearch = payment.studentName.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          payment.month.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'Tümü' || payment.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Filter Expenses
  const filteredExpenses = expenses.filter(expense => {
    const matchesSearch = expense.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (expense.notes && expense.notes.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCategory = expenseCategoryFilter === 'Tümü' || expense.category === expenseCategoryFilter;
    return matchesSearch && matchesCategory;
  });

  // Unified Chronological Balance list (Bilanço tablosu için)
  const unifiedLedger = [
    ...payments.filter(p => p.status === 'Ödendi').map(p => ({
      id: p.id,
      type: 'gelir' as const,
      category: 'Tahsilat' as const,
      title: `${p.studentName} (${p.month} Ödemesi)`,
      amount: p.amount,
      date: p.date || '2026-07-15',
      notes: 'Öğrenci Taksit Tahsilatı'
    })),
    ...expenses.map(e => ({
      id: e.id,
      type: 'gider' as const,
      category: e.category,
      title: e.title,
      amount: e.amount,
      date: e.date,
      notes: e.notes || 'Cari Gider Kaydı'
    }))
  ].sort((a, b) => b.date.localeCompare(a.date)); // Newest first

  // handlers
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

  const handleInstallmentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const student = students.find(s => s.id === selectedInstStudentId);
    if (!student || !onAddMultiplePayments) return;

    const total = parseFloat(instTotalAmount) || 0;
    const count = instCount || 1;
    const instAmount = Math.round((total / count) * 100) / 100;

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

  const handleAddExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddExpense) return;

    onAddExpense({
      category: expenseCategory,
      title: expenseTitle.trim(),
      amount: parseFloat(expenseAmount) || 0,
      date: expenseDate,
      notes: expenseNotes.trim() || undefined
    });

    // Reset Form
    setExpenseTitle('');
    setExpenseAmount('');
    setExpenseNotes('');
    setShowAddExpenseModal(false);
  };

  // Helper to increment Turkish month names
  const incrementTurkishMonth = (startMonthStr: string, index: number): string => {
    const months = [
      'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 
      'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'
    ];
    const parts = startMonthStr.split(' ');
    let monthName = parts[0];
    let year = parseInt(parts[1]) || new Date().getFullYear();

    let monthIndex = months.indexOf(monthName);
    if (monthIndex === -1) monthIndex = 8; // fallback to Eylül

    const targetIndex = (monthIndex + index) % 12;
    const extraYears = Math.floor((monthIndex + index) / 12);
    
    return `${months[targetIndex]} ${year + extraYears}`;
  };

  // EXCEL / CSV EXPORTERS (Microsoft Excel friendly UTF-8 BOM)
  const exportPaymentsToExcel = () => {
    let csvContent = "\uFEFF"; // UTF-8 BOM
    csvContent += "Üye Adı Soyadı;Ödeme Dönemi;Miktar (₺);İşlem Tarihi;Ödeme Durumu\n";
    
    payments.forEach(p => {
      csvContent += `"${p.studentName}";"${p.month}";"${p.amount}";"${p.date || '—'}";"${p.status}"\n`;
    });
    
    downloadCSV(csvContent, `gelirler_raporu_${new Date().toLocaleDateString('tr-TR')}.csv`);
  };

  const exportExpensesToExcel = () => {
    let csvContent = "\uFEFF"; // UTF-8 BOM
    csvContent += "Gider Kategorisi;Açıklama / Başlık;Tutar (₺);Ödeme Tarihi;Notlar\n";
    
    expenses.forEach(e => {
      csvContent += `"${e.category}";"${e.title}";"${e.amount}";"${e.date}";"${e.notes || '—'}"\n`;
    });
    
    downloadCSV(csvContent, `giderler_raporu_${new Date().toLocaleDateString('tr-TR')}.csv`);
  };

  const exportBalanceSheetToExcel = () => {
    let csvContent = "\uFEFF"; // UTF-8 BOM
    csvContent += "Kalem Türü;Kategori;Açıklama / Detay;Tutar (₺);İşlem Tarihi;Ek Bilgi\n";
    
    unifiedLedger.forEach(item => {
      const typeStr = item.type === 'gelir' ? 'GELİR (+)' : 'GIDER (-)';
      csvContent += `"${typeStr}";"${item.category}";"${item.title}";"${item.amount}";"${item.date}";"${item.notes}"\n`;
    });

    // Append summary totals at the end of Excel file
    csvContent += "\n";
    csvContent += `";";"TOPLAM TAHSİL EDİLEN GELİR";"${totalCollected} ₺";";"\n`;
    csvContent += `";";"TOPLAM GENEL GİDERLER";"${totalExpenses} ₺";";"\n`;
    csvContent += `";";"NET BİLANÇO (KAZANÇ / NET KAR)";"${netProfit} ₺";";"\n`;
    
    downloadCSV(csvContent, `bilanco_raporu_${new Date().toLocaleDateString('tr-TR')}.csv`);
  };

  const downloadCSV = (content: string, fileName: string) => {
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Helper to get category icons for expenses
  const getExpenseCategoryIcon = (category: string) => {
    switch (category) {
      case 'Elektrik': return <Zap className="h-4 w-4 text-amber-500" />;
      case 'Su': return <Droplets className="h-4 w-4 text-blue-500" />;
      case 'Doğalgaz': return <Flame className="h-4 w-4 text-orange-500" />;
      case 'Personel': return <Briefcase className="h-4 w-4 text-violet-500" />;
      case 'Temizlik': return <Plus className="h-4 w-4 text-emerald-500" />;
      case 'Yemekhane': return <Receipt className="h-4 w-4 text-indigo-500" />;
      default: return <Receipt className="h-4 w-4 text-slate-500" />;
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Title Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
        <div>
          <h2 className="text-2xl font-sans font-bold text-slate-900 tracking-tight">Finansal Cari & Bilanço Yönetimi</h2>
          <p className="text-sm text-slate-500">Apart gelir tahsilatları, faturalar (elektrik, su, doğalgaz), personel masrafları ve genel kar-zarar tablosu.</p>
        </div>
        
        {/* Fast Excel Export dropdown or direct buttons */}
        <div className="flex items-center space-x-2 self-start md:self-auto bg-slate-100 p-1 rounded-xl border border-slate-200">
          <span className="text-xs font-bold text-slate-500 px-2 py-1">Excel Raporları Al:</span>
          <button
            onClick={exportBalanceSheetToExcel}
            className="flex items-center space-x-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-semibold px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer"
            title="Consolide Bilanço Tablosunu Excel formatında indirir"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
            <span>Tüm Bilanço</span>
          </button>
          <button
            onClick={exportPaymentsToExcel}
            className="flex items-center space-x-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-semibold px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer"
            title="Gelirleri Excel formatında indirir"
          >
            <Download className="h-3.5 w-3.5 text-blue-600" />
            <span>Gelirler</span>
          </button>
          <button
            onClick={exportExpensesToExcel}
            className="flex items-center space-x-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-semibold px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer"
            title="Giderleri Excel formatında indirir"
          >
            <Download className="h-3.5 w-3.5 text-rose-600" />
            <span>Giderler</span>
          </button>
        </div>
      </div>

      {/* Financial Overview Cards - Bilanço Özeti */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Total revenue */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Toplam Tahsil Edilen Gelir</span>
            <h3 className="text-2xl font-extrabold text-emerald-600 mt-1">{totalCollected.toLocaleString('tr-TR')} ₺</h3>
            <span className="text-[10px] text-slate-400 mt-0.5 block">Ödenen üye taksitleri ve aidatlar</span>
          </div>
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
            <Coins className="h-6 w-6" />
          </div>
        </div>

        {/* Total expenses */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Toplam Giderler</span>
            <h3 className="text-2xl font-extrabold text-rose-600 mt-1">{totalExpenses.toLocaleString('tr-TR')} ₺</h3>
            <span className="text-[10px] text-slate-400 mt-0.5 block">Fatura, maaş ve cari masraflar</span>
          </div>
          <div className="p-3 bg-rose-50 text-rose-600 rounded-xl">
            <TrendingDown className="h-6 w-6" />
          </div>
        </div>

        {/* Balance / profit */}
        <div className={`p-5 rounded-2xl border shadow-sm flex items-center justify-between ${
          netProfit >= 0 
            ? 'bg-emerald-50/40 border-emerald-100 text-slate-900' 
            : 'bg-rose-50/40 border-rose-100 text-slate-900'
        }`}>
          <div>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Net Bilanço / Toplam Kazanç</span>
            <h3 className={`text-2xl font-extrabold mt-1 ${netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
              {netProfit >= 0 ? '+' : ''}{netProfit.toLocaleString('tr-TR')} ₺
            </h3>
            <span className="text-[10px] text-slate-500 mt-0.5 block">Net kar-zarar durumu</span>
          </div>
          <div className={`p-3 rounded-xl ${netProfit >= 0 ? 'bg-emerald-100/60 text-emerald-700' : 'bg-rose-100/60 text-rose-700'}`}>
            <Wallet className="h-6 w-6" />
          </div>
        </div>

        {/* Pending collections */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Bekleyen Toplam Alacak</span>
            <h3 className="text-2xl font-extrabold text-amber-500 mt-1">{(totalPending + totalOverdue).toLocaleString('tr-TR')} ₺</h3>
            <span className="text-[10px] text-slate-400 mt-0.5 block">{totalOverdue > 0 ? `${totalOverdue.toLocaleString('tr-TR')} ₺ vadesi geçmiş` : 'Gelecek ödemeler'}</span>
          </div>
          <div className="p-3 bg-amber-50 text-amber-500 rounded-xl">
            <CreditCard className="h-6 w-6" />
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="border-b border-slate-200">
        <div className="flex space-x-6">
          <button
            onClick={() => { setActiveSubTab('balance'); setSearchTerm(''); }}
            className={`pb-4 text-sm font-bold border-b-2 transition-all relative ${
              activeSubTab === 'balance' 
                ? 'border-indigo-600 text-indigo-600' 
                : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            Bilanço Tablosu (Gelir & Gider)
            {activeSubTab === 'balance' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600 rounded-full"></span>}
          </button>
          
          <button
            onClick={() => { setActiveSubTab('income'); setSearchTerm(''); }}
            className={`pb-4 text-sm font-bold border-b-2 transition-all relative ${
              activeSubTab === 'income' 
                ? 'border-indigo-600 text-indigo-600' 
                : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            Gelir Takibi & Taksitler
            {activeSubTab === 'income' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600 rounded-full"></span>}
          </button>

          <button
            onClick={() => { setActiveSubTab('expenses'); setSearchTerm(''); }}
            className={`pb-4 text-sm font-bold border-b-2 transition-all relative ${
              activeSubTab === 'expenses' 
                ? 'border-indigo-600 text-indigo-600' 
                : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            Gider Cari Kaydı (Faturalar & Giderler)
            {activeSubTab === 'expenses' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600 rounded-full"></span>}
          </button>
        </div>
      </div>

      {/* VIEW 1: BİLANÇO TABLOSU (Gelir-gider bilanço tablosu olsun) */}
      {activeSubTab === 'balance' && (
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="max-w-md flex-1">
              <h3 className="font-sans font-bold text-slate-900 text-base">Bilanço Cari Listesi</h3>
              <p className="text-xs text-slate-500 mt-0.5">Gelir tahsilatları ve gider ödemelerinin birleşik kronolojik raporu.</p>
            </div>
            
            <button
              onClick={exportBalanceSheetToExcel}
              className="flex items-center justify-center space-x-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-4 py-2.5 rounded-xl transition-all shadow-sm cursor-pointer text-sm self-start md:self-auto"
            >
              <FileSpreadsheet className="h-4.5 w-4.5" />
              <span>Bilanço Listesini Excel'e Kaydet (.csv)</span>
            </button>
          </div>

          {/* Unified Ledger Table */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/75 border-b border-slate-100 text-slate-400 text-xs font-bold uppercase tracking-wider">
                    <th className="px-6 py-4">Tarih</th>
                    <th className="px-6 py-4">Kalem Türü</th>
                    <th className="px-6 py-4">Kategori</th>
                    <th className="px-6 py-4">Açıklama / Detay</th>
                    <th className="px-6 py-4">Tutar</th>
                    <th className="px-6 py-4 text-right">Durum</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {unifiedLedger.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                        Henüz finansal işlem bulunmamaktadır.
                      </td>
                    </tr>
                  ) : (
                    unifiedLedger.map((item, index) => (
                      <tr key={`${item.id}_${index}`} className="hover:bg-slate-50/40 transition-colors">
                        <td className="px-6 py-4 text-slate-400 font-mono text-xs">{item.date}</td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                            item.type === 'gelir'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                              : 'bg-rose-50 text-rose-700 border border-rose-100'
                          }`}>
                            {item.type === 'gelir' ? (
                              <ArrowUpRight className="h-3 w-3 text-emerald-600" />
                            ) : (
                              <ArrowDownRight className="h-3 w-3 text-rose-600" />
                            )}
                            <span className="capitalize">{item.type === 'gelir' ? 'Gelir' : 'Gider'}</span>
                          </span>
                        </td>
                        <td className="px-6 py-4 font-semibold text-slate-700">
                          <div className="flex items-center space-x-1.5">
                            {item.type === 'gider' && getExpenseCategoryIcon(item.category)}
                            <span>{item.category}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-slate-900 font-medium">{item.title}</td>
                        <td className={`px-6 py-4 font-mono font-bold ${item.type === 'gelir' ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {item.type === 'gelir' ? '+' : '-'}{item.amount.toLocaleString('tr-TR')} ₺
                        </td>
                        <td className="px-6 py-4 text-right">
                          <span className="text-xs text-slate-400 font-medium">{item.notes}</span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: GELİR TAKİBİ & TAKSİTLER (Tuition & installments) */}
      {activeSubTab === 'income' && (
        <div className="space-y-6">
          {/* Controls Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4.5 w-4.5 text-slate-400" />
              <input
                type="text"
                placeholder="Üye ismine veya aya göre arama yapın..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-slate-700"
              />
            </div>

            {/* Status selection */}
            <div className="flex items-center space-x-2 shrink-0 self-start md:self-auto">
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

            {/* Action buttons */}
            <div className="flex space-x-2 shrink-0 self-start md:self-auto">
              {onAddMultiplePayments && (
                <button
                  onClick={() => setShowInstallmentModal(true)}
                  className="flex items-center justify-center space-x-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-4 py-2 rounded-xl transition-all shadow-sm cursor-pointer text-xs"
                >
                  <Layers className="h-4 w-4" />
                  <span>Taksitlendir</span>
                </button>
              )}

              <button
                onClick={() => setShowAddPaymentModal(true)}
                className="flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-4 py-2 rounded-xl transition-all shadow-sm cursor-pointer text-xs"
              >
                <Plus className="h-4 w-4" />
                <span>Tekil Ödeme Gir</span>
              </button>
            </div>
          </div>

          {/* Income Records List */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/75 border-b border-slate-100 text-slate-400 text-xs font-bold uppercase tracking-wider">
                    <th className="px-6 py-4">Üye Adı Soyadı</th>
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
                                onClick={() => setPaymentToDeleteId(payment.id)}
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
        </div>
      )}

      {/* VIEW 3: GİDER CARİ KAYDI (Masraf Takibi / elektrik, su, doğalgaz, diger yazabilme) */}
      {activeSubTab === 'expenses' && (
        <div className="space-y-6">
          {/* Controls Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4.5 w-4.5 text-slate-400" />
              <input
                type="text"
                placeholder="Gider açıklaması veya notlara göre arayın..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-slate-700"
              />
            </div>

            {/* Category Filter */}
            <div className="flex items-center space-x-2 shrink-0 self-start md:self-auto">
              <Filter className="h-4 w-4 text-slate-400" />
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Kategori</span>
              <select
                value={expenseCategoryFilter}
                onChange={(e) => setExpenseCategoryFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold rounded-xl px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="Tümü">Tümü</option>
                <option value="Elektrik">Elektrik</option>
                <option value="Su">Su</option>
                <option value="Doğalgaz">Doğalgaz</option>
                <option value="Personel">Personel</option>
                <option value="Temizlik">Temizlik</option>
                <option value="Yemekhane">Yemekhane</option>
                <option value="Diğer">Diğer Giderler</option>
              </select>
            </div>

            {/* Add Expense Button */}
            {onAddExpense && (
              <button
                onClick={() => setShowAddExpenseModal(true)}
                className="flex items-center justify-center space-x-2 bg-rose-600 hover:bg-rose-700 text-white font-semibold px-4 py-2 rounded-xl transition-all shadow-sm cursor-pointer text-xs self-start md:self-auto"
              >
                <Plus className="h-4 w-4" />
                <span>Yeni Gider Kaydı Gir</span>
              </button>
            )}
          </div>

          {/* Expenses Table */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/75 border-b border-slate-100 text-slate-400 text-xs font-bold uppercase tracking-wider">
                    <th className="px-6 py-4">Kategori</th>
                    <th className="px-6 py-4">Açıklama / Başlık</th>
                    <th className="px-6 py-4">Tutar (₺)</th>
                    <th className="px-6 py-4">Ödeme Tarihi</th>
                    <th className="px-6 py-4">Notlar / Detay</th>
                    <th className="px-6 py-4 text-right">İşlem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredExpenses.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                        Seçilen filtrelerde gider kaydı bulunamadı.
                      </td>
                    </tr>
                  ) : (
                    filteredExpenses.slice().reverse().map((expense) => (
                      <tr key={expense.id} className="hover:bg-slate-50/40 transition-colors">
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center space-x-1.5 font-bold text-slate-900 bg-slate-100 px-2.5 py-1 rounded-lg text-xs">
                            {getExpenseCategoryIcon(expense.category)}
                            <span>{expense.category}</span>
                          </span>
                        </td>
                        <td className="px-6 py-4 font-semibold text-slate-800">{expense.title}</td>
                        <td className="px-6 py-4 font-mono font-bold text-rose-600">
                          {expense.amount.toLocaleString('tr-TR')} ₺
                        </td>
                        <td className="px-6 py-4 text-slate-400 font-mono text-xs">{expense.date}</td>
                        <td className="px-6 py-4 text-slate-500 text-xs max-w-xs truncate" title={expense.notes}>
                          {expense.notes || '—'}
                        </td>
                        <td className="px-6 py-4 text-right">
                          {onDeleteExpense && (
                            <button
                              onClick={() => setExpenseToDeleteId(expense.id)}
                              className="p-1.5 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition-colors border border-transparent hover:border-rose-100"
                              title="Gider Kaydını Sil"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Yeni Gider Kaydı Gir */}
      {showAddExpenseModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-xl max-w-md w-full overflow-hidden flex flex-col">
            {/* Header */}
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <TrendingDown className="h-5 w-5 text-rose-600" />
                <h3 className="font-sans font-bold text-slate-900">Gider / Ödeme Cari Girişi</h3>
              </div>
              <button
                onClick={() => setShowAddExpenseModal(false)}
                className="p-1 hover:bg-slate-200 text-slate-400 hover:text-slate-600 rounded-full transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleAddExpenseSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Gider Kategorisi</label>
                <select
                  value={expenseCategory}
                  onChange={(e) => setExpenseCategory(e.target.value as any)}
                  required
                  className="w-full bg-slate-50 border border-slate-200 text-slate-700 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="Elektrik">Elektrik Gideri ⚡</option>
                  <option value="Su">Su Gideri 💧</option>
                  <option value="Doğalgaz">Doğalgaz Gideri 🔥</option>
                  <option value="Personel">Personel / Maaş 💼</option>
                  <option value="Temizlik">Temizlik & Kimyasallar 🧼</option>
                  <option value="Yemekhane">Yemekhane & Gıda 🍽️</option>
                  <option value="Diğer">Diğer Cari Giderler 📁</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Açıklama / Fatura Başlığı</label>
                <input
                  type="text"
                  required
                  placeholder="Örn: Temmuz ayı elektrik faturası"
                  value={expenseTitle}
                  onChange={(e) => setExpenseTitle(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Tutar (₺)</label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="Örn: 3450"
                    value={expenseAmount}
                    onChange={(e) => setExpenseAmount(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Ödeme Tarihi</label>
                  <input
                    type="date"
                    required
                    value={expenseDate}
                    onChange={(e) => setExpenseDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-700"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Ek Notlar / Cari Ayrıntısı</label>
                <textarea
                  rows={2}
                  placeholder="Fatura numarası, otomatik ödeme detayı veya diğer bilgileri ekleyin..."
                  value={expenseNotes}
                  onChange={(e) => setExpenseNotes(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddExpenseModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 font-medium text-sm transition-all cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-medium text-sm transition-all shadow-sm cursor-pointer"
                >
                  Gider Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Üye Taksitlendirme Sihirbazı */}
      {showInstallmentModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-xl max-w-md w-full overflow-hidden flex flex-col">
            {/* Header */}
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Layers className="h-5 w-5 text-emerald-600" />
                <h3 className="font-sans font-bold text-slate-900">Üye Taksitlendirme Sihirbazı</h3>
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
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Taksitlendirilecek Üye</label>
                <select
                  value={selectedInstStudentId}
                  onChange={(e) => setSelectedInstStudentId(e.target.value)}
                  required
                  className="w-full bg-slate-50 border border-slate-200 text-slate-700 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">-- Üye Seçiniz --</option>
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
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-medium text-sm transition-all shadow-sm cursor-pointer"
                >
                  Taksitleri Oluştur
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Tekil Ödeme Girişi */}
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

      {/* CONFIRM MODAL: Payment Delete */}
      {paymentToDeleteId && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-xl max-w-md w-full overflow-hidden flex flex-col">
            <div className="px-6 py-5 bg-rose-50/50 border-b border-rose-100 flex items-center space-x-3">
              <div className="p-2 bg-rose-100 text-rose-600 rounded-xl shrink-0">
                <Trash2 className="h-6 w-6" />
              </div>
              <div className="flex-1">
                <h3 className="font-sans font-bold text-slate-900 text-lg">Kayıt Kalıcı Olarak Silinsin mi?</h3>
                <p className="text-xs text-slate-500 mt-0.5">Bu işlem geri alınamaz.</p>
              </div>
            </div>

            <div className="p-6 text-sm text-slate-600">
              {(() => {
                const p = payments.find(pay => pay.id === paymentToDeleteId);
                if (!p) return "Seçilen ödeme kaydı bulunamadı.";
                return (
                  <div className="space-y-3">
                    <p>Aşağıdaki ödeme kaydı sistemden kalıcı olarak silinecektir:</p>
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 font-medium space-y-1 text-slate-700">
                      <div className="flex justify-between"><span className="text-slate-400">Üye:</span> <span>{p.studentName}</span></div>
                      <div className="flex justify-between"><span className="text-slate-400">Dönem / Ay:</span> <span>{p.month}</span></div>
                      <div className="flex justify-between"><span className="text-slate-400">Tutar:</span> <span className="font-mono text-slate-900 font-bold">{p.amount.toLocaleString('tr-TR')} ₺</span></div>
                      <div className="flex justify-between"><span className="text-slate-400">Durum:</span> <span>{p.status}</span></div>
                    </div>
                  </div>
                );
              })()}
            </div>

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
                  if (onDeletePayment) onDeletePayment(paymentToDeleteId);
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

      {/* CONFIRM MODAL: Expense Delete */}
      {expenseToDeleteId && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-xl max-w-md w-full overflow-hidden flex flex-col">
            <div className="px-6 py-5 bg-rose-50/50 border-b border-rose-100 flex items-center space-x-3">
              <div className="p-2 bg-rose-100 text-rose-600 rounded-xl shrink-0">
                <Trash2 className="h-6 w-6" />
              </div>
              <div className="flex-1">
                <h3 className="font-sans font-bold text-slate-900 text-lg">Gider Kaydı Kalıcı Olarak Silinsin mi?</h3>
                <p className="text-xs text-slate-500 mt-0.5">Bu işlem geri alınamaz.</p>
              </div>
            </div>

            <div className="p-6 text-sm text-slate-600">
              {(() => {
                const ex = expenses.find(e => e.id === expenseToDeleteId);
                if (!ex) return "Seçilen gider kaydı bulunamadı.";
                return (
                  <div className="space-y-3">
                    <p>Aşağıdaki gider kaydı sistemden kalıcı olarak silinecektir:</p>
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 font-medium space-y-1 text-slate-700">
                      <div className="flex justify-between"><span className="text-slate-400">Kategori:</span> <span className="font-bold">{ex.category}</span></div>
                      <div className="flex justify-between"><span className="text-slate-400">Gider Başlığı:</span> <span>{ex.title}</span></div>
                      <div className="flex justify-between"><span className="text-slate-400">Tutar:</span> <span className="font-mono text-slate-900 font-bold">{ex.amount.toLocaleString('tr-TR')} ₺</span></div>
                      <div className="flex justify-between"><span className="text-slate-400">Ödeme Tarihi:</span> <span>{ex.date}</span></div>
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end space-x-3">
              <button
                type="button"
                onClick={() => setExpenseToDeleteId(null)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 font-medium text-sm transition-all cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onDeleteExpense) onDeleteExpense(expenseToDeleteId);
                  setExpenseToDeleteId(null);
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
