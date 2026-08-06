import { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Overview from './components/Overview';
import Students from './components/Students';
import Rooms from './components/Rooms';
import Cafeteria from './components/Cafeteria';
import Payments from './components/Payments';
import Issues from './components/Issues';
import SystemSettings from './components/SystemSettings';
import Login from './components/Login';

import { validateLicenseKey, calculateExpiryDate, getDaysRemaining } from './licenseUtils';
import { Student, Room, StudentLog, MealMenu, MealLog, Payment, Issue, LicenseInfo, AppUser, Expense } from './types';
import { 
  initialStudents, 
  initialRooms, 
  initialStudentLogs, 
  initialMealMenu, 
  initialMealLogs, 
  initialPayments, 
  initialIssues,
  initialExpenses
} from './data';

export default function App() {
  const [activeTab, setActiveTab] = useState(() => {
    const savedUser = localStorage.getItem('yurt_current_user');
    if (savedUser) {
      try {
        const u = JSON.parse(savedUser);
        if (u.role === 'Admin') return 'system';
      } catch (e) {}
    }
    return 'overview';
  });

  // Helper to determine active prefix and user status
  const getActiveUserContext = () => {
    const savedUser = localStorage.getItem('yurt_current_user');
    if (savedUser) {
      try {
        const u = JSON.parse(savedUser) as AppUser;
        const username = u.username.toLowerCase();
        const isNewUser = username !== 'admin' && username !== 'personel';
        return { isNewUser, prefix: `yurt_user_${username}`, loggedIn: true };
      } catch (e) {}
    }
    return { isNewUser: false, prefix: '', loggedIn: false };
  };

  const [dormitoryName, setDormitoryName] = useState<string>(() => {
    const ctx = getActiveUserContext();
    if (ctx.loggedIn) {
      const saved = localStorage.getItem(`${ctx.prefix}_name`);
      if (saved) return saved;
    }
    const savedGlobal = localStorage.getItem('yurt_name');
    return savedGlobal || 'Polimersoft Apartı';
  });

  // Load from LocalStorage or fallback to initial data
  const [students, setStudents] = useState<Student[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [logs, setLogs] = useState<StudentLog[]>([]);
  const [menu, setMenu] = useState<MealMenu[]>([]);
  const [mealLogs, setMealLogs] = useState<MealLog[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  
  const [users, setUsers] = useState<AppUser[]>([]);

  const [currentUser, setCurrentUser] = useState<AppUser | null>(() => {
    const saved = localStorage.getItem('yurt_current_user');
    return saved ? JSON.parse(saved) : null;
  });
  
  // Load user-specific data from backend
  const loadUserData = (userId?: string) => {
    import('./api').then(api => {
      api.fetchAllData(userId).then(data => {
        const fetchedStudents = Array.isArray(data.students) ? data.students : [];
        const rawRooms = Array.isArray(data.rooms) ? data.rooms : [];
        const fetchedRooms = rawRooms.map((room: Room) => {
          const occupantCount = fetchedStudents.filter((s: Student) => s.roomNumber === room.roomNumber && s.status === 'Aktif').length;
          return {
            ...room,
            currentCount: Math.max(room.currentCount || 0, occupantCount)
          };
        });
        setStudents(fetchedStudents);
        setRooms(fetchedRooms);
        setLogs(Array.isArray(data.studentLogs) ? data.studentLogs : []);
        if (Array.isArray(data.mealMenu) && data.mealMenu.length > 0) {
          setMenu(data.mealMenu);
        } else {
          setMenu(initialMealMenu);
        }
        setMealLogs(Array.isArray(data.mealLogs) ? data.mealLogs : []);
        setPayments(Array.isArray(data.payments) ? data.payments : []);
        setIssues(Array.isArray(data.issues) ? data.issues : []);
        setExpenses(Array.isArray(data.expenses) ? data.expenses : []);
        if (Array.isArray(data.users)) {
          setUsers(data.users);
          setPasswords(prev => {
            const next = { ...prev };
            data.users.forEach((u: any) => {
              const key = u.username.toLowerCase();
              if (u.password) {
                next[key] = u.password;
              } else if (!next[key]) {
                next[key] = key === 'admin' ? 'admin' : '123';
              }
            });
            return next;
          });
        } else {
          const defaultUsers: AppUser[] = [
            { id: 'u1', username: 'admin', fullName: 'Sistem Yöneticisi', role: 'Admin', createdAt: '2026-07-01', storageQuotaMB: 0 },
            { id: 'personel', username: 'personel', fullName: 'Resepsiyon Personeli', role: 'Personel', createdAt: '2026-07-01', storageQuotaMB: 50, licenseExpiresAt: '2027-07-14' },
            { id: 'baa', username: 'baa', fullName: 'BAA Yurt Yöneticisi', role: 'Personel', createdAt: '2026-07-01', storageQuotaMB: 50, licenseExpiresAt: '2027-07-14' }
          ];
          setUsers(defaultUsers);
        }
        if (data.settings && typeof data.settings === 'object' && !('error' in data.settings) && data.settings.dormitoryName) {
          setDormitoryName(data.settings.dormitoryName);
        }
      }).catch(err => console.error(err));
    });
  };

  useEffect(() => {
    loadUserData(currentUser?.id);
  }, [currentUser?.id]);

  const [licenseInfo, setLicenseInfo] = useState<LicenseInfo>(() => {
    const saved = localStorage.getItem('yurt_license');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        // Fallback
      }
    }
    const today = new Date();
    const expiryDate = new Date();
    expiryDate.setDate(today.getDate() + 30);
    const formattedExpiry = `${expiryDate.getFullYear()}-${String(expiryDate.getMonth() + 1).padStart(2, '0')}-${String(expiryDate.getDate()).padStart(2, '0')}`;
    const formattedToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

    return {
      key: '',
      type: 'Deneme',
      activatedAt: formattedToday,
      expiresAt: formattedExpiry,
      isValid: true
    };
  });

  const [usedLicenses, setUsedLicenses] = useState<string[]>([]);

  // User Management States


  const [passwords, setPasswords] = useState<Record<string, string>>(() => {
    const saved = localStorage.getItem('yurt_user_passwords');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        // Fallback
      }
    }
    return {
      'admin': 'admin',
      'personel': '123',
      'baa': '123'
    };
  });

  // User Management Handlers
  const handleLogin = (username: string, pass: string) => {
    const user = users.find(u => u.username.toLowerCase() === username.trim().toLowerCase());
    if (!user) {
      return { success: false, error: 'Kullanıcı bulunamadı.' };
    }
    const userKey = user.username.toLowerCase();
    const correctPassword = passwords[userKey] || (user as any).password || (userKey === 'admin' ? 'admin' : '123');
    if (correctPassword !== pass) {
      return { success: false, error: 'Hatalı şifre.' };
    }
    setCurrentUser(user);
    if (user.role === 'Admin') {
      setActiveTab('system');
    } else {
      setActiveTab('overview');
    }
    return { success: true };
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setActiveTab('overview');
  };

  const handleAddUser = (
    username: string, 
    fullName: string, 
    role: 'Admin' | 'Personel', 
    passwordRaw: string, 
    licenseExpiresAt?: string,
    storageQuotaMB?: number
  ) => {
    const cleanUsername = username.trim().toLowerCase().replace(/\s+/g, '');
    const exists = users.some(u => u.username.toLowerCase() === cleanUsername);
    if (exists) {
      return { success: false, error: 'Bu kullanıcı adı zaten kullanılmaktadır.' };
    }

    const newUser: AppUser = {
      id: `user-${Date.now()}`,
      username: cleanUsername,
      fullName: fullName.trim(),
      role,
      createdAt: new Date().toISOString().split('T')[0],
      licenseExpiresAt: role === 'Admin' ? undefined : (licenseExpiresAt || '2027-07-14'),
      storageQuotaMB: role === 'Admin' ? 0 : (storageQuotaMB !== undefined ? storageQuotaMB : 50),
      password: passwordRaw
    };

    import("./api").then(api => api.createItem("users", newUser));
    setUsers(prev => [...prev, newUser]);
    setPasswords(prev => ({
      ...prev,
      [cleanUsername]: passwordRaw
    }));

    return { success: true };
  };

  const handleDeleteUser = (userId: string) => {
    const userToDelete = users.find(u => u.id === userId);
    if (!userToDelete) return;

    import("./api").then(api => api.deleteItem("users", userId));
    setUsers(prev => prev.filter(u => u.id !== userId));
    setPasswords(prev => {
      const copy = { ...prev };
      delete copy[userToDelete.username.toLowerCase()];
      return copy;
    });
  };

  const handleEditUser = (
    userId: string, 
    updatedFields: { 
      fullName: string; 
      role?: 'Admin' | 'Personel'; 
      password?: string; 
      licenseExpiresAt?: string;
      storageQuotaMB?: number;
    }
  ) => {
    const targetUser = users.find(u => u.id === userId);
    const usernameKey = targetUser ? targetUser.username.toLowerCase() : '';

    let updatedUserObject: AppUser | null = null;
    setUsers(prev => prev.map(u => {
      if (u.id === userId) {
        const newRole = updatedFields.role !== undefined ? updatedFields.role : u.role;
        const newQuota = updatedFields.storageQuotaMB !== undefined ? updatedFields.storageQuotaMB : u.storageQuotaMB;
        const newPassword = updatedFields.password ? updatedFields.password : u.password;
        const updated: AppUser = {
          ...u,
          fullName: updatedFields.fullName,
          role: newRole,
          licenseExpiresAt: newRole === 'Admin' ? undefined : (updatedFields.licenseExpiresAt !== undefined ? updatedFields.licenseExpiresAt : u.licenseExpiresAt),
          storageQuotaMB: newRole === 'Admin' ? 0 : newQuota,
          ...(newPassword ? { password: newPassword } : {})
        };
        updatedUserObject = updated;
        return updated;
      }
      return u;
    }));

    if (updatedFields.password && usernameKey) {
      setPasswords(prev => ({
        ...prev,
        [usernameKey]: updatedFields.password!
      }));
    }

    if (updatedUserObject) {
      import("./api").then(api => api.updateItem("users", userId, updatedUserObject));
    }

    if (currentUser && currentUser.id === userId) {
      setCurrentUser(prev => {
        if (!prev) return null;
        const newRole = updatedFields.role !== undefined ? updatedFields.role : prev.role;
        const newQuota = updatedFields.storageQuotaMB !== undefined ? updatedFields.storageQuotaMB : prev.storageQuotaMB;
        const newPassword = updatedFields.password ? updatedFields.password : prev.password;
        return {
          ...prev,
          fullName: updatedFields.fullName,
          role: newRole,
          licenseExpiresAt: newRole === 'Admin' ? undefined : (updatedFields.licenseExpiresAt !== undefined ? updatedFields.licenseExpiresAt : prev.licenseExpiresAt),
          storageQuotaMB: newRole === 'Admin' ? 0 : newQuota,
          ...(newPassword ? { password: newPassword } : {})
        };
      });
    }

    return { success: true };
  };

  // Handler: Activate License Key
  const handleActivateLicense = (key: string) => {
    const cleanKey = key.trim().toUpperCase();
    if (usedLicenses.includes(cleanKey)) {
      return { success: false, message: 'Bu lisans anahtarı daha önce kullanılmış! Lütfen yeni bir lisans anahtarı giriniz.' };
    }

    const check = validateLicenseKey(cleanKey);
    if (!check) {
      return { success: false, message: 'Geçersiz lisans kodu formatı! Lütfen geçerli bir Polimersoft lisans kodu giriniz.' };
    }

    const today = new Date();
    const formattedToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const expiry = calculateExpiryDate(formattedToday, check.months);

    setLicenseInfo({
      key: cleanKey,
      type: check.type,
      activatedAt: formattedToday,
      expiresAt: expiry,
      isValid: true
    });

    setUsedLicenses(prev => [...prev, cleanKey]);

    return { success: true, message: `Tebrikler! ${check.type} lisansınız başarıyla aktifleştirildi. Son geçerlilik tarihi: ${expiry}` };
  };

  // Handler: Export Database (MSSQL SQL Dump File)
  const handleExportSqlBackup = async () => {
    try {
      const api = await import("./api");
      const sqlText = await api.exportSqlBackup(currentUser?.id, currentUser?.role);
      const blob = new Blob([sqlText], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const date = new Date();
      const formattedDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      
      a.href = url;
      a.download = `polimersoft_mssql_yedek_${formattedDate}.sql`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      alert("MSSQL Yedeği indirilirken hata oluştu: " + (err as Error).message);
    }
  };

  // Handler: Export Database (JSON Backup)
  const handleExportBackup = () => {
    const isAdmin = currentUser?.role === 'Admin';

    const userOnlyBackup = {
      yurt_users: users.filter(u => u.id === currentUser?.id || u.username.toLowerCase() === currentUser?.username.toLowerCase()),
      yurt_logs: logs.filter(l => l.studentId === currentUser?.id || l.studentName === currentUser?.fullName)
    };

    const fullBackup = {
      yurt_name: dormitoryName,
      yurt_students: students,
      yurt_rooms: rooms,
      yurt_logs: logs,
      yurt_menu: menu,
      yurt_meal_logs: mealLogs,
      yurt_payments: payments,
      yurt_issues: issues,
      yurt_expenses: expenses,
      yurt_license: licenseInfo,
      yurt_used_licenses: usedLicenses,
      yurt_users: users
    };

    const backupData = isAdmin ? fullBackup : userOnlyBackup;

    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const date = new Date();
    const formattedDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    
    a.href = url;
    a.download = `polimersoft_apart_otomasyon_yedek_${formattedDate}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Handler: Import Database (Supports both MSSQL .sql and JSON .json)
  const handleImportBackup = async (fileContent: string, isSql: boolean = false): Promise<{ success: boolean; error?: string }> => {
    try {
      const trimmed = fileContent.trim();
      const checkSql = isSql || trimmed.startsWith('--') || /INSERT\s+INTO/i.test(trimmed) || /DELETE\s+FROM/i.test(trimmed);

      if (checkSql) {
        // Execute SQL restore on MSSQL database
        const api = await import("./api");
        try {
          await api.importSqlBackup(trimmed);
          // Reload user data from MSSQL server
          await loadUserData(currentUser?.id);
          return { success: true };
        } catch (sqlErr) {
          // Fallback parser if server call fails
          const { parseSqlDump } = await import("./utils/sqlParser");
          const parsedData = parseSqlDump(trimmed);
          if (parsedData.yurt_students) setStudents(parsedData.yurt_students);
          if (parsedData.yurt_rooms) setRooms(parsedData.yurt_rooms);
          if (parsedData.yurt_logs) setLogs(parsedData.yurt_logs);
          if (parsedData.yurt_menu) setMenu(parsedData.yurt_menu);
          if (parsedData.yurt_meal_logs) setMealLogs(parsedData.yurt_meal_logs);
          if (parsedData.yurt_payments) setPayments(parsedData.yurt_payments);
          if (parsedData.yurt_issues) setIssues(parsedData.yurt_issues);
          if (parsedData.yurt_expenses) setExpenses(parsedData.yurt_expenses);
          if (parsedData.yurt_users) setUsers(parsedData.yurt_users);
          return { success: true };
        }
      } else {
        // JSON format import
        const data = JSON.parse(fileContent);
        if (!data || (data.yurt_students === undefined && data.yurt_rooms === undefined)) {
          return { success: false, error: 'Yüklenen dosya geçerli bir yedek yapısına sahip değil.' };
        }

        if (data.yurt_name !== undefined) setDormitoryName(data.yurt_name);
        if (data.yurt_students !== undefined) setStudents(data.yurt_students);
        if (data.yurt_rooms !== undefined) setRooms(data.yurt_rooms);
        if (data.yurt_logs !== undefined) setLogs(data.yurt_logs);
        if (data.yurt_menu !== undefined) setMenu(data.yurt_menu);
        if (data.yurt_meal_logs !== undefined) setMealLogs(data.yurt_meal_logs);
        if (data.yurt_payments !== undefined) setPayments(data.yurt_payments);
        if (data.yurt_issues !== undefined) setIssues(data.yurt_issues);
        if (data.yurt_expenses !== undefined) setExpenses(data.yurt_expenses);
        if (data.yurt_license !== undefined) setLicenseInfo(data.yurt_license);
        if (data.yurt_used_licenses !== undefined) setUsedLicenses(data.yurt_used_licenses);

        return { success: true };
      }
    } catch (err) {
      return { success: false, error: 'Dosya okunurken veya ayrıştırılırken hata oluştu: ' + (err as Error).message };
    }
  };

  // Handler: Add Student
  const handleAddStudent = (newStudentData: Omit<Student, 'id'>) => {
    const newId = 's_' + Date.now();
    const newStudent: Student = {
      ...newStudentData,
      id: newId,
      userId: currentUser?.id
    };

    import("./api").then(api => api.createItem("students", newStudent, currentUser?.id));
    setStudents(prev => [...prev, newStudent]);

    // Increment Room currentCount
    setRooms(prevRooms => prevRooms.map(room => {
      if (room.roomNumber === newStudent.roomNumber) {
        const updatedRoom = { ...room, currentCount: room.currentCount + 1, userId: room.userId || currentUser?.id };
        import("./api").then(api => api.updateItem("rooms", room.id, updatedRoom));
        return updatedRoom;
      }
      return room;
    }));
  };

  // Handler: Edit Student
  const handleEditStudent = (updatedStudent: Student) => {
    // Find previous student to see if room number changed
    const prevStudent = students.find(s => s.id === updatedStudent.id);
    const updatedWithUser = { ...updatedStudent, userId: updatedStudent.userId || currentUser?.id };
    
    import("./api").then(api => api.updateItem("students", updatedStudent.id, updatedWithUser));
    setStudents(prev => prev.map(s => s.id === updatedStudent.id ? updatedWithUser : s));

    if (prevStudent && prevStudent.roomNumber !== updatedStudent.roomNumber) {
      setRooms(prevRooms => prevRooms.map(room => {
        // Decrement old room
        if (room.roomNumber === prevStudent.roomNumber) {
          const updated = { ...room, currentCount: Math.max(0, room.currentCount - 1), userId: room.userId || currentUser?.id };
          import("./api").then(api => api.updateItem("rooms", room.id, updated));
          return updated;
        }
        // Increment new room
        if (room.roomNumber === updatedStudent.roomNumber) {
          const updated = { ...room, currentCount: room.currentCount + 1, userId: room.userId || currentUser?.id };
          import("./api").then(api => api.updateItem("rooms", room.id, updated));
          return updated;
        }
        return room;
      }));
    }
  };

  // Handler: Delete Student
  const handleDeleteStudent = (id: string) => {
    const studentToDelete = students.find(s => s.id === id);
    if (!studentToDelete) return;

    import("./api").then(api => api.deleteItem("students", id));
    setStudents(prev => prev.filter(s => s.id !== id));

    // Decrement Room count
    setRooms(prevRooms => prevRooms.map(room => {
      if (room.roomNumber === studentToDelete.roomNumber) {
        const updated = { ...room, currentCount: Math.max(0, room.currentCount - 1), userId: room.userId || currentUser?.id };
        import("./api").then(api => api.updateItem("rooms", room.id, updated));
        return updated;
      }
      return room;
    }));
  };

  // Handler: Add Entry/Exit Log
  const handleAddLog = (studentId: string, type: 'giriş' | 'çıkış', notes?: string) => {
    const student = students.find(s => s.id === studentId);
    if (!student) return;

    const date = new Date();
    const formattedTimestamp = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;

    const newLog: StudentLog = {
      id: 'log_' + Date.now(),
      studentId,
      studentName: `${student.name} ${student.surname}`,
      timestamp: formattedTimestamp,
      type,
      notes,
      userId: currentUser?.id
    };

    import("./api").then(api => api.createItem("student-logs", newLog, currentUser?.id));
    setLogs(prev => [...prev, newLog]);
  };

  // Handler: Delete Entry/Exit Log
  const handleDeleteLog = (id: string) => {
    import("./api").then(api => api.deleteItem("student-logs", id));
    setLogs(prev => prev.filter(log => log.id !== id));
  };

  // Handler: Clear All Entry/Exit Logs
  const handleClearAllLogs = () => {
    setLogs([]);
  };

  // Handler: Add Room
  const handleAddRoom = (newRoomData: Omit<Room, 'id' | 'currentCount'>) => {
    const newRoom: Room = {
      ...newRoomData,
      id: 'room_' + Date.now(),
      currentCount: 0,
      userId: currentUser?.id
    };

    import("./api").then(api => api.createItem("rooms", newRoom, currentUser?.id));
    setRooms(prev => [...prev, newRoom]);
  };

  // Handler: Update Room Status (Mevcut, Bakımda)
  const handleUpdateRoomStatus = (id: string, status: 'Mevcut' | 'Dolu' | 'Bakımda') => {
    import("./api").then(api => { const r = rooms.find(x => x.id === id); if(r) api.updateItem("rooms", id, {...r, status, userId: r.userId || currentUser?.id}); });
    setRooms(prev => prev.map(room => room.id === id ? { ...room, status } : room));
  };

  // Handler: Update Room
  const handleUpdateRoom = (updatedRoom: Room) => {
    const updatedWithUser = { ...updatedRoom, userId: updatedRoom.userId || currentUser?.id };
    import("./api").then(api => api.updateItem("rooms", updatedRoom.id, updatedWithUser));
    setRooms(prev => prev.map(room => room.id === updatedRoom.id ? updatedWithUser : room));
  };

  // Handler: Delete Room
  const handleDeleteRoom = (id: string) => {
    import("./api").then(api => api.deleteItem("rooms", id));
    setRooms(prev => prev.filter(r => r.id !== id));
  };

  // Handler: Add Meal Log
  const handleAddMealLog = (studentId: string, mealType: 'Sabah' | 'Öğle' | 'Akşam') => {
    const student = students.find(s => s.id === studentId);
    if (!student) return;

    const date = new Date();
    const formattedTimestamp = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;

    const newMealLog: MealLog = {
      id: 'ml_' + Date.now(),
      studentId,
      studentName: `${student.name} ${student.surname}`,
      timestamp: formattedTimestamp,
      mealType,
      userId: currentUser?.id
    };

    import("./api").then(api => api.createItem("meal-logs", newMealLog, currentUser?.id));
    setMealLogs(prev => [...prev, newMealLog]);
  };

  // Handler: Update Weekly Meal Menu
  const handleUpdateMenu = (updatedMenuDay: MealMenu) => {
    const itemWithUser = { ...updatedMenuDay, userId: currentUser?.id };
    import("./api").then(api => api.updateItem("meal-menu", updatedMenuDay.id, itemWithUser));
    setMenu(prev => prev.map(day => day.id === updatedMenuDay.id ? itemWithUser : day));
  };

  // Handler: Add Payment
  const handleAddPayment = (newPaymentData: Omit<Payment, 'id' | 'date'>) => {
    const date = new Date();
    const formattedDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

    const newPayment: Payment = {
      ...newPaymentData,
      id: 'pay_' + Date.now(),
      date: formattedDate,
      userId: currentUser?.id
    };

    import("./api").then(api => api.createItem("payments", newPayment, currentUser?.id));
    setPayments(prev => [...prev, newPayment]);

    // Update Student balance (if paid, S owes less, so their balance goes up, i.e. closer to 0 or positive)
    if (newPayment.status === 'Ödendi') {
      setStudents(prevStudents => prevStudents.map(student => {
        if (student.id === newPayment.studentId) {
          return { ...student, balance: student.balance + newPayment.amount };
        }
        return student;
      }));
    }
  };

  // Handler: Add Multiple Payments (Installments)
  const handleAddMultiplePayments = (newPaymentsData: Omit<Payment, 'id' | 'date'>[]) => {
    const date = new Date();
    const formattedDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

    const newPayments: Payment[] = newPaymentsData.map((payment, idx) => ({
      ...payment,
      id: `pay_${Date.now()}_${idx}`,
      date: formattedDate,
      userId: currentUser?.id
    }));

    newPayments.forEach(p => {
      import("./api").then(api => api.createItem("payments", p, currentUser?.id));
    });
    setPayments(prev => [...prev, ...newPayments]);

    // Update Student balance for any payment that is 'Ödendi'
    const balanceUpdates: Record<string, number> = {};
    newPayments.forEach(p => {
      if (p.status === 'Ödendi') {
        balanceUpdates[p.studentId] = (balanceUpdates[p.studentId] || 0) + p.amount;
      }
    });

    if (Object.keys(balanceUpdates).length > 0) {
      setStudents(prevStudents => prevStudents.map(student => {
        if (balanceUpdates[student.id]) {
          return { ...student, balance: student.balance + balanceUpdates[student.id] };
        }
        return student;
      }));
    }
  };

  // Handler: Update Payment Status
  const handleUpdatePaymentStatus = (id: string, newStatus: 'Ödendi' | 'Bekliyor' | 'Gecikti') => {
    import("./api").then(api => { const p = payments.find(x => x.id === id); if(p) api.updateItem("payments", id, {...p, status: newStatus, userId: p.userId || currentUser?.id}); });
    setPayments(prevPayments => prevPayments.map(payment => {
      if (payment.id === id) {
        // If transitioning to Ödendi, update student balance
        if (payment.status !== 'Ödendi' && newStatus === 'Ödendi') {
          setStudents(prevStudents => prevStudents.map(student => {
            if (student.id === payment.studentId) {
              return { ...student, balance: student.balance + payment.amount };
            }
            return student;
          }));
        }
        // If transitioning FROM Ödendi to something else, subtract from student balance
        else if (payment.status === 'Ödendi' && newStatus !== 'Ödendi') {
          setStudents(prevStudents => prevStudents.map(student => {
            if (student.id === payment.studentId) {
              return { ...student, balance: Math.max(0, student.balance - payment.amount) };
            }
            return student;
          }));
        }
        return { ...payment, status: newStatus };
      }
      return payment;
    }));
  };

  // Handler: Delete Payment
  const handleDeletePayment = (id: string) => {
    const paymentToDelete = payments.find(p => p.id === id);
    if (!paymentToDelete) return;

    import("./api").then(api => api.deleteItem("payments", id));
    setPayments(prev => prev.filter(p => p.id !== id));

    if (paymentToDelete.status === 'Ödendi') {
      setStudents(prevStudents => prevStudents.map(student => {
        if (student.id === paymentToDelete.studentId) {
          return { ...student, balance: Math.max(0, student.balance - paymentToDelete.amount) };
        }
        return student;
      }));
    }
  };

  // Handler: Add Expense
  const handleAddExpense = (newExpenseData: Omit<Expense, 'id'>) => {
    const newExpense: Expense = {
      ...newExpenseData,
      id: 'ex_' + Date.now(),
      userId: currentUser?.id
    };
    import("./api").then(api => api.createItem("expenses", newExpense, currentUser?.id));
    setExpenses(prev => [...prev, newExpense]);
  };

  // Handler: Delete Expense
  const handleDeleteExpense = (id: string) => {
    import("./api").then(api => api.deleteItem("expenses", id));
    setExpenses(prev => prev.filter(ex => ex.id !== id));
  };

  // Handler: Add Issue
  const handleAddIssue = (newIssueData: Omit<Issue, 'id' | 'date' | 'status'>) => {
    const date = new Date();
    const formattedDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

    const newIssue: Issue = {
      ...newIssueData,
      id: 'issue_' + Date.now(),
      status: 'Yeni',
      date: formattedDate,
      userId: currentUser?.id
    };

    import("./api").then(api => api.createItem("issues", newIssue, currentUser?.id));
    setIssues(prev => [...prev, newIssue]);
  };

  // Handler: Update Issue Status (Yeni, İşlemde, Çözüldü)
  const handleUpdateIssueStatus = (id: string, status: 'Yeni' | 'İşlemde' | 'Çözüldü', comment?: string) => {
    import("./api").then(api => { const i = issues.find(x => x.id === id); if(i) api.updateItem("issues", id, {...i, status, comment: comment || i.comment}); });
    setIssues(prev => prev.map(issue => {
      if (issue.id === id) {
        return { ...issue, status, comment: comment || issue.comment };
      }
      return issue;
    }));
  };

  // Handler: Delete Issue
  const handleDeleteIssue = (id: string) => {
    import("./api").then(api => api.deleteItem("issues", id));
    setIssues(prev => prev.filter(issue => issue.id !== id));
  };

  // Active view router
  const renderContent = () => {
    switch (activeTab) {
      case 'overview':
        return (
          <Overview 
            students={students} 
            rooms={rooms} 
            payments={payments} 
            issues={issues} 
            logs={logs}
            onAddLog={handleAddLog}
            onDeleteLog={handleDeleteLog}
            onClearAllLogs={handleClearAllLogs}
            setActiveTab={setActiveTab}
            dormitoryName={dormitoryName}
            setDormitoryName={setDormitoryName}
          />
        );
      case 'students':
        return (
          <Students 
            students={students} 
            rooms={rooms} 
            onAddStudent={handleAddStudent} 
            onEditStudent={handleEditStudent} 
            onDeleteStudent={handleDeleteStudent} 
          />
        );
      case 'rooms':
        return (
          <Rooms 
            rooms={rooms} 
            students={students} 
            onAddRoom={handleAddRoom} 
            onUpdateRoomStatus={handleUpdateRoomStatus} 
            onUpdateRoom={handleUpdateRoom}
            onDeleteRoom={handleDeleteRoom} 
          />
        );
      case 'cafeteria':
        return (
          <Cafeteria 
            menu={menu} 
            logs={mealLogs} 
            students={students} 
            onAddMealLog={handleAddMealLog} 
            onUpdateMenu={handleUpdateMenu} 
          />
        );
      case 'payments':
        return (
          <Payments 
            payments={payments} 
            students={students} 
            onAddPayment={handleAddPayment} 
            onAddMultiplePayments={handleAddMultiplePayments}
            onUpdatePaymentStatus={handleUpdatePaymentStatus}
            onDeletePayment={handleDeletePayment}
            expenses={expenses}
            onAddExpense={handleAddExpense}
            onDeleteExpense={handleDeleteExpense}
          />
        );
      case 'issues':
        return (
          <Issues 
            issues={issues} 
            students={students} 
            onAddIssue={handleAddIssue} 
            onUpdateIssueStatus={handleUpdateIssueStatus} 
            onDeleteIssue={handleDeleteIssue}
          />
        );
      case 'system':
        return (
          <SystemSettings 
            licenseInfo={licenseInfo}
            onActivateLicense={handleActivateLicense}
            onExportBackup={handleExportBackup}
            onExportSqlBackup={handleExportSqlBackup}
            onImportBackup={handleImportBackup}
            currentUser={currentUser}
            users={users}
            onAddUser={handleAddUser}
            onDeleteUser={handleDeleteUser}
            onEditUser={handleEditUser}
            stats={{
              studentsCount: students.length,
              roomsCount: rooms.length,
              paymentsCount: payments.length,
              issuesCount: issues.length,
              logsCount: logs.length,
              mealLogsCount: mealLogs.length
            }}
          />
        );
      default:
        return <div>Gösterim Hatası</div>;
    }
  };

  const daysRemaining = getDaysRemaining(licenseInfo.expiresAt);
  const isLicenseExpired = currentUser?.role === 'Admin' ? false : (daysRemaining <= 0);

  if (!currentUser) {
    return (
      <Login 
        onLogin={handleLogin}
        licenseInfo={licenseInfo}
        onActivateLicense={handleActivateLicense}
      />
    );
  }

  return (
    <div id="app-root" className="min-h-screen bg-slate-50/50 flex">
      {/* Sidebar Navigation */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        dormitoryName={dormitoryName} 
        setDormitoryName={setDormitoryName} 
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      {/* Main Content Pane */}
      <main id="main-content-pane" className="flex-1 p-8 overflow-y-auto h-screen relative">
        {isLicenseExpired && activeTab !== 'system' && (
          <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-md z-40 flex items-center justify-center p-6">
            <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 max-w-lg w-full overflow-hidden p-8 space-y-6 text-center">
              <div className="mx-auto w-16 h-16 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center shadow-inner">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              
              <div className="space-y-2">
                <h3 className="font-sans font-bold text-2xl text-slate-900">Yazılım Lisans Süreniz Sona Erdi!</h3>
                <p className="text-sm text-slate-500 max-w-md mx-auto">
                  Polimersoft Apart Otomasyonu'nu kullanmaya devam edebilmek için geçerli bir lisans anahtarı girmeniz gerekmektedir.
                </p>
              </div>

              {/* Activation mini-form */}
              <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200/60 text-left space-y-4">
                <div className="flex flex-col space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Lisans Aktivasyon Kodu</label>
                  <input
                    type="text"
                    placeholder="ÖRN: POLI-1YIL-XXXXX-XX"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        const target = e.target as HTMLInputElement;
                        const val = target.value.trim();
                        if (val) {
                          const res = handleActivateLicense(val);
                          alert(res.message);
                          if (res.success) {
                            target.value = '';
                          }
                        }
                      }
                    }}
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-mono uppercase text-slate-800 font-bold tracking-wider focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <span className="text-[10px] text-slate-400 mt-1 block">Lisans kodunu yazıp <strong>Enter</strong> tuşuna basarak aktifleştirebilirsiniz.</span>
                </div>
              </div>

              {/* Quick Navigation to Licensing panel */}
              <div className="flex flex-col sm:flex-row gap-3 items-center justify-center">
                <button
                  onClick={() => setActiveTab('system')}
                  className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-xl transition-all shadow-md cursor-pointer"
                >
                  Lisans & Yedekleme Paneline Git
                </button>
              </div>

              <div className="pt-4 border-t border-slate-100 text-[11px] text-slate-400 font-medium">
                Sistem Yönetici Desteği: <span className="font-bold text-slate-600">Polimersoft Yazılım A.Ş.</span>
              </div>
            </div>
          </div>
        )}
        {renderContent()}
      </main>
    </div>
  );
}
