import React, { useState, useRef } from 'react';
import { 
  Database, 
  Shield, 
  Key, 
  Download, 
  Upload, 
  Copy, 
  Check, 
  AlertCircle, 
  FileJson,
  Lock,
  Unlock,
  ShieldCheck,
  RefreshCw,
  Info,
  Users,
  UserPlus,
  Trash2,
  Pencil,
  HardDrive,
  BarChart3
} from 'lucide-react';
import { LicenseInfo, AppUser, DatabaseStorageOverview } from '../types';
import { fetchDatabaseStats } from '../api';
import { 
  generateLicenseKey, 
  validateLicenseKey, 
  testKeys, 
  getDaysRemaining,
  calculateExpiryDate
} from '../licenseUtils';

interface SystemSettingsProps {
  licenseInfo: LicenseInfo;
  onActivateLicense: (key: string) => { success: boolean; message: string };
  onExportBackup: () => void;
  onExportSqlBackup?: () => void;
  onImportBackup: (content: string, isSql?: boolean) => Promise<{ success: boolean; error?: string }> | { success: boolean; error?: string };
  currentUser: AppUser | null;
  users: AppUser[];
  onAddUser: (
    username: string, 
    fullName: string, 
    role: 'Admin' | 'Personel', 
    passwordRaw: string, 
    licenseExpiresAt?: string,
    storageQuotaMB?: number
  ) => { success: boolean; error?: string };
  onDeleteUser: (userId: string) => void;
  onEditUser: (
    userId: string, 
    updatedFields: { 
      fullName: string; 
      role?: 'Admin' | 'Personel'; 
      password?: string; 
      licenseExpiresAt?: string;
      storageQuotaMB?: number;
    }
  ) => { success: boolean };
  // Stats to display
  stats: {
    studentsCount: number;
    roomsCount: number;
    paymentsCount: number;
    issuesCount: number;
    logsCount: number;
    mealLogsCount: number;
  };
}

export default function SystemSettings({
  licenseInfo,
  onActivateLicense,
  onExportBackup,
  onExportSqlBackup,
  onImportBackup,
  currentUser,
  users,
  onAddUser,
  onDeleteUser,
  onEditUser,
  stats
}: SystemSettingsProps) {
  const [activationKey, setActivationKey] = useState('');
  const [activationResult, setActivationResult] = useState<{ success: boolean; message: string } | null>(null);
  
  // User Management States
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newFullName, setNewFullName] = useState('');
  const [newRole, setNewRole] = useState<'Admin' | 'Personel'>('Personel');
  const [newPassword, setNewPassword] = useState('');
  const [addUserFeedback, setAddUserFeedback] = useState<{ success: boolean; message: string } | null>(null);

  // Deletion Confirmation States
  const [userToDeleteId, setUserToDeleteId] = useState<string | null>(null);
  const [userToDeleteName, setUserToDeleteName] = useState<string>('');

  // Editing User States
  const [showEditUserModal, setShowEditUserModal] = useState(false);
  const [userToEdit, setUserToEdit] = useState<AppUser | null>(null);
  const [editFullName, setEditFullName] = useState('');
  const [editRole, setEditRole] = useState<'Admin' | 'Personel'>('Personel');
  const [editPassword, setEditPassword] = useState('');
  const [editUserLicenseExpiresAt, setEditUserLicenseExpiresAt] = useState('');
  const [editUserQuotaMB, setEditUserQuotaMB] = useState<number>(50);
  const [editUserFeedback, setEditUserFeedback] = useState<{ success: boolean; message: string } | null>(null);

  // New User License & Quota state
  const [newUserLicenseMonths, setNewUserLicenseMonths] = useState<number>(12);
  const [newUserQuotaMB, setNewUserQuotaMB] = useState<number>(50);

  // DB Storage Statistics State
  const [dbStorage, setDbStorage] = useState<DatabaseStorageOverview | null>(null);
  const [isLoadingDbStats, setIsLoadingDbStats] = useState(false);

  // SQL Text Preview / Copy Modal State
  const [showSqlTextModal, setShowSqlTextModal] = useState(false);
  const [sqlTextContent, setSqlTextContent] = useState('');
  const [isFetchingSqlText, setIsFetchingSqlText] = useState(false);
  const [sqlCopySuccess, setSqlCopySuccess] = useState(false);

  const sqlDownloadUrl = `/api/export-sql?userId=${encodeURIComponent(currentUser?.id || '')}&role=${encodeURIComponent(currentUser?.role || '')}`;
  const jsonDownloadUrl = `/api/export-json?userId=${encodeURIComponent(currentUser?.id || '')}&role=${encodeURIComponent(currentUser?.role || '')}`;

  const handleFetchSqlText = async () => {
    setIsFetchingSqlText(true);
    try {
      const res = await fetch(sqlDownloadUrl);
      const text = await res.text();
      setSqlTextContent(text);
      setShowSqlTextModal(true);
    } catch (err) {
      alert("SQL metni alınırken hata oluştu: " + (err as Error).message);
    } finally {
      setIsFetchingSqlText(false);
    }
  };

  const handleCopySqlText = () => {
    navigator.clipboard.writeText(sqlTextContent);
    setSqlCopySuccess(true);
    setTimeout(() => setSqlCopySuccess(false), 2500);
  };

  React.useEffect(() => {
    setIsLoadingDbStats(true);
    fetchDatabaseStats()
      .then(data => setDbStorage(data))
      .catch(err => console.error("Database stats error:", err))
      .finally(() => setIsLoadingDbStats(false));
  }, [users]);

  const handleAddUserSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAddUserFeedback(null);
    if (!newUsername.trim() || !newFullName.trim() || !newPassword.trim()) {
      setAddUserFeedback({ success: false, message: 'Lütfen tüm alanları doldurunuz.' });
      return;
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const computedExpiry = calculateExpiryDate(todayStr, newUserLicenseMonths);

    const res = onAddUser(
      newUsername, 
      newFullName, 
      newRole, 
      newPassword, 
      computedExpiry, 
      newRole === 'Admin' ? 0 : newUserQuotaMB
    );
    if (res.success) {
      setAddUserFeedback({ success: true, message: 'Kullanıcı başarıyla oluşturuldu.' });
      setNewUsername('');
      setNewFullName('');
      setNewPassword('');
      setNewRole('Personel');
      setNewUserLicenseMonths(12);
      setNewUserQuotaMB(50);
      setTimeout(() => {
        setShowAddUserModal(false);
        setAddUserFeedback(null);
      }, 2000);
    } else {
      setAddUserFeedback({ success: false, message: res.error || 'Hata oluştu.' });
    }
  };

  const handleEditUserSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setEditUserFeedback(null);
    if (!userToEdit) return;
    if (!editFullName.trim()) {
      setEditUserFeedback({ success: false, message: 'Lütfen ad soyad alanını doldurunuz.' });
      return;
    }

    const fieldsToUpdate: { fullName: string; role?: 'Admin' | 'Personel'; password?: string; licenseExpiresAt?: string; storageQuotaMB?: number } = {
      fullName: editFullName.trim(),
      licenseExpiresAt: editUserLicenseExpiresAt,
      storageQuotaMB: editRole === 'Admin' ? 0 : editUserQuotaMB
    };

    if (currentUser?.id !== userToEdit.id) {
      fieldsToUpdate.role = editRole;
    }

    if (editPassword.trim()) {
      fieldsToUpdate.password = editPassword.trim();
    }

    const res = onEditUser(userToEdit.id, fieldsToUpdate);
    if (res.success) {
      setEditUserFeedback({ success: true, message: 'Kullanıcı bilgileri başarıyla güncellendi.' });
      setEditPassword('');
      setTimeout(() => {
        setShowEditUserModal(false);
        setUserToEdit(null);
        setEditUserFeedback(null);
      }, 1500);
    } else {
      setEditUserFeedback({ success: false, message: 'Güncelleme sırasında bir hata oluştu.' });
    }
  };

  
  // License Generator States (Polimersoft Owner Panel)
  const [selectedGenType, setSelectedGenType] = useState<'1-Ay' | '3-Ay' | '6-Ay' | '1-Yıl'>('1-Ay');
  const [generatedKey, setGeneratedKey] = useState('');
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedTestKey, setCopiedTestKey] = useState<string | null>(null);

  // Backup Import States
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importStatus, setImportStatus] = useState<{ success: boolean; message: string } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Handlers
  const handleActivate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activationKey.trim()) return;
    const result = onActivateLicense(activationKey);
    setActivationResult(result);
    if (result.success) {
      setActivationKey('');
    }
    // Auto clear feedback after 5 seconds
    setTimeout(() => setActivationResult(null), 5000);
  };

  const handleGenerateKey = () => {
    const key = generateLicenseKey(selectedGenType);
    setGeneratedKey(key);
    setCopiedKey(false);
  };

  const handleCopyKey = (keyToCopy: string, isTestKey: boolean = false, keyName: string = '') => {
    navigator.clipboard.writeText(keyToCopy);
    if (isTestKey) {
      setCopiedTestKey(keyName);
      setTimeout(() => setCopiedTestKey(null), 2000);
    } else {
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 2000);
    }
  };

  // Drag & drop file handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processBackupFile(file);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processBackupFile(file);
    }
  };

  const processBackupFile = (file: File) => {
    const isSql = file.name.toLowerCase().endsWith('.sql');
    const isJson = file.type === 'application/json' || file.name.toLowerCase().endsWith('.json');

    if (!isSql && !isJson) {
      setImportStatus({ success: false, message: 'Lütfen geçerli bir MSSQL (.sql) veya JSON (.json) uzantılı yedek dosyası seçiniz.' });
      return;
    }

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target?.result as string;
        const result = await onImportBackup(text, isSql);
        if (result.success) {
          setImportStatus({ 
            success: true, 
            message: `Veritabanı yedek dosyası (${isSql ? 'MSSQL .sql' : 'JSON'}) başarıyla yüklendi! Tüm verileriniz güncellendi.` 
          });
          if (fileInputRef.current) fileInputRef.current.value = '';
        } else {
          setImportStatus({ 
            success: false, 
            message: `Yedek yükleme başarısız: ${result.error || 'Dosya yapısı geçersiz.'}` 
          });
        }
      } catch (err) {
        setImportStatus({ success: false, message: 'Yedek dosyası okunurken hata oluştu. Dosya bozuk olabilir.' });
      }
    };
    reader.readAsText(file);
  };

  // Calculate days remaining
  const daysRemaining = getDaysRemaining(licenseInfo.expiresAt);
  const isExpired = daysRemaining <= 0;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-sans font-bold text-slate-900 tracking-tight">Sistem, Lisans & Yedekleme Yönetimi</h2>
        <p className="text-sm text-slate-500">Apart otomasyonu veri güvenliği, yedek indirme, veri geri yükleme ve lisanslama sihirbazı.</p>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left column: License Information */}
        <div className={`${currentUser?.role === 'Admin' ? 'lg:col-span-2' : 'lg:col-span-3'} space-y-6`}>
          
          {/* Active License Status Card */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className={`px-6 py-5 flex items-center justify-between border-b ${
              isExpired 
                ? 'bg-rose-50/50 border-rose-100' 
                : 'bg-emerald-50/50 border-emerald-100'
            }`}>
              <div className="flex items-center space-x-3">
                <div className={`p-2 rounded-xl ${
                  isExpired ? 'bg-rose-100 text-rose-600' : 'bg-emerald-100 text-emerald-600'
                }`}>
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-sans font-bold text-slate-900">Mevcut Lisans Bilgileri</h3>
                  <p className="text-xs text-slate-500">Yazılım lisans detayları ve kullanım süresi.</p>
                </div>
              </div>
              <div>
                <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                  currentUser?.role === 'Admin'
                    ? 'bg-emerald-100 text-emerald-700'
                    : isExpired 
                      ? 'bg-rose-100 text-rose-700' 
                      : 'bg-emerald-100 text-emerald-700'
                }`}>
                  {currentUser?.role === 'Admin' ? 'SINIRSIZ LİSANS' : (isExpired ? 'SÜRESİ DOLDU' : 'AKTİF LİSANS')}
                </span>
              </div>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                  <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider block">Lisans Türü</span>
                  <span className="text-lg font-bold text-slate-800 mt-1 block">
                    {currentUser?.role === 'Admin' ? 'Sınırsız Admin Lisansı' : `${licenseInfo.type} Lisansı`}
                  </span>
                </div>
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                  <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider block">Kalan Süre</span>
                  <span className={`text-lg font-bold mt-1 block ${
                    currentUser?.role === 'Admin' ? 'text-emerald-600' : (isExpired ? 'text-rose-600' : 'text-emerald-600')
                  }`}>
                    {currentUser?.role === 'Admin' ? 'Sınırsız' : (isExpired ? '0 Gün' : `${daysRemaining} Gün Kaldı`)}
                  </span>
                </div>
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                  <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider block">Bitiş Tarihi</span>
                  <span className="text-lg font-bold text-slate-800 mt-1 block font-mono text-sm">
                    {currentUser?.role === 'Admin' ? 'Süresiz' : licenseInfo.expiresAt}
                  </span>
                </div>
              </div>

              {/* License key display */}
              <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl border border-slate-200/60 font-mono text-xs text-slate-600">
                <div className="flex items-center space-x-2 truncate">
                  <Key className="h-4 w-4 text-slate-400 shrink-0" />
                  <span className="font-semibold text-slate-500">Aktif Anahtar:</span>
                  <span className="text-slate-800 font-bold select-all truncate">{licenseInfo.key || 'YOK'}</span>
                </div>
                {licenseInfo.key && (
                  <button
                    onClick={() => handleCopyKey(licenseInfo.key, true, 'active')}
                    className="p-1 hover:bg-slate-200 text-slate-400 hover:text-slate-600 rounded transition-colors"
                    title="Kopyala"
                  >
                    {copiedTestKey === 'active' ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                  </button>
                )}
              </div>

              {/* License Activation Form */}
              <form onSubmit={handleActivate} className="space-y-3 pt-4 border-t border-slate-100">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">Yeni Lisans Anahtarı Aktifleştir</label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Key className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      required
                      placeholder="Örn: POLI-1YIL-XXXXX-XX"
                      value={activationKey}
                      onChange={(e) => setActivationKey(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 font-bold tracking-wider"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold text-sm transition-all shadow-sm cursor-pointer whitespace-nowrap"
                  >
                    Lisansı Aktifleştir
                  </button>
                </div>

                {activationResult && (
                  <div className={`p-3 rounded-xl border text-xs font-medium flex items-center space-x-2 ${
                    activationResult.success 
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-100' 
                      : 'bg-rose-50 text-rose-800 border-rose-100'
                  }`}>
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{activationResult.message}</span>
                  </div>
                )}
              </form>
            </div>
          </div>

          {/* Database Backup & Restore section */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center space-x-3 bg-slate-50/50">
              <div className="p-2 bg-indigo-100 text-indigo-600 rounded-xl">
                <Database className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-sans font-bold text-slate-900">Veritabanı Yedekleme & Geri Yükleme</h3>
                <p className="text-xs text-slate-500">Tarayıcı önbelleği temizlendiğinde veri kaybını önlemek için yedekleme yapın.</p>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Database Stats */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Mevcut Veritabanı Boyutu & İstatistikleri</span>
                  {dbStorage && (
                    <span className="px-3 py-1 bg-indigo-50 text-indigo-700 font-mono text-xs font-bold rounded-full border border-indigo-100 flex items-center space-x-1.5">
                      <HardDrive className="h-3.5 w-3.5 text-indigo-600" />
                      <span>Toplam Veritabanı Boyutu: {dbStorage.totalSizeMB} MB ({dbStorage.totalSizeKB} KB)</span>
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-center">
                    <span className="text-xs text-slate-400 block font-medium">Üye</span>
                    <span className="text-lg font-bold text-slate-800 mt-0.5 block">{stats.studentsCount}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-center">
                    <span className="text-xs text-slate-400 block font-medium">Oda</span>
                    <span className="text-lg font-bold text-slate-800 mt-0.5 block">{stats.roomsCount}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-center">
                    <span className="text-xs text-slate-400 block font-medium">Ödeme</span>
                    <span className="text-lg font-bold text-slate-800 mt-0.5 block">{stats.paymentsCount}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-center">
                    <span className="text-xs text-slate-400 block font-medium">Arıza</span>
                    <span className="text-lg font-bold text-slate-800 mt-0.5 block">{stats.issuesCount}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-center col-span-2 sm:col-span-1">
                    <span className="text-xs text-slate-400 block font-medium">Kayıt/Günlük</span>
                    <span className="text-lg font-bold text-slate-800 mt-0.5 block">{stats.logsCount + stats.mealLogsCount}</span>
                  </div>
                </div>

                {/* Table Storage Breakdown Chips */}
                {dbStorage && dbStorage.tables && dbStorage.tables.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-slate-100">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Tablo Tablosu Depolama Dağılımı</span>
                    <div className="flex flex-wrap gap-2">
                      {dbStorage.tables.map((t) => (
                        <div key={t.tableName} className="px-2.5 py-1 bg-slate-50 border border-slate-100 rounded-lg text-xs flex items-center space-x-1.5">
                          <span className="font-semibold text-slate-700">{t.tableName}:</span>
                          <span className="text-slate-500 font-mono text-[11px]">{t.rowCount} Kayıt</span>
                          <span className="text-indigo-600 font-bold text-[11px]">({t.sizeKB} KB)</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                {/* Download Backup */}
                <div className="border border-slate-200/80 p-5 rounded-2xl space-y-3 hover:border-indigo-200 transition-all bg-gradient-to-br from-white to-slate-50/50">
                  <div className="flex items-center space-x-2.5">
                    <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                      <Download className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-800 text-sm">Veritabanını İndir</h4>
                      <p className="text-[11px] text-slate-400">Verilerinizi MSSQL (.sql) veya JSON (.json) formatında yedekleyin.</p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {currentUser?.role === 'Admin' 
                      ? 'Sistemdeki tüm odalar, öğrenciler, yemek listeleri, ödemeler ve kayıtlar Microsoft SQL Server uyumlu .sql betiği veya .json dosyası olarak indirilir.' 
                      : 'Kullanıcı yetkileriniz kapsamında yalnızca kendi kullanıcı hesabınıza ait veriler yedeklenecektir.'}
                  </p>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <a
                      href={sqlDownloadUrl}
                      download={`polimersoft_mssql_yedek_${new Date().toISOString().slice(0, 10)}.sql`}
                      className="py-2 px-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl transition-all shadow-sm cursor-pointer flex items-center justify-center space-x-1.5 no-underline"
                    >
                      <Database className="h-4 w-4" />
                      <span>MSSQL Yedeği (.sql)</span>
                    </a>
                    <a
                      href={jsonDownloadUrl}
                      download={`polimersoft_yedek_${new Date().toISOString().slice(0, 10)}.json`}
                      className="py-2 px-3 bg-slate-700 hover:bg-slate-800 text-white font-semibold text-xs rounded-xl transition-all shadow-sm cursor-pointer flex items-center justify-center space-x-1.5 no-underline"
                    >
                      <FileJson className="h-4 w-4" />
                      <span>JSON Yedeği (.json)</span>
                    </a>
                  </div>

                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={handleFetchSqlText}
                      disabled={isFetchingSqlText}
                      className="w-full py-1.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium text-[11px] rounded-lg transition-all flex items-center justify-center space-x-1.5 border border-slate-200 cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5 text-slate-500" />
                      <span>{isFetchingSqlText ? 'Hazırlanıyor...' : 'Alternatif: SQL Kodunu Göster / Panoya Kopyala'}</span>
                    </button>
                  </div>
                </div>

                {/* Upload/Restore Backup */}
                <div className="border border-slate-200/80 p-5 rounded-2xl space-y-3 hover:border-indigo-200 transition-all bg-gradient-to-br from-white to-slate-50/50">
                  <div className="flex items-center space-x-2.5">
                    <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                      <Upload className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-800 text-sm">Veritabanını Geri Yükle</h4>
                      <p className="text-[11px] text-slate-400">MSSQL (.sql) veya JSON (.json) yedek dosyasını yükleyin.</p>
                    </div>
                  </div>

                  {/* Drag-and-Drop Area */}
                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`border border-dashed rounded-xl p-3 text-center cursor-pointer transition-all ${
                      isDragging 
                        ? 'border-indigo-500 bg-indigo-50/30' 
                        : 'border-slate-300 hover:border-indigo-400 bg-slate-50/30'
                    }`}
                  >
                    <span className="text-[11px] text-slate-500 font-medium block">
                      <strong className="text-indigo-600 font-semibold">.sql</strong> veya <strong className="text-indigo-600 font-semibold">.json</strong> dosyasını buraya sürükleyin veya <strong>tıklayıp seçin</strong>
                    </span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".sql,.json"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </div>

                  {importStatus && (
                    <div className={`p-2.5 rounded-lg border text-[11px] font-semibold flex items-center space-x-1.5 ${
                      importStatus.success 
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-100' 
                        : 'bg-rose-50 text-rose-800 border-rose-100'
                    }`}>
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span className="flex-1 leading-normal">{importStatus.message}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Kullanıcı ve Personel Yönetimi Kartı */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-indigo-100 text-indigo-600 rounded-xl">
                  <Users className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-sans font-bold text-slate-900">Kullanıcı ve Personel Yönetimi</h3>
                  <p className="text-xs text-slate-500">Sistem giriş yetkilendirmesi, şifre ve rol yönetimi.</p>
                </div>
              </div>
              {currentUser?.role === 'Admin' && (
                <button
                  onClick={() => setShowAddUserModal(true)}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs transition-all shadow-sm flex items-center space-x-1.5 cursor-pointer"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>Yeni Kullanıcı Ekle</span>
                </button>
              )}
            </div>

            <div className="p-6">
              {currentUser?.role === 'Admin' ? (
                <div className="space-y-4">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-100 text-slate-400 text-xs font-bold uppercase tracking-wider">
                          <th className="pb-3 font-semibold">Kullanıcı Adı</th>
                          <th className="pb-3 font-semibold">Ad Soyad</th>
                          <th className="pb-3 font-semibold">Yetki Rolü</th>
                          <th className="pb-3 font-semibold">Veritabanı Kullanımı</th>
                          <th className="pb-3 font-semibold">Kota Limiti</th>
                          <th className="pb-3 font-semibold">Kalan Lisans Süresi</th>
                          <th className="pb-3 font-semibold text-right">İşlem</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50 text-sm text-slate-700">
                        {users.map((u) => {
                          const uStat = dbStorage?.userStats?.find(s => s.userId === u.id || s.username?.toLowerCase() === u.username?.toLowerCase());
                          const usedMB = uStat ? uStat.usedMB : 0.05;
                          const usedKB = uStat ? uStat.usedKB : 52;
                          const quotaMB = u.storageQuotaMB || 0;
                          const pct = quotaMB > 0 ? Math.min(100, Math.round((usedMB / quotaMB) * 100)) : 0;

                          return (
                          <tr key={u.id} className="hover:bg-slate-50/50 transition-colors">
                            <td className="py-3.5 font-mono text-xs font-bold text-slate-600">{u.username}</td>
                            <td className="py-3.5 font-medium text-slate-900">{u.fullName}</td>
                            <td className="py-3.5">
                              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                u.role === 'Admin' 
                                  ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' 
                                  : 'bg-slate-100 text-slate-700'
                              }`}>
                                {u.role}
                              </span>
                            </td>
                            <td className="py-3.5 font-medium">
                              <div className="flex items-center space-x-1.5">
                                <HardDrive className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                <span className="text-xs font-bold text-slate-800">{usedMB} MB</span>
                                <span className="text-[10px] text-slate-400 font-mono">({usedKB} KB)</span>
                              </div>
                            </td>
                            <td className="py-3.5 font-medium">
                              {u.role === 'Admin' || quotaMB === 0 ? (
                                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-100">
                                  Sınırsız (Unlimited)
                                </span>
                              ) : (
                                <div className="space-y-1">
                                  <div className="flex items-center space-x-1">
                                    <span className="text-xs font-bold text-slate-800">{quotaMB} MB</span>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <div className="w-16 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                                      <div 
                                        className={`h-full transition-all ${pct >= 90 ? 'bg-rose-500' : pct >= 70 ? 'bg-amber-500' : 'bg-emerald-500'}`} 
                                        style={{ width: `${Math.min(100, Math.max(8, pct))}%` }} 
                                      />
                                    </div>
                                    <span className={`text-[10px] font-bold ${pct >= 90 ? 'text-rose-600' : pct >= 70 ? 'text-amber-600' : 'text-emerald-600'}`}>
                                      %{pct}
                                    </span>
                                  </div>
                                </div>
                              )}
                            </td>
                            <td className="py-3.5 font-medium">
                              {u.role === 'Admin' ? (
                                <span className="text-xs text-slate-400 font-medium">Sınırsız / Süresiz</span>
                              ) : (
                                (() => {
                                  const remainingDays = u.licenseExpiresAt ? getDaysRemaining(u.licenseExpiresAt) : 0;
                                  if (remainingDays <= 0) {
                                    return (
                                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-100 inline-flex items-center">
                                        Süresi Doldu ({u.licenseExpiresAt || 'Belirtilmedi'})
                                      </span>
                                    );
                                  }
                                  return (
                                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold inline-flex items-center ${
                                      remainingDays <= 15 
                                        ? 'bg-amber-50 text-amber-700 border border-amber-100' 
                                        : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                                    }`}>
                                      {remainingDays} Gün Kaldı ({u.licenseExpiresAt})
                                    </span>
                                  );
                                })()
                              )}
                            </td>
                            <td className="py-3.5 text-right">
                              <div className="flex items-center justify-end space-x-1.5">
                                <button
                                  onClick={() => {
                                    setUserToEdit(u);
                                    setEditFullName(u.fullName);
                                    setEditRole(u.role);
                                    setEditPassword('');
                                    setEditUserLicenseExpiresAt(u.licenseExpiresAt || '');
                                    setEditUserQuotaMB(u.storageQuotaMB || 50);
                                    setShowEditUserModal(true);
                                  }}
                                  className="p-1.5 hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 rounded-lg transition-colors border border-transparent hover:border-indigo-100 cursor-pointer"
                                  title="Kullanıcıyı/Şifreyi Düzenle"
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>

                                {currentUser?.id !== u.id && (
                                  <button
                                    onClick={() => {
                                      setUserToDeleteId(u.id);
                                      setUserToDeleteName(u.fullName);
                                    }}
                                    className="p-1.5 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition-colors border border-transparent hover:border-rose-100 cursor-pointer"
                                    title="Kullanıcıyı Sil"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl flex items-start space-x-3 text-amber-800">
                  <AlertCircle className="h-5 w-5 shrink-0 mt-0.5 text-amber-600" />
                  <div className="space-y-1 text-xs">
                    <p className="font-bold">Kullanıcı Yönetimi Kısıtlı</p>
                    <p className="leading-relaxed">
                      Sistem kullanıcılarını listeleme, ekleme ve silme yetkisi yalnızca <strong>Admin (Yönetici)</strong> rolüne aittir. 
                      Şu anki yetkiniz: <strong className="uppercase">{currentUser?.role}</strong>
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {currentUser?.role === 'Admin' && (
          <div className="space-y-6">
            {/* Polimersoft Licensing Panel */}
            <div className="bg-slate-900 text-white rounded-2xl border border-slate-800 shadow-lg overflow-hidden">
              <div className="px-6 py-5 border-b border-slate-800 bg-slate-950/50 flex items-center space-x-3">
                <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-xl border border-indigo-500/20">
                  <Lock className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-sans font-bold text-white">Polimersoft Panel</h3>
                  <p className="text-[10px] text-slate-400">Lisans Anahtarı Üretim ve Dağıtım Sihirbazı</p>
                </div>
              </div>

              <div className="p-6 space-y-5 text-sm">
                <p className="text-xs text-slate-300 leading-relaxed">
                  Yazılımın sahibi olarak müşterilerinize vereceğiniz lisans kodlarını bu panelden saniyeler içinde üretebilirsiniz.
                </p>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Lisans Süresi Seçin</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['1-Ay', '3-Ay', '6-Ay', '1-Yıl'] as const).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setSelectedGenType(type)}
                        className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                          selectedGenType === type
                            ? 'bg-indigo-600 border-indigo-500 text-white shadow-md shadow-indigo-600/20'
                            : 'bg-slate-800/50 border-slate-700/60 text-slate-300 hover:bg-slate-800 hover:text-white'
                        }`}
                      >
                        {type} Lisans
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={handleGenerateKey}
                  className="w-full py-2.5 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white rounded-xl font-semibold text-xs transition-all shadow-md shadow-indigo-500/10 cursor-pointer flex items-center justify-center space-x-1.5"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>Lisans Anahtarı Oluştur</span>
                </button>

                {generatedKey && (
                  <div className="space-y-2 pt-3 border-t border-slate-800">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Üretilen Anahtar</label>
                    <div className="flex items-center justify-between p-3 bg-slate-950/80 border border-slate-800 rounded-xl font-mono text-xs text-indigo-300 select-all font-bold tracking-wider">
                      <span className="truncate mr-2">{generatedKey}</span>
                      <button
                        onClick={() => handleCopyKey(generatedKey)}
                        className="p-1 hover:bg-slate-800 text-slate-400 hover:text-indigo-400 rounded transition-colors shrink-0"
                        title="Anahtarı Kopyala"
                      >
                        {copiedKey ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                      </button>
                    </div>
                    {copiedKey && (
                      <span className="text-[10px] text-emerald-400 font-semibold block text-center">Anahtar kopyalandı! Müşterinize gönderebilirsiniz.</span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Tester Helper Box */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
              <div className="flex items-start space-x-2.5">
                <div className="p-1.5 bg-amber-50 text-amber-600 rounded-lg mt-0.5">
                  <Info className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-800 text-sm">Hızlı Deneme Anahtarları</h4>
                  <p className="text-xs text-slate-500 leading-normal mt-0.5">Test edebilmeniz için hazır lisans anahtarları:</p>
                </div>
              </div>

              <div className="space-y-2.5 text-xs font-mono">
                <div className="flex items-center justify-between p-2 bg-slate-50 rounded-lg border border-slate-100">
                  <div className="flex flex-col">
                    <span className="text-[9px] text-slate-400 font-sans font-bold">1 Aylık Test Anahtarı</span>
                    <span className="text-slate-800 font-bold select-all tracking-wider mt-0.5">{testKeys.oneMonth}</span>
                  </div>
                  <button
                    onClick={() => handleCopyKey(testKeys.oneMonth, true, 'oneMonth')}
                    className="p-1 hover:bg-slate-200 text-slate-400 hover:text-slate-700 rounded transition-colors"
                  >
                    {copiedTestKey === 'oneMonth' ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                </div>

                <div className="flex items-center justify-between p-2 bg-slate-50 rounded-lg border border-slate-100">
                  <div className="flex flex-col">
                    <span className="text-[9px] text-slate-400 font-sans font-bold">3 Aylık Test Anahtarı</span>
                    <span className="text-slate-800 font-bold select-all tracking-wider mt-0.5">{testKeys.threeMonths}</span>
                  </div>
                  <button
                    onClick={() => handleCopyKey(testKeys.threeMonths, true, 'threeMonths')}
                    className="p-1 hover:bg-slate-200 text-slate-400 hover:text-slate-700 rounded transition-colors"
                  >
                    {copiedTestKey === 'threeMonths' ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                </div>

                <div className="flex items-center justify-between p-2 bg-slate-50 rounded-lg border border-slate-100">
                  <div className="flex flex-col">
                    <span className="text-[9px] text-slate-400 font-sans font-bold">6 Aylık Test Anahtarı</span>
                    <span className="text-slate-800 font-bold select-all tracking-wider mt-0.5">{testKeys.sixMonths}</span>
                  </div>
                  <button
                    onClick={() => handleCopyKey(testKeys.sixMonths, true, 'sixMonths')}
                    className="p-1 hover:bg-slate-200 text-slate-400 hover:text-slate-700 rounded transition-colors"
                  >
                    {copiedTestKey === 'sixMonths' ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                </div>

                <div className="flex items-center justify-between p-2 bg-slate-50 rounded-lg border border-slate-100">
                  <div className="flex flex-col">
                    <span className="text-[9px] text-slate-400 font-sans font-bold">1 Yıllık Test Anahtarı</span>
                    <span className="text-slate-800 font-bold select-all tracking-wider mt-0.5">{testKeys.oneYear}</span>
                  </div>
                  <button
                    onClick={() => handleCopyKey(testKeys.oneYear, true, 'oneYear')}
                    className="p-1 hover:bg-slate-200 text-slate-400 hover:text-slate-700 rounded transition-colors"
                  >
                    {copiedTestKey === 'oneYear' ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Yeni Kullanıcı Ekle Modal */}
      {showAddUserModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl max-w-md w-full overflow-hidden flex flex-col">
            {/* Header */}
            <div className="px-6 py-5 bg-indigo-50 border-b border-indigo-100 flex items-center space-x-3">
              <div className="p-2 bg-indigo-100 text-indigo-600 rounded-xl shrink-0">
                <UserPlus className="h-6 w-6" />
              </div>
              <div className="flex-1">
                <h3 className="font-sans font-bold text-slate-900 text-lg">Yeni Kullanıcı Ekle</h3>
                <p className="text-xs text-slate-500 mt-0.5">Sisteme yeni yönetici veya personel kaydı yapın.</p>
              </div>
            </div>

            {/* Form Body */}
            <form onSubmit={handleAddUserSubmit} className="flex-1 flex flex-col">
              <div className="p-6 space-y-4 text-sm">
                
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Kullanıcı Adı</label>
                  <input
                    type="text"
                    required
                    placeholder="Örn: ahmet_personel"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value.toLowerCase().replace(/\s+/g, ''))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Ad Soyad</label>
                  <input
                    type="text"
                    required
                    placeholder="Örn: Ahmet Yılmaz"
                    value={newFullName}
                    onChange={(e) => setNewFullName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Giriş Şifresi</label>
                  <input
                    type="password"
                    required
                    placeholder="En az 3 karakter giriniz"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Kullanıcı Rolü</label>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as 'Admin' | 'Personel')}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="Personel">Personel (Kısıtlı Yetki)</option>
                    <option value="Admin">Admin (Tam Yetki)</option>
                  </select>
                </div>

                {newRole === 'Personel' ? (
                  <>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Apart Hesabı Lisans Süresi</label>
                      <select
                        value={newUserLicenseMonths}
                        onChange={(e) => setNewUserLicenseMonths(Number(e.target.value))}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="1">1 Ay</option>
                        <option value="3">3 Ay</option>
                        <option value="6">6 Ay</option>
                        <option value="12">1 Yıl</option>
                        <option value="24">2 Yıl</option>
                        <option value="36">3 Yıl</option>
                        <option value="60">5 Yıl</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Veritabanı Kota Limiti (MB)</label>
                      <select
                        value={newUserQuotaMB}
                        onChange={(e) => setNewUserQuotaMB(Number(e.target.value))}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="10">10 MB (Kısıtlı Kota)</option>
                        <option value="25">25 MB</option>
                        <option value="50">50 MB (Standart)</option>
                        <option value="100">100 MB</option>
                        <option value="250">250 MB</option>
                        <option value="500">500 MB</option>
                        <option value="1000">1000 MB (1 GB)</option>
                        <option value="0">0 (Sınırsız / Limit Yok)</option>
                      </select>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Apart Hesabı Lisans Süresi</label>
                      <input
                        type="text"
                        disabled
                        value="Sınırsız / Süresiz"
                        className="w-full bg-slate-100 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-400 font-bold cursor-not-allowed outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Veritabanı Kota Limiti (MB)</label>
                      <input
                        type="text"
                        disabled
                        value="Sınırsız (Admin)"
                        className="w-full bg-slate-100 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-400 font-bold cursor-not-allowed outline-none"
                      />
                    </div>
                  </>
                )}

                {addUserFeedback && (
                  <div className={`p-3 rounded-xl border text-xs font-medium flex items-center space-x-2 ${
                    addUserFeedback.success 
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-100' 
                      : 'bg-rose-50 text-rose-800 border-rose-100'
                  }`}>
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{addUserFeedback.message}</span>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddUserModal(false);
                    setAddUserFeedback(null);
                  }}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 font-medium text-sm transition-all cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium text-sm transition-all shadow-sm cursor-pointer"
                >
                  Kullanıcıyı Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Kullanıcı Silme Onay Modali */}
      {userToDeleteId !== null && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl max-w-sm w-full overflow-hidden flex flex-col p-6 space-y-4">
            <div className="flex items-center space-x-3 text-rose-600">
              <div className="p-2 bg-rose-50 rounded-xl">
                <Trash2 className="h-6 w-6" />
              </div>
              <h3 className="font-sans font-bold text-slate-900 text-lg">Kullanıcıyı Sil</h3>
            </div>
            
            <p className="text-sm text-slate-600 leading-relaxed">
              <strong>{userToDeleteName}</strong> isimli kullanıcıyı silmek istediğinize emin misiniz?<br />
              <span className="text-rose-600 font-bold mt-2 block">Kayıt Kalıcı Olarak Silinsin mi?</span>
            </p>

            <div className="flex items-center justify-end space-x-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setUserToDeleteId(null);
                  setUserToDeleteName('');
                }}
                className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 font-medium text-xs transition-all cursor-pointer"
              >
                İptal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteUser(userToDeleteId);
                  setUserToDeleteId(null);
                  setUserToDeleteName('');
                }}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold text-xs transition-all shadow-sm cursor-pointer"
              >
                Evet, Sil
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Kullanıcı Düzenleme Modali */}
      {showEditUserModal && userToEdit && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl max-w-md w-full overflow-hidden flex flex-col">
            {/* Header */}
            <div className="px-6 py-5 bg-indigo-50 border-b border-indigo-100 flex items-center space-x-3">
              <div className="p-2 bg-indigo-100 text-indigo-600 rounded-xl shrink-0">
                <Pencil className="h-6 w-6" />
              </div>
              <div className="flex-1">
                <h3 className="font-sans font-bold text-slate-900 text-lg">Kullanıcı Bilgilerini Düzenle</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {currentUser?.id === userToEdit.id ? 'Kendi şifrenizi ve bilgilerinizi güncelleyin.' : 'Seçilen kullanıcının yetki ve şifre bilgilerini güncelleyin.'}
                </p>
              </div>
            </div>

            {/* Form Body */}
            <form onSubmit={handleEditUserSubmit} className="flex-1 flex flex-col">
              <div className="p-6 space-y-4 text-sm">
                
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Kullanıcı Adı</label>
                  <input
                    type="text"
                    disabled
                    value={userToEdit.username}
                    className="w-full bg-slate-100 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-400 font-semibold cursor-not-allowed outline-none"
                  />
                  <span className="text-[10px] text-slate-400 font-medium">Kullanıcı adı değiştirilemez.</span>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Ad Soyad</label>
                  <input
                    type="text"
                    required
                    placeholder="Örn: Ahmet Yılmaz"
                    value={editFullName}
                    onChange={(e) => setEditFullName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Yeni Giriş Şifresi (İsteğe Bağlı)</label>
                  <input
                    type="password"
                    placeholder="Şifreyi değiştirmek istemiyorsanız boş bırakın"
                    value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {currentUser?.id !== userToEdit.id ? (
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Kullanıcı Rolü</label>
                    <select
                      value={editRole}
                      onChange={(e) => setEditRole(e.target.value as 'Admin' | 'Personel')}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="Personel">Personel (Kısıtlı Yetki)</option>
                      <option value="Admin">Admin (Tam Yetki)</option>
                    </select>
                  </div>
                ) : (
                  <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl text-slate-500 text-xs">
                    Kendi yetki rolünüzü değiştirerek sistem dışı kalmamanız için rolünüz sabit tutulmuştur.
                  </div>
                )}

                {editRole === 'Personel' ? (
                  <>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Lisans Bitiş Tarihi</label>
                      <input
                        type="date"
                        required={editRole === 'Personel'}
                        value={editUserLicenseExpiresAt}
                        onChange={(e) => setEditUserLicenseExpiresAt(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Veritabanı Kota Limiti (MB)</label>
                      <select
                        value={editUserQuotaMB}
                        onChange={(e) => setEditUserQuotaMB(Number(e.target.value))}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="10">10 MB (Kısıtlı Kota)</option>
                        <option value="25">25 MB</option>
                        <option value="50">50 MB (Standart)</option>
                        <option value="100">100 MB</option>
                        <option value="250">250 MB</option>
                        <option value="500">500 MB</option>
                        <option value="1000">1000 MB (1 GB)</option>
                        <option value="0">0 (Sınırsız / Limit Yok)</option>
                      </select>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Lisans Bitiş Tarihi</label>
                      <input
                        type="text"
                        disabled
                        value="Sınırsız / Süresiz"
                        className="w-full bg-slate-100 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-400 font-bold cursor-not-allowed outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Veritabanı Kota Limiti (MB)</label>
                      <input
                        type="text"
                        disabled
                        value="Sınırsız (Admin)"
                        className="w-full bg-slate-100 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-400 font-bold cursor-not-allowed outline-none"
                      />
                    </div>
                  </>
                )}

                {editUserFeedback && (
                  <div className={`p-3 rounded-xl border text-xs font-medium flex items-center space-x-2 ${
                    editUserFeedback.success 
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-100' 
                      : 'bg-rose-50 text-rose-800 border-rose-100'
                  }`}>
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{editUserFeedback.message}</span>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditUserModal(false);
                    setUserToEdit(null);
                    setEditUserFeedback(null);
                  }}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 font-medium text-sm transition-all cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium text-sm transition-all shadow-sm cursor-pointer"
                >
                  Güncelle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SQL Text View / Copy Modal */}
      {showSqlTextModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-100 max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center space-x-2">
                <Database className="h-5 w-5 text-indigo-600" />
                <h3 className="font-bold text-slate-800 text-sm">MSSQL Yedeği - SQL Kod Metni</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowSqlTextModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-200/50 cursor-pointer"
              >
                ✕
              </button>
            </div>
            
            <div className="p-4 overflow-y-auto flex-1 font-mono text-xs bg-slate-900 text-emerald-400 rounded-xl m-4 p-4 whitespace-pre-wrap select-all max-h-[50vh] border border-slate-800 shadow-inner">
              {sqlTextContent}
            </div>
            
            <div className="p-4 border-t border-slate-100 flex items-center justify-between bg-slate-50">
              <p className="text-xs text-slate-500">
                Bu kodu kopyalayıp SSMS (SQL Server Management Studio) veya metin belgesine kaydedebilirsiniz.
              </p>
              <div className="flex space-x-2">
                <button
                  type="button"
                  onClick={handleCopySqlText}
                  className="py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl flex items-center space-x-1.5 transition-all shadow-sm cursor-pointer"
                >
                  {sqlCopySuccess ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  <span>{sqlCopySuccess ? 'Kopyalandı!' : 'Tüm SQL Metnini Kopyala'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowSqlTextModal(false)}
                  className="py-2 px-4 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold text-xs rounded-xl cursor-pointer"
                >
                  Kapat
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
