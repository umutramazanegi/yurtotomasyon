import React, { useState } from 'react';
import { 
  Users, 
  Search, 
  UserPlus, 
  Edit, 
  Trash2, 
  CreditCard, 
  Mail, 
  Phone, 
  User, 
  ShieldAlert, 
  X,
  UserCheck,
  Download
} from 'lucide-react';
import { Student, Room } from '../types';

interface StudentsProps {
  students: Student[];
  rooms: Room[];
  onAddStudent: (student: Omit<Student, 'id'>) => void;
  onEditStudent: (student: Student) => void;
  onDeleteStudent: (id: string) => void;
}

export default function Students({ 
  students, 
  rooms, 
  onAddStudent, 
  onEditStudent, 
  onDeleteStudent 
}: StudentsProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [studentToDeleteId, setStudentToDeleteId] = useState<string | null>(null);
  const [studentToDeleteName, setStudentToDeleteName] = useState<string>('');

  // New Student Form States
  const [tcNo, setTcNo] = useState('');
  const [name, setName] = useState('');
  const [surname, setSurname] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [roomNumber, setRoomNumber] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [balance, setBalance] = useState('0');
  const [status, setStatus] = useState<'Aktif' | 'Pasif'>('Aktif');

  // Filter students
  const filteredStudents = students.filter(student => {
    const fullSearch = `${student.name} ${student.surname} ${student.tcNo} ${student.roomNumber}`.toLowerCase();
    return fullSearch.includes(searchTerm.toLowerCase());
  });

  // Reset form
  const resetForm = () => {
    setTcNo('');
    setName('');
    setSurname('');
    setPhone('');
    setEmail('');
    setRoomNumber('');
    setGuardianName('');
    setGuardianPhone('');
    setBalance('0');
    setStatus('Aktif');
    setEditingStudent(null);
  };

  // Submit Handler
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const studentData = {
      tcNo,
      name,
      surname,
      phone,
      email,
      roomNumber,
      guardianName,
      guardianPhone,
      balance: parseFloat(balance) || 0,
      status
    };

    if (editingStudent) {
      onEditStudent({ ...studentData, id: editingStudent.id });
    } else {
      onAddStudent(studentData);
    }
    
    resetForm();
    setShowAddModal(false);
  };

  // Trigger edit
  const handleEditClick = (student: Student) => {
    setEditingStudent(student);
    setTcNo(student.tcNo);
    setName(student.name);
    setSurname(student.surname);
    setPhone(student.phone);
    setEmail(student.email);
    setRoomNumber(student.roomNumber);
    setGuardianName(student.guardianName);
    setGuardianPhone(student.guardianPhone);
    setBalance(student.balance.toString());
    setStatus(student.status);
    setShowAddModal(true);
  };

  // Excel (CSV) Export Handler
  const handleExportToExcel = () => {
    const headers = ['TC Kimlik No', 'Adı', 'Soyadı', 'Telefon', 'E-Posta', 'Oda Numarası', 'Veli Adı', 'Veli Telefon', 'Bakiye', 'Durum'];
    const rows = filteredStudents.map(student => [
      student.tcNo,
      student.name,
      student.surname,
      student.phone,
      student.email,
      student.roomNumber,
      student.guardianName,
      student.guardianPhone,
      student.balance.toString(),
      student.status
    ]);

    // Format with semicolons for perfect Turkish Excel compatibility
    const csvContent = "\uFEFF" + [headers, ...rows].map(e => e.map(val => `"${(val || '').replace(/"/g, '""')}"`).join(";")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `apart_uye_listesi_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
        <div>
          <h2 className="text-2xl font-sans font-bold text-slate-900 tracking-tight">Üye Yönetimi</h2>
          <p className="text-sm text-slate-500">Apartta kayıtlı üyelerin detayları, oda bilgileri ve iletişim kanalları.</p>
        </div>
        
        <div className="flex items-center gap-3">
          <button
            onClick={handleExportToExcel}
            className="flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium px-4 py-2.5 rounded-xl transition-all shadow-sm cursor-pointer text-sm"
          >
            <Download className="h-4.5 w-4.5" />
            <span>Excel Olarak İndir</span>
          </button>

          <button
            onClick={() => { resetForm(); setShowAddModal(true); }}
            className="flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium px-4 py-2.5 rounded-xl transition-all shadow-sm cursor-pointer text-sm"
          >
            <UserPlus className="h-4.5 w-4.5" />
            <span>Yeni Üye Kaydet</span>
          </button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-5 w-5 text-slate-400" />
          <input
            type="text"
            placeholder="İsim, TC No, Oda numarası ile aratın..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-slate-700"
          />
        </div>
      </div>

      {/* Student List Grid/Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/75 border-b border-slate-100 text-slate-400 text-xs font-bold uppercase tracking-wider">
                <th className="px-6 py-4">Üye Bilgileri</th>
                <th className="px-6 py-4">TC Kimlik / İletişim</th>
                <th className="px-6 py-4">Oda No</th>
                <th className="px-6 py-4">Veli Bilgileri</th>
                <th className="px-6 py-4">Bakiye</th>
                <th className="px-6 py-4">Durum</th>
                <th className="px-6 py-4 text-right">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                    Üye bulunamadı.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student) => (
                  <tr key={student.id} className="hover:bg-slate-50/40 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-3">
                        <div className="h-10 w-10 bg-indigo-50 text-indigo-700 rounded-full flex items-center justify-center font-bold">
                          {student.name.charAt(0)}{student.surname.charAt(0)}
                        </div>
                        <div>
                          <div className="font-semibold text-slate-950">{student.name} {student.surname}</div>
                          <div className="text-xs text-slate-400">{student.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-0.5">
                        <div className="text-xs font-mono text-slate-600">{student.tcNo}</div>
                        <div className="text-xs text-slate-400 flex items-center">
                          <Phone className="h-3 w-3 mr-1" />
                          {student.phone}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-slate-100 text-slate-800 border border-slate-200">
                        Oda {student.roomNumber}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-0.5">
                        <div className="text-xs font-medium text-slate-700">{student.guardianName}</div>
                        <div className="text-xs text-slate-400 flex items-center">
                          <Phone className="h-3 w-3 mr-1" />
                          {student.guardianPhone}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`font-semibold ${
                        student.balance < 0 ? 'text-rose-600' : student.balance > 0 ? 'text-emerald-600' : 'text-slate-500'
                      }`}>
                        {student.balance.toLocaleString('tr-TR')} ₺
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                        student.status === 'Aktif' 
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' 
                          : 'bg-slate-50 text-slate-500 border border-slate-100'
                      }`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${student.status === 'Aktif' ? 'bg-emerald-500' : 'bg-slate-400'}`}></span>
                        <span>{student.status}</span>
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end space-x-1">
                        <button
                          onClick={() => handleEditClick(student)}
                          className="p-1.5 hover:bg-slate-100 text-slate-600 hover:text-indigo-600 rounded-lg transition-colors cursor-pointer"
                          title="Üye Bilgisini Güncelle"
                        >
                          <Edit className="h-4.5 w-4.5" />
                        </button>
                        <button
                          onClick={() => {
                            setStudentToDeleteId(student.id);
                            setStudentToDeleteName(`${student.name} ${student.surname}`);
                          }}
                          className="p-1.5 hover:bg-rose-50 text-slate-600 hover:text-rose-600 rounded-lg transition-colors cursor-pointer"
                          title="Üye Kaydını Sil"
                        >
                          <Trash2 className="h-4.5 w-4.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Student Add/Edit Modal (Light Backdrop & Clean Forms) */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-xl max-w-2xl w-full overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Users className="h-5 w-5 text-indigo-600" />
                <h3 className="font-sans font-bold text-slate-900">
                  {editingStudent ? 'Üye Bilgilerini Güncelle' : 'Yeni Üye Kaydet'}
                </h3>
              </div>
              <button
                onClick={() => { resetForm(); setShowAddModal(false); }}
                className="p-1 hover:bg-slate-200 text-slate-400 hover:text-slate-600 rounded-full transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body / Scrollable Form */}
            <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Name */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Adı</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Örn: Ahmet"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* Surname */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Soyadı</label>
                  <input
                    type="text"
                    required
                    value={surname}
                    onChange={(e) => setSurname(e.target.value)}
                    placeholder="Örn: Yılmaz"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* TC Kimlik No */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">TC Kimlik No</label>
                  <input
                    type="text"
                    required
                    pattern="\d{11}"
                    maxLength={11}
                    value={tcNo}
                    onChange={(e) => setTcNo(e.target.value.replace(/\D/g, ''))}
                    placeholder="11 Haneli TC"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                  />
                </div>

                {/* Phone */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Telefon No</label>
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0532 123 4567"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* Email */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">E-Posta</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ahmet@apart.com"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* Room */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Oda Numarası</label>
                  <select
                    value={roomNumber}
                    onChange={(e) => setRoomNumber(e.target.value)}
                    required
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Oda Seçiniz</option>
                    {rooms.map(r => {
                      const actualCount = Math.max(r.currentCount || 0, students.filter(s => s.roomNumber === r.roomNumber && s.status === 'Aktif').length);
                      return (
                        <option key={r.id} value={r.roomNumber} disabled={actualCount >= r.capacity && r.roomNumber !== editingStudent?.roomNumber}>
                          {r.block} Blok Oda {r.roomNumber} ({actualCount}/{r.capacity} Kişi) {r.status === 'Bakımda' ? '- Bakımda' : ''}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>

              {/* Veli Bilgileri Section */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-4">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Veli / Guardian İrtibat</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Veli Adı Soyadı</label>
                    <input
                      type="text"
                      required
                      value={guardianName}
                      onChange={(e) => setGuardianName(e.target.value)}
                      placeholder="Örn: Mehmet Yılmaz"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Veli Telefonu</label>
                    <input
                      type="text"
                      required
                      value={guardianPhone}
                      onChange={(e) => setGuardianPhone(e.target.value)}
                      placeholder="Örn: 0532 987 6543"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Balance */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Bakiye (₺)</label>
                  <input
                    type="number"
                    value={balance}
                    onChange={(e) => setBalance(e.target.value)}
                    placeholder="0"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">Negatif değer borç, pozitif değer alacak belirtir.</p>
                </div>

                {/* Status */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Durum</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as 'Aktif' | 'Pasif')}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Pasif">Pasif</option>
                  </select>
                </div>
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => { resetForm(); setShowAddModal(false); }}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 font-medium text-sm transition-all cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium text-sm transition-all shadow-sm cursor-pointer"
                >
                  {editingStudent ? 'Güncelle' : 'Üyeyi Kaydet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Custom Delete Confirmation Modal */}
      {studentToDeleteId && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-xl max-w-md w-full overflow-hidden flex flex-col p-6 space-y-4">
            <div className="flex items-center space-x-3 text-rose-600">
              <ShieldAlert className="h-6 w-6 shrink-0" />
              <h3 className="font-sans font-bold text-slate-900 text-lg">Kayıt Kalıcı Olarak Silinsin mi?</h3>
            </div>
            
            <p className="text-slate-600 text-sm leading-relaxed">
              <strong>{studentToDeleteName}</strong> isimli üyenin kaydını <span className="text-rose-600 font-semibold">KALICI olarak</span> silmek istediğinize emin misiniz? Bu işlem geri alınamaz ve tüm verileri silinecektir!
            </p>
            
            <div className="flex space-x-3 justify-end pt-2">
              <button
                onClick={() => {
                  setStudentToDeleteId(null);
                  setStudentToDeleteName('');
                }}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-xl text-sm transition-colors cursor-pointer"
              >
                İptal Et
              </button>
              <button
                onClick={() => {
                  onDeleteStudent(studentToDeleteId);
                  setStudentToDeleteId(null);
                  setStudentToDeleteName('');
                }}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-medium rounded-xl text-sm transition-colors cursor-pointer"
              >
                Evet, Kalıcı Olarak Sil
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
