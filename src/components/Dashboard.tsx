import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Mail, Lock, KeyRound, Loader2, RefreshCw, Sparkles, ShieldAlert, ArrowLeft } from 'lucide-react';
import Sidebar from './Sidebar';
import Overview from './Overview';
import Students from './Students';
import Rooms from './Rooms';
import Cafeteria from './Cafeteria';
import Payments from './Payments';
import Issues from './Issues';
import Contracts from './Contracts';
import Reminders from './Reminders';
import Maintenance from './Maintenance';
import Attendance from './Attendance';
import Reports from './Reports';
import Team from './Team';
import Announcements from './Announcements';
import Account from './Account';
import * as api from '../api';
import type {
  SessionData, Student, Room, Payment, Issue, Expense, Contract, Asset, MaintenanceRequest,
  LeaveRequest, Announcement, MealMenu, MealLog, StudentLog, TeamUser,
} from '../types';

export default function Dashboard({
  session,
  onLogout,
  onStopImpersonation,
}: {
  session: SessionData;
  onLogout: () => void;
  onStopImpersonation?: () => void | Promise<void>;
}) {
  const [activeTab, setActiveTab] = useState('overview');
  const [stopBusy, setStopBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const [students, setStudents] = useState<Student[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [maintenance, setMaintenance] = useState<MaintenanceRequest[]>([]);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [mealMenu, setMealMenu] = useState<MealMenu[]>([]);
  const [mealLogs, setMealLogs] = useState<MealLog[]>([]);
  const [logs, setLogs] = useState<StudentLog[]>([]);
  const [team, setTeam] = useState<TeamUser[]>([]);
  const [dormitoryName, setDormitoryNameState] = useState(session.property?.name || 'İşletmem');

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    try {
      const d: any = await api.fetchAllData();
      setStudents(Array.isArray(d.students) ? d.students : []);
      setRooms(Array.isArray(d.rooms) ? d.rooms : []);
      setPayments(Array.isArray(d.payments) ? d.payments : []);
      setExpenses(Array.isArray(d.expenses) ? d.expenses : []);
      setIssues(Array.isArray(d.issues) ? d.issues : []);
      setContracts(Array.isArray(d.contracts) ? d.contracts : []);
      setAssets(Array.isArray(d.assets) ? d.assets : []);
      setMaintenance(Array.isArray(d.maintenance) ? d.maintenance : []);
      setLeaves(Array.isArray(d.leaves) ? d.leaves : []);
      setAnnouncements(Array.isArray(d.announcements) ? d.announcements : []);
      setMealMenu(Array.isArray(d.mealMenu) ? d.mealMenu : []);
      setMealLogs(
        (Array.isArray(d.mealLogs) ? d.mealLogs : []).map((l: any) => ({
          ...l,
          mealType: l.type,
          timestamp: `${l.date || ''} ${l.time || ''}`.trim(),
        }))
      );
      setLogs(
        (Array.isArray(d.studentLogs) ? d.studentLogs : []).map((l: any) => ({
          ...l,
          timestamp: `${l.date || ''} ${l.time || ''}`.trim(),
          notes: l.note,
          isLate: l.isLate === 1 || l.isLate === true,
        }))
      );
      if (Array.isArray(d.users)) setTeam(d.users);
      if (d.settings && typeof d.settings === 'object' && d.settings.dormitoryName) setDormitoryNameState(d.settings.dormitoryName);
      setError(null);
    } catch (e: any) {
      if (e?.code === 'LICENSE_EXPIRED') setError('LICENSE_EXPIRED');
      else setError(e.message || 'Veriler yüklenemedi');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const create = async (endpoint: string, payload: any) => {
    await api.createItem(endpoint, payload);
    await load(true);
  };
  const update = async (endpoint: string, id: string, patch: any) => {
    await api.updateItem(endpoint, id, patch);
    await load(true);
  };
  const remove = async (endpoint: string, id: string) => {
    await api.deleteItem(endpoint, id);
    await load(true);
  };

  const setDormitoryName = async (name: string) => {
    setDormitoryNameState(name);
    try {
      await api.saveSetting('dormitoryName', name);
    } catch {
      /* ignore */
    }
  };

  const nowParts = () => {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return { date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, time: `${pad(d.getHours())}:${pad(d.getMinutes())}` };
  };

  const imp = session.impersonation;
  const impActive = !!imp && now < imp.expiresAt;
  const impRemainingMin = impActive ? Math.max(1, Math.ceil((imp!.expiresAt - now) / 60000)) : 0;
  const stopImpersonation = async () => {
    if (stopBusy || !onStopImpersonation) return;
    setStopBusy(true);
    try {
      await onStopImpersonation();
    } finally {
      setStopBusy(false);
    }
  };

  const license = session.license;
  const tempUntilMs = license?.tempFullAccessUntil ? new Date(license.tempFullAccessUntil).getTime() : 0;
  const tempRemainingMs = Number.isFinite(tempUntilMs) ? tempUntilMs - now : 0;
  const tempActive = !!license?.hasFullAccess && tempRemainingMs > 0;
  const tempTotalMinutes = tempActive ? Math.max(1, Math.ceil(tempRemainingMs / 60000)) : 0;
  const tempHours = Math.floor(tempTotalMinutes / 60);
  const tempMinutes = tempTotalMinutes % 60;
  const expired = (!tempActive && !!license?.expired) || error === 'LICENSE_EXPIRED';
  const warn = license && !license.expired && !tempActive && license.daysRemaining <= 5;

  const download = async (url: string, filename: string) => {
    try {
      await api.downloadPdf(url, filename);
    } catch (e: any) {
      alert(e.message || 'PDF indirilemedi');
    }
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'students':
        return (
          <Students
            students={students}
            rooms={rooms}
            onAddStudent={async (s) => create('students', s)}
            onEditStudent={async (s) => update('students', s.id, s)}
            onDeleteStudent={async (id) => remove('students', id)}
          />
        );
      case 'rooms':
        return (
          <Rooms
            rooms={rooms}
            students={students}
            onAddRoom={async (r) => create('rooms', r)}
            onUpdateRoomStatus={async (id, status) => update('rooms', id, { status })}
            onUpdateRoom={async (r) => update('rooms', r.id, r)}
            onDeleteRoom={async (id) => remove('rooms', id)}
          />
        );
      case 'contracts':
        return (
          <Contracts
            contracts={contracts}
            students={students}
            onCreate={(c) => create('contracts', { ...c, createdAt: new Date().toISOString() })}
            onDelete={(id) => remove('contracts', id)}
            onDownload={(id) => download(api.contractPdfUrl(id), `barinma-sozlesmesi-${id}.pdf`)}
          />
        );
      case 'payments':
        return (
          <Payments
            payments={payments}
            students={students}
            expenses={expenses}
            onAddPayment={(p) => create('payments', p)}
            onAddMultiplePayments={async (list) => {
              for (const p of list) await api.createItem('payments', p);
              await load(true);
            }}
            onUpdatePaymentStatus={(id, status) => update('payments', id, { status })}
            onDeletePayment={(id) => remove('payments', id)}
            onAddExpense={(e) => create('expenses', e)}
            onDeleteExpense={(id) => remove('expenses', id)}
          />
        );
      case 'reminders':
        return (
          <Reminders
            payments={payments}
            students={students}
            dormitoryName={dormitoryName}
            onMarkPaid={(id) => update('payments', id, { status: 'Ödendi', date: nowParts().date })}
            onDownloadReceipt={(id) => download(api.receiptPdfUrl(id), `tahsilat-makbuzu-${id}.pdf`)}
          />
        );
      case 'maintenance':
        return (
          <Maintenance
            issues={issues}
            maintenance={maintenance}
            assets={assets}
            students={students}
            onUpdateIssueStatus={(id, status) => update('issues', id, { status })}
            onCreateMaintenance={(m) => create('maintenance-requests', m)}
            onUpdateMaintenance={(id, patch) => update('maintenance-requests', id, patch)}
            onDeleteMaintenance={(id) => remove('maintenance-requests', id)}
            onCreateAsset={(a) => create('assets', a)}
            onDeleteAsset={(id) => remove('assets', id)}
          />
        );
      case 'attendance':
        return (
          <Attendance
            students={students}
            logs={logs}
            leaves={leaves}
            onAddLog={async (studentId, type, note) => {
              const st = students.find((s) => s.id === studentId);
              const t = nowParts();
              await create('student-logs', { id: `log_${Date.now()}`, studentId, studentName: st ? `${st.name} ${st.surname}` : '', type, date: t.date, time: t.time, isLate: 0, note: note || '' });
            }}
            onDeleteLog={(id) => remove('student-logs', id)}
            onCreateLeave={(l) => create('leave-requests', l)}
            onUpdateLeaveStatus={(id, status) => update('leave-requests', id, { status })}
            onDeleteLeave={(id) => remove('leave-requests', id)}
          />
        );
      case 'reports':
        return <Reports payments={payments} expenses={expenses} students={students} rooms={rooms} dormitoryName={dormitoryName} />;
      case 'announcements':
        return (
          <Announcements
            announcements={announcements}
            propertyCode={session.property?.code}
            onCreate={(a) => create('announcements', a)}
            onDelete={(id) => remove('announcements', id)}
            onToggle={(a) => update('announcements', a.id, { active: !a.active })}
            onUpdate={async (id, patch) => update('announcements', id, patch)}
          />
        );
      case 'cafeteria':
        return (
          <Cafeteria
            menu={mealMenu}
            logs={mealLogs}
            students={students}
            onAddMealLog={async (studentId, mealType) => {
              const st = students.find((s) => s.id === studentId);
              const t = nowParts();
              await create('meal-logs', { id: `ml_${Date.now()}`, studentId, studentName: st ? `${st.name} ${st.surname}` : '', type: mealType, date: t.date, time: t.time });
            }}
            onUpdateMenu={async (m) => update('meal-menu', m.id, m)}
          />
        );
      case 'account':
        return <Account session={session} onLogout={onLogout} />;
      case 'team':
        return (
          <Team
            users={team}
            currentUser={{ id: session.user.id, role: session.user.role }}
            onCreate={async (u) => {
              await api.createTeamMember(u);
              await load(true);
            }}
            onUpdate={async (id, patch) => {
              await api.updateTeamMember(id, patch);
              await load(true);
            }}
            onDelete={async (id) => {
              await api.deleteTeamMember(id);
              await load(true);
            }}
          />
        );
      case 'overview':
      default:
        return (
          <Overview
            students={students}
            rooms={rooms}
            payments={payments}
            issues={issues}
            logs={logs}
            announcements={announcements}
            propertyCode={session.property?.code}
            onAddLog={async (studentId, type, notes) => {
              const st = students.find((s) => s.id === studentId);
              const t = nowParts();
              await create('student-logs', { id: `log_${Date.now()}`, studentId, studentName: st ? `${st.name} ${st.surname}` : '', type, date: t.date, time: t.time, isLate: 0, note: notes || '' });
            }}
            onDeleteLog={(id) => remove('student-logs', id)}
            onClearAllLogs={() => {}}
            setActiveTab={setActiveTab}
            dormitoryName={dormitoryName}
            setDormitoryName={setDormitoryName}
          />
        );
    }
  };

  return (
    <div className="flex min-h-screen bg-paper">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        dormitoryName={dormitoryName}
        currentUser={session.user}
        license={license}
        onLogout={onLogout}
      />

      <main className="relative flex-1 overflow-y-auto">
        {impActive && (
          <div className="sticky top-0 z-40 flex flex-wrap items-center justify-between gap-3 border-b-2 border-red-500 bg-red-600 px-5 py-3 text-sm font-semibold text-white shadow-lg">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 shrink-0" />
              <span>
                Süper Admin olarak <strong>{imp!.targetName || imp!.targetEmail}</strong> hesabını görüntülüyorsunuz.
                <span className="ml-2 hidden text-xs font-medium text-red-100 sm:inline">
                  ({imp!.adminEmail} · kalan {impRemainingMin} dk)
                </span>
              </span>
            </div>
            <button
              onClick={stopImpersonation}
              disabled={stopBusy}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-60"
            >
              {stopBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowLeft className="h-3.5 w-3.5" />}
              Süper Admin Paneline Dön
            </button>
          </div>
        )}
        {tempActive && (
          <div className="flex flex-wrap items-center gap-2 border-b border-amber-200 bg-gradient-to-r from-amber-50 via-orange-50 to-amber-50 px-5 py-2.5 text-sm text-amber-900">
            <Sparkles className="h-4 w-4 shrink-0 text-amber-600" />
            <span>
              Tüm özellikler sizin için geçici olarak açılmıştır — <strong>Kalan süre: {tempHours} saat {tempMinutes} dk.</strong>
            </span>
          </div>
        )}
        {warn && (
          <div className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-5 py-2.5 text-sm text-amber-800">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              Lisans sürenizin dolmasına <strong>{license!.daysRemaining} gün</strong> kaldı. Kesintisiz kullanım için bizimle iletişime geçin.
            </span>
          </div>
        )}
        <div className="flex items-center justify-end px-5 pt-4 sm:px-8">
          <button onClick={() => load(true)} className="inline-flex items-center gap-1.5 rounded-lg border border-navy-900/10 bg-white px-3 py-1.5 text-xs font-semibold text-navy-600 hover:bg-navy-900/5">
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} /> Yenile
          </button>
        </div>
        <div className="p-5 sm:p-8 pt-4">
          {loading ? (
            <div className="flex items-center justify-center py-24 text-navy-400"><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Yükleniyor…</div>
          ) : (
            renderContent()
          )}
        </div>

        {expired && (
          <div className="fixed inset-0 z-[75] flex items-center justify-center bg-navy-950/70 p-4 backdrop-blur-sm">
            <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
              <div className="bg-navy-950 px-7 py-8 text-center text-white">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-500/20 text-brand-400"><Lock className="h-7 w-7" /></span>
                <h2 className="mt-4 font-display text-2xl font-extrabold">Lisans Süreniz Doldu</h2>
                <p className="mt-1.5 text-sm text-navy-100/60">Panel erişimi, lisans yenilenene kadar kısıtlıdır.</p>
              </div>
              <div className="space-y-4 p-7">
                <div className="rounded-xl border border-navy-900/10 bg-paper/60 p-4 text-sm">
                  <div className="flex justify-between py-1"><span className="text-navy-500">İşletme</span><span className="font-semibold text-navy-900">{session.property?.name}</span></div>
                  <div className="flex justify-between py-1"><span className="text-navy-500">İşletme kodu</span><span className="font-mono font-semibold text-navy-900">{session.property?.code}</span></div>
                  <div className="flex justify-between py-1"><span className="text-navy-500">Kayıtlı e-posta</span><span className="font-semibold text-navy-900">{session.property?.email || session.user.email}</span></div>
                </div>
                <p className="text-sm leading-relaxed text-navy-600">
                  Lisans yenileme ve paket yükseltme için kayıtlı mail adresiniz üzerinden bizimle iletişime geçin.
                </p>
                <a
                  href={`mailto:info@polimersoft.com?subject=${encodeURIComponent(`Lisans Yenileme — ${session.property?.code || ''}`)}&body=${encodeURIComponent(`Merhaba, ${session.property?.name || ''} (${session.property?.code || ''}) işletmesinin lisansını yenilemek istiyorum.`)}`}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-500 py-3 text-sm font-bold text-navy-950 hover:bg-brand-400"
                >
                  <Mail className="h-4 w-4" /> info@polimersoft.com adresine mail gönder
                </a>
                <div className="flex items-center justify-center gap-1.5 text-xs text-navy-400"><KeyRound className="h-3.5 w-3.5" /> Destek: info@polimersoft.com</div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
