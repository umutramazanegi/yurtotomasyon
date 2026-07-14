import React, { useState } from 'react';
import { 
  Wrench, 
  Plus, 
  CheckCircle2, 
  X, 
  MessageSquare, 
  Clock, 
  AlertCircle, 
  CheckCircle,
  HelpCircle,
  Activity,
  Trash2
} from 'lucide-react';
import { Issue, Student } from '../types';

interface IssuesProps {
  issues: Issue[];
  students: Student[];
  onAddIssue: (issue: Omit<Issue, 'id' | 'date' | 'status'>) => void;
  onUpdateIssueStatus: (id: string, status: 'Yeni' | 'İşlemde' | 'Çözüldü', comment?: string) => void;
  onDeleteIssue: (id: string) => void;
}

export default function Issues({ issues, students, onAddIssue, onUpdateIssueStatus, onDeleteIssue }: IssuesProps) {
  const [showAddIssueModal, setShowAddIssueModal] = useState(false);
  const [selectedIssueForAction, setSelectedIssueForAction] = useState<Issue | null>(null);
  const [resolutionComment, setResolutionComment] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Tümü' | 'Yeni' | 'İşlemde' | 'Çözüldü'>('Tümü');
  const [issueToDeleteId, setIssueToDeleteId] = useState<string | null>(null);

  // Form States
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Issue['category']>('Tesisat');

  const handleAddIssueSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const student = students.find(s => s.id === selectedStudentId);
    if (!student) return;

    onAddIssue({
      studentId: selectedStudentId,
      studentName: `${student.name} ${student.surname}`,
      roomNumber: student.roomNumber,
      title,
      description,
      category
    });

    // Reset Form
    setSelectedStudentId('');
    setTitle('');
    setDescription('');
    setCategory('Tesisat');
    setShowAddIssueModal(false);
  };

  const handleStatusUpdateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIssueForAction) return;

    onUpdateIssueStatus(
      selectedIssueForAction.id, 
      'Çözüldü', 
      resolutionComment || undefined
    );

    setSelectedIssueForAction(null);
    setResolutionComment('');
  };

  const filteredIssues = issues.filter(issue => {
    if (statusFilter === 'Tümü') return true;
    return issue.status === statusFilter;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
        <div>
          <h2 className="text-2xl font-sans font-bold text-slate-900 tracking-tight">Arıza Bildirim Ekranı</h2>
          <p className="text-sm text-slate-500">Öğrencilerden gelen oda arızaları, tesisat, elektrik, internet sorunlarının takibi ve onarım onayları.</p>
        </div>
        
        <button
          onClick={() => setShowAddIssueModal(true)}
          className="flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-4 py-2.5 rounded-xl transition-all shadow-sm cursor-pointer self-start md:self-auto text-sm"
        >
          <Plus className="h-4.5 w-4.5" />
          <span>Yeni Arıza Bildirimi Aç</span>
        </button>
      </div>

      {/* Filter Options */}
      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Durum Filtreleri</span>
        <div className="flex space-x-1 bg-slate-50 p-1 rounded-xl">
          {(['Tümü', 'Yeni', 'İşlemde', 'Çözüldü'] as const).map((statusVal) => (
            <button
              key={statusVal}
              onClick={() => setStatusFilter(statusVal)}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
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

      {/* Issues list (Grid) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredIssues.length === 0 ? (
          <div className="col-span-full text-center py-12 bg-white rounded-2xl border border-slate-100 shadow-sm text-slate-400">
            Filtreye uygun arıza bildirim kaydı bulunamadı.
          </div>
        ) : (
          filteredIssues.slice().reverse().map((issue) => (
            <div 
              key={issue.id} 
              className={`bg-white rounded-2xl border p-6 flex flex-col justify-between hover:shadow-md transition-all ${
                issue.status === 'Yeni' 
                  ? 'border-rose-100 bg-rose-50/5' 
                  : issue.status === 'İşlemde' 
                    ? 'border-amber-100 bg-amber-50/5' 
                    : 'border-slate-100'
              }`}
            >
              <div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                  <div className="flex items-center space-x-2.5">
                    <span className="text-xs font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg border border-slate-200">
                      Oda {issue.roomNumber}
                    </span>
                    <span className="text-xs font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-lg">
                      {issue.category}
                    </span>
                  </div>

                  {/* Status pills */}
                  <span className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${
                    issue.status === 'Yeni'
                      ? 'bg-rose-50 border-rose-100 text-rose-700'
                      : issue.status === 'İşlemde'
                        ? 'bg-amber-50 border-amber-100 text-amber-700'
                        : 'bg-emerald-50 border-emerald-100 text-emerald-700'
                  }`}>
                    {issue.status === 'Yeni' && <AlertCircle className="h-3 w-3 shrink-0 text-rose-500" />}
                    {issue.status === 'İşlemde' && <Clock className="h-3 w-3 shrink-0 text-amber-500" />}
                    {issue.status === 'Çözüldü' && <CheckCircle className="h-3 w-3 shrink-0 text-emerald-500" />}
                    <span>{issue.status}</span>
                  </span>
                </div>

                <div className="space-y-2">
                  <h3 className="font-sans font-bold text-slate-900 text-base">{issue.title}</h3>
                  <p className="text-xs text-slate-500 leading-relaxed font-normal">{issue.description}</p>
                </div>
              </div>

              {/* Resolution details if resolved */}
              {issue.status === 'Çözüldü' && issue.comment && (
                <div className="mt-4 p-3.5 bg-slate-50 border border-slate-100 rounded-xl space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Tamirat Notu</span>
                  <p className="text-xs text-slate-600 font-medium">{issue.comment}</p>
                </div>
              )}

              {/* Card Footer (Actions) */}
              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
                <div className="space-y-0.5">
                  <span className="block font-medium text-slate-700">{issue.studentName}</span>
                  <span className="block font-mono text-[10px]">{issue.date}</span>
                </div>

                <div className="flex space-x-1.5 items-center">
                  <button
                    onClick={() => {
                      setIssueToDeleteId(issue.id);
                    }}
                    className="p-1.5 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition-colors border border-transparent hover:border-rose-100"
                    title="Arızayı Kalıcı Olarak Sil"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  {issue.status === 'Yeni' && (
                    <button
                      onClick={() => onUpdateIssueStatus(issue.id, 'İşlemde')}
                      className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 rounded-lg transition-colors font-semibold"
                    >
                      İşleme Al
                    </button>
                  )}
                  {issue.status !== 'Çözüldü' && (
                    <button
                      onClick={() => setSelectedIssueForAction(issue)}
                      className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 rounded-lg transition-colors font-semibold"
                    >
                      Onarımı Tamamla
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add Issue Modal */}
      {showAddIssueModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-xl max-w-md w-full overflow-hidden flex flex-col">
            {/* Header */}
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Wrench className="h-5 w-5 text-indigo-600" />
                <h3 className="font-sans font-bold text-slate-900">Arıza Kaydı Oluştur</h3>
              </div>
              <button
                onClick={() => setShowAddIssueModal(false)}
                className="p-1 hover:bg-slate-200 text-slate-400 hover:text-slate-600 rounded-full transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleAddIssueSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Bildiren Öğrenci</label>
                <select
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  required
                  className="w-full bg-slate-50 border border-slate-200 text-slate-700 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">-- Öğrenci Seçiniz --</option>
                  {students.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.name} {student.surname} (Oda {student.roomNumber})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Arıza Kategorisi</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as Issue['category'])}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-700 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="Tesisat">Tesisat (Su sızıntısı, tıkanıklık vb.)</option>
                  <option value="Elektrik">Elektrik (Priz, lamba, sigorta vb.)</option>
                  <option value="Isıtma">Isıtma (Petek, sıcak su vb.)</option>
                  <option value="İnternet">İnternet (Wi-Fi bağlantısı vb.)</option>
                  <option value="Temizlik">Temizlik (Ortak alan temizliği vb.)</option>
                  <option value="Diğer">Diğer Teknik Sorunlar</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Sorun Başlığı</label>
                <input
                  type="text"
                  required
                  placeholder="Örn: Çalışma lambası kırık"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Detaylı Açıklama</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Sorunu kısaca detaylandırın..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                ></textarea>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddIssueModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 font-medium text-sm transition-all cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium text-sm transition-all shadow-sm cursor-pointer"
                >
                  Arıza Kaydını Bildir
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Complete Resolution Modal */}
      {selectedIssueForAction && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-xl max-w-md w-full overflow-hidden flex flex-col">
            {/* Header */}
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                <h3 className="font-sans font-bold text-slate-900">Arıza Onarım Onayı</h3>
              </div>
              <button
                onClick={() => setSelectedIssueForAction(null)}
                className="p-1 hover:bg-slate-200 text-slate-400 hover:text-slate-600 rounded-full transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleStatusUpdateSubmit} className="p-6 space-y-4">
              <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl space-y-1.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Bildirilen Sorun</span>
                <h4 className="font-bold text-slate-900 text-sm">{selectedIssueForAction.title}</h4>
                <p className="text-xs text-slate-500 leading-normal">{selectedIssueForAction.description}</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Onarım / Tamirat Notu (Öğrenciye İletilir)</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Yapılan müdahaleyi girin... (Örn: Musluk contası yenilendi.)"
                  value={resolutionComment}
                  onChange={(e) => setResolutionComment(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                ></textarea>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => { setSelectedIssueForAction(null); setResolutionComment(''); }}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 font-medium text-sm transition-all cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-medium text-sm transition-all shadow-sm cursor-pointer"
                >
                  Onarımı Tamamlandı Olarak Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Kayıt Kalıcı Olarak Silinsin mi? Modal (Issues) */}
      {issueToDeleteId && (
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
                const issue = issues.find(i => i.id === issueToDeleteId);
                if (!issue) return "Seçilen arıza bildirim kaydı bulunamadı.";
                return (
                  <div className="space-y-3">
                    <p>
                      Aşağıdaki arıza bildirim kaydı sistemden kalıcı olarak silinecektir:
                    </p>
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 font-medium space-y-1 text-slate-700">
                      <div className="flex justify-between"><span className="text-slate-400">Başlık:</span> <span className="font-bold text-slate-900">{issue.title}</span></div>
                      <div className="flex justify-between"><span className="text-slate-400">Oda No / Bildiren:</span> <span>Oda {issue.roomNumber} ({issue.studentName})</span></div>
                      <div className="flex justify-between"><span className="text-slate-400">Kategori / Tarih:</span> <span>{issue.category} / {issue.date}</span></div>
                      <div className="flex justify-between"><span className="text-slate-400">Durum:</span> <span>{issue.status}</span></div>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end space-x-3">
              <button
                type="button"
                onClick={() => setIssueToDeleteId(null)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 font-medium text-sm transition-all cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteIssue(issueToDeleteId);
                  setIssueToDeleteId(null);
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
