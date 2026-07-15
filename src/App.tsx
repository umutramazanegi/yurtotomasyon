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
  const [students, setStudents] = useState<Student[]>(() => {
    const ctx = getActiveUserContext();
    if (ctx.loggedIn) {
      const saved = localStorage.getItem(`${ctx.prefix}_students`);
      if (saved) return JSON.parse(saved);
      if (ctx.isNewUser) return [];
    }
    const savedGlobal = localStorage.getItem('yurt_students');
    return savedGlobal ? JSON.parse(savedGlobal) : initialStudents;
  });

  const [rooms, setRooms] = useState<Room[]>(() => {
    const ctx = getActiveUserContext();
    if (ctx.loggedIn) {
      const saved = localStorage.getItem(`${ctx.prefix}_rooms`);
      if (saved) return JSON.parse(saved);
      if (ctx.isNewUser) {
        return initialRooms.map(r => ({ ...r, currentCount: 0, status: r.status === 'Dolu' ? 'Mevcut' : r.status }));
      }
    }
    const savedGlobal = localStorage.getItem('yurt_rooms');
    return savedGlobal ? JSON.parse(savedGlobal) : initialRooms;
  });

  const [logs, setLogs] = useState<StudentLog[]>(() => {
    const ctx = getActiveUserContext();
    if (ctx.loggedIn) {
      const saved = localStorage.getItem(`${ctx.prefix}_logs`);
      if (saved) return JSON.parse(saved);
      if (ctx.isNewUser) return [];
    }
    const savedGlobal = localStorage.getItem('yurt_logs');
    return savedGlobal ? JSON.parse(savedGlobal) : initialStudentLogs;
  });

  const [menu, setMenu] = useState<MealMenu[]>(() => {
    const ctx = getActiveUserContext();
    if (ctx.loggedIn) {
      const saved = localStorage.getItem(`${ctx.prefix}_menu`);
      if (saved) return JSON.parse(saved);
    }
    const savedGlobal = localStorage.getItem('yurt_menu');
    return savedGlobal ? JSON.parse(savedGlobal) : initialMealMenu;
  });

  const [mealLogs, setMealLogs] = useState<MealLog[]>(() => {
    const ctx = getActiveUserContext();
    if (ctx.loggedIn) {
      const saved = localStorage.getItem(`${ctx.prefix}_meal_logs`);
      if (saved) return JSON.parse(saved);
      if (ctx.isNewUser) return [];
    }
    const savedGlobal = localStorage.getItem('yurt_meal_logs');
    return savedGlobal ? JSON.parse(savedGlobal) : initialMealLogs;
  });

  const [payments, setPayments] = useState<Payment[]>(() => {
    const ctx = getActiveUserContext();
    if (ctx.loggedIn) {
      const saved = localStorage.getItem(`${ctx.prefix}_payments`);
      if (saved) return JSON.parse(saved);
      if (ctx.isNewUser) return [];
    }
    const savedGlobal = localStorage.getItem('yurt_payments');
    return savedGlobal ? JSON.parse(savedGlobal) : initialPayments;
  });

  const [issues, setIssues] = useState<Issue[]>(() => {
    const ctx = getActiveUserContext();
    if (ctx.loggedIn) {
      const saved = localStorage.getItem(`${ctx.prefix}_issues`);
      if (saved) return JSON.parse(saved);
      if (ctx.isNewUser) return [];
    }
    const savedGlobal = localStorage.getItem('yurt_issues');
    return savedGlobal ? JSON.parse(savedGlobal) : initialIssues;
  });

  const [expenses, setExpenses] = useState<Expense[]>(() => {
    const ctx = getActiveUserContext();
    if (ctx.loggedIn) {
      const saved = localStorage.getItem(`${ctx.prefix}_expenses`);
      if (saved) return JSON.parse(saved);
      if (ctx.isNewUser) return [];
    }
    const savedGlobal = localStorage.getItem('yurt_expenses');
    return savedGlobal ? JSON.parse(savedGlobal) : initialExpenses;
  });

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

  // User Management States
  const [users, setUsers] = useState<AppUser[]>(() => {
    const saved = localStorage.getItem('yurt_users');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        // Fallback
      }
    }
    return [
      {
        id: 'user-admin',
        username: 'admin',
        fullName: 'Sistem Yöneticisi',
        role: 'Admin',
        createdAt: '2026-07-14'
      },
      {
        id: 'user-personel',
        username: 'personel',
        fullName: 'Apart Personeli',
        role: 'Personel',
        createdAt: '2026-07-14',
        licenseExpiresAt: '2027-07-14'
      }
    ];
  });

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
      'personel': '123'
    };
  });

  const [currentUser, setCurrentUser] = useState<AppUser | null>(() => {
    const saved = localStorage.getItem('yurt_current_user');
    return saved ? JSON.parse(saved) : null;
  });

  // Used licenses tracking to prevent multi-use of same license
  const [usedLicenses, setUsedLicenses] = useState<string[]>(() => {
    const saved = localStorage.getItem('yurt_used_licenses');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {}
    }
    return [];
  });

  // Save to LocalStorage whenever states change
  useEffect(() => {
    if (!currentUser) return;
    const username = currentUser.username.toLowerCase();
    const prefix = `yurt_user_${username}`;
    localStorage.setItem(`${prefix}_students`, JSON.stringify(students));
    if (username === 'admin' || username === 'personel') {
      localStorage.setItem('yurt_students', JSON.stringify(students));
    }
  }, [students, currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    const username = currentUser.username.toLowerCase();
    const prefix = `yurt_user_${username}`;
    localStorage.setItem(`${prefix}_rooms`, JSON.stringify(rooms));
    if (username === 'admin' || username === 'personel') {
      localStorage.setItem('yurt_rooms', JSON.stringify(rooms));
    }
  }, [rooms, currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    const username = currentUser.username.toLowerCase();
    const prefix = `yurt_user_${username}`;
    localStorage.setItem(`${prefix}_logs`, JSON.stringify(logs));
    if (username === 'admin' || username === 'personel') {
      localStorage.setItem('yurt_logs', JSON.stringify(logs));
    }
  }, [logs, currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    const username = currentUser.username.toLowerCase();
    const prefix = `yurt_user_${username}`;
    localStorage.setItem(`${prefix}_menu`, JSON.stringify(menu));
    if (username === 'admin' || username === 'personel') {
      localStorage.setItem('yurt_menu', JSON.stringify(menu));
    }
  }, [menu, currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    const username = currentUser.username.toLowerCase();
    const prefix = `yurt_user_${username}`;
    localStorage.setItem(`${prefix}_meal_logs`, JSON.stringify(mealLogs));
    if (username === 'admin' || username === 'personel') {
      localStorage.setItem('yurt_meal_logs', JSON.stringify(mealLogs));
    }
  }, [mealLogs, currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    const username = currentUser.username.toLowerCase();
    const prefix = `yurt_user_${username}`;
    localStorage.setItem(`${prefix}_payments`, JSON.stringify(payments));
    if (username === 'admin' || username === 'personel') {
      localStorage.setItem('yurt_payments', JSON.stringify(payments));
    }
  }, [payments, currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    const username = currentUser.username.toLowerCase();
    const prefix = `yurt_user_${username}`;
    localStorage.setItem(`${prefix}_issues`, JSON.stringify(issues));
    if (username === 'admin' || username === 'personel') {
      localStorage.setItem('yurt_issues', JSON.stringify(issues));
    }
  }, [issues, currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    const username = currentUser.username.toLowerCase();
    const prefix = `yurt_user_${username}`;
    localStorage.setItem(`${prefix}_expenses`, JSON.stringify(expenses));
    if (username === 'admin' || username === 'personel') {
      localStorage.setItem('yurt_expenses', JSON.stringify(expenses));
    }
  }, [expenses, currentUser]);

  useEffect(() => {
    localStorage.setItem('yurt_license', JSON.stringify(licenseInfo));
  }, [licenseInfo]);

  useEffect(() => {
    if (!currentUser) return;
    const username = currentUser.username.toLowerCase();
    const prefix = `yurt_user_${username}`;
    localStorage.setItem(`${prefix}_name`, dormitoryName);
    if (username === 'admin' || username === 'personel') {
      localStorage.setItem('yurt_name', dormitoryName);
    }
  }, [dormitoryName, currentUser]);

  // Load user-specific data on login/logout or current user change
  useEffect(() => {
    const username = currentUser ? currentUser.username.toLowerCase() : '';
    const loggedIn = !!currentUser;
    const isNewUser = loggedIn && username !== 'admin' && username !== 'personel';
    const prefix = loggedIn ? `yurt_user_${username}` : '';

    if (loggedIn) {
      const savedName = localStorage.getItem(`${prefix}_name`) || localStorage.getItem('yurt_name') || 'Polimersoft Apartı';
      setDormitoryName(savedName);

      const savedStudents = localStorage.getItem(`${prefix}_students`);
      setStudents(savedStudents ? JSON.parse(savedStudents) : (isNewUser ? [] : initialStudents));

      const savedRooms = localStorage.getItem(`${prefix}_rooms`);
      if (savedRooms) {
        setRooms(JSON.parse(savedRooms));
      } else {
        setRooms(isNewUser ? initialRooms.map(r => ({ ...r, currentCount: 0, status: r.status === 'Dolu' ? 'Mevcut' : r.status })) : initialRooms);
      }

      const savedLogs = localStorage.getItem(`${prefix}_logs`);
      setLogs(savedLogs ? JSON.parse(savedLogs) : (isNewUser ? [] : initialStudentLogs));

      const savedMenu = localStorage.getItem(`${prefix}_menu`);
      setMenu(savedMenu ? JSON.parse(savedMenu) : initialMealMenu);

      const savedMealLogs = localStorage.getItem(`${prefix}_meal_logs`);
      setMealLogs(savedMealLogs ? JSON.parse(savedMealLogs) : (isNewUser ? [] : initialMealLogs));

      const savedPayments = localStorage.getItem(`${prefix}_payments`);
      setPayments(savedPayments ? JSON.parse(savedPayments) : (isNewUser ? [] : initialPayments));

      const savedIssues = localStorage.getItem(`${prefix}_issues`);
      setIssues(savedIssues ? JSON.parse(savedIssues) : (isNewUser ? [] : initialIssues));

      const savedExpenses = localStorage.getItem(`${prefix}_expenses`);
      setExpenses(savedExpenses ? JSON.parse(savedExpenses) : (isNewUser ? [] : initialExpenses));
    } else {
      // Not logged in (or logging out)
      setDormitoryName(localStorage.getItem('yurt_name') || 'Polimersoft Apartı');
      const savedStudents = localStorage.getItem('yurt_students');
      setStudents(savedStudents ? JSON.parse(savedStudents) : initialStudents);
      const savedRooms = localStorage.getItem('yurt_rooms');
      setRooms(savedRooms ? JSON.parse(savedRooms) : initialRooms);
      const savedLogs = localStorage.getItem('yurt_logs');
      setLogs(savedLogs ? JSON.parse(savedLogs) : initialStudentLogs);
      const savedMenu = localStorage.getItem('yurt_menu');
      setMenu(savedMenu ? JSON.parse(savedMenu) : initialMealMenu);
      const savedMealLogs = localStorage.getItem('yurt_meal_logs');
      setMealLogs(savedMealLogs ? JSON.parse(savedMealLogs) : initialMealLogs);
      const savedPayments = localStorage.getItem('yurt_payments');
      setPayments(savedPayments ? JSON.parse(savedPayments) : initialPayments);
      const savedIssues = localStorage.getItem('yurt_issues');
      setIssues(savedIssues ? JSON.parse(savedIssues) : initialIssues);
      const savedExpenses = localStorage.getItem('yurt_expenses');
      setExpenses(savedExpenses ? JSON.parse(savedExpenses) : initialExpenses);
    }
  }, [currentUser]);

  useEffect(() => {
    localStorage.setItem('yurt_users', JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    localStorage.setItem('yurt_user_passwords', JSON.stringify(passwords));
  }, [passwords]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('yurt_current_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('yurt_current_user');
    }
  }, [currentUser]);

  useEffect(() => {
    localStorage.setItem('yurt_used_licenses', JSON.stringify(usedLicenses));
  }, [usedLicenses]);

  // User Management Handlers
  const handleLogin = (username: string, pass: string) => {
    const user = users.find(u => u.username.toLowerCase() === username.trim().toLowerCase());
    if (!user) {
      return { success: false, error: 'Kullanıcı bulunamadı.' };
    }
    const correctPassword = passwords[user.username.toLowerCase()];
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

  const handleAddUser = (username: string, fullName: string, role: 'Admin' | 'Personel', passwordRaw: string, licenseExpiresAt?: string) => {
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
      licenseExpiresAt: role === 'Admin' ? undefined : (licenseExpiresAt || '2027-07-14')
    };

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

    setUsers(prev => prev.filter(u => u.id !== userId));
    setPasswords(prev => {
      const copy = { ...prev };
      delete copy[userToDelete.username.toLowerCase()];
      return copy;
    });
  };

  const handleEditUser = (userId: string, updatedFields: { fullName: string; role?: 'Admin' | 'Personel'; password?: string; licenseExpiresAt?: string }) => {
    setUsers(prev => prev.map(u => {
      if (u.id === userId) {
        const newRole = updatedFields.role !== undefined ? updatedFields.role : u.role;
        return {
          ...u,
          fullName: updatedFields.fullName,
          role: newRole,
          licenseExpiresAt: newRole === 'Admin' ? undefined : (updatedFields.licenseExpiresAt !== undefined ? updatedFields.licenseExpiresAt : u.licenseExpiresAt)
        };
      }
      return u;
    }));

    if (updatedFields.password) {
      const user = users.find(u => u.id === userId);
      if (user) {
        setPasswords(prev => ({
          ...prev,
          [user.username.toLowerCase()]: updatedFields.password!
        }));
      }
    }

    if (currentUser && currentUser.id === userId) {
      setCurrentUser(prev => {
        if (!prev) return null;
        const newRole = updatedFields.role !== undefined ? updatedFields.role : prev.role;
        return {
          ...prev,
          fullName: updatedFields.fullName,
          role: newRole,
          licenseExpiresAt: newRole === 'Admin' ? undefined : (updatedFields.licenseExpiresAt !== undefined ? updatedFields.licenseExpiresAt : prev.licenseExpiresAt)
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

  // Handler: Export Database (JSON Backup)
  const handleExportBackup = () => {
    const backupData = {
      yurt_name: dormitoryName,
      yurt_students: students,
      yurt_rooms: rooms,
      yurt_logs: logs,
      yurt_menu: menu,
      yurt_meal_logs: mealLogs,
      yurt_payments: payments,
      yurt_issues: issues,
      yurt_license: licenseInfo,
      yurt_used_licenses: usedLicenses
    };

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

  // Handler: Import Database (JSON Restore)
  const handleImportBackup = (jsonData: string) => {
    try {
      const data = JSON.parse(jsonData);
      if (!data || (data.yurt_students === undefined && data.yurt_rooms === undefined)) {
        return { success: false, error: 'Yüklenen dosya geçerli bir yedek yapısına sahip değil.' };
      }

      if (data.yurt_name !== undefined) {
        setDormitoryName(data.yurt_name);
      }
      if (data.yurt_students !== undefined) {
        setStudents(data.yurt_students);
      }
      if (data.yurt_rooms !== undefined) {
        setRooms(data.yurt_rooms);
      }
      if (data.yurt_logs !== undefined) {
        setLogs(data.yurt_logs);
      }
      if (data.yurt_menu !== undefined) {
        setMenu(data.yurt_menu);
      }
      if (data.yurt_meal_logs !== undefined) {
        setMealLogs(data.yurt_meal_logs);
      }
      if (data.yurt_payments !== undefined) {
        setPayments(data.yurt_payments);
      }
      if (data.yurt_issues !== undefined) {
        setIssues(data.yurt_issues);
      }
      if (data.yurt_license !== undefined) {
        setLicenseInfo(data.yurt_license);
      }
      if (data.yurt_used_licenses !== undefined) {
        setUsedLicenses(data.yurt_used_licenses);
      }

      return { success: true };
    } catch (err) {
      return { success: false, error: 'Dosya okunurken veya ayrıştırılırken hata oluştu.' };
    }
  };

  // Handler: Add Student
  const handleAddStudent = (newStudentData: Omit<Student, 'id'>) => {
    const newId = 's_' + Date.now();
    const newStudent: Student = {
      ...newStudentData,
      id: newId
    };

    setStudents(prev => [...prev, newStudent]);

    // Increment Room currentCount
    setRooms(prevRooms => prevRooms.map(room => {
      if (room.roomNumber === newStudent.roomNumber) {
        return { ...room, currentCount: room.currentCount + 1 };
      }
      return room;
    }));
  };

  // Handler: Edit Student
  const handleEditStudent = (updatedStudent: Student) => {
    // Find previous student to see if room number changed
    const prevStudent = students.find(s => s.id === updatedStudent.id);
    
    setStudents(prev => prev.map(s => s.id === updatedStudent.id ? updatedStudent : s));

    if (prevStudent && prevStudent.roomNumber !== updatedStudent.roomNumber) {
      setRooms(prevRooms => prevRooms.map(room => {
        // Decrement old room
        if (room.roomNumber === prevStudent.roomNumber) {
          return { ...room, currentCount: Math.max(0, room.currentCount - 1) };
        }
        // Increment new room
        if (room.roomNumber === updatedStudent.roomNumber) {
          return { ...room, currentCount: room.currentCount + 1 };
        }
        return room;
      }));
    }
  };

  // Handler: Delete Student
  const handleDeleteStudent = (id: string) => {
    const studentToDelete = students.find(s => s.id === id);
    if (!studentToDelete) return;

    setStudents(prev => prev.filter(s => s.id !== id));

    // Decrement Room count
    setRooms(prevRooms => prevRooms.map(room => {
      if (room.roomNumber === studentToDelete.roomNumber) {
        return { ...room, currentCount: Math.max(0, room.currentCount - 1) };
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
      notes
    };

    setLogs(prev => [...prev, newLog]);
  };

  // Handler: Delete Entry/Exit Log
  const handleDeleteLog = (id: string) => {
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
      currentCount: 0
    };

    setRooms(prev => [...prev, newRoom]);
  };

  // Handler: Update Room Status (Mevcut, Bakımda)
  const handleUpdateRoomStatus = (id: string, status: 'Mevcut' | 'Dolu' | 'Bakımda') => {
    setRooms(prev => prev.map(room => room.id === id ? { ...room, status } : room));
  };

  // Handler: Delete Room
  const handleDeleteRoom = (id: string) => {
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
      mealType
    };

    setMealLogs(prev => [...prev, newMealLog]);
  };

  // Handler: Update Weekly Meal Menu
  const handleUpdateMenu = (updatedMenuDay: MealMenu) => {
    setMenu(prev => prev.map(day => day.id === updatedMenuDay.id ? updatedMenuDay : day));
  };

  // Handler: Add Payment
  const handleAddPayment = (newPaymentData: Omit<Payment, 'id' | 'date'>) => {
    const date = new Date();
    const formattedDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

    const newPayment: Payment = {
      ...newPaymentData,
      id: 'pay_' + Date.now(),
      date: formattedDate
    };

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
      date: formattedDate
    }));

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
      id: 'ex_' + Date.now()
    };
    setExpenses(prev => [...prev, newExpense]);
  };

  // Handler: Delete Expense
  const handleDeleteExpense = (id: string) => {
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
      date: formattedDate
    };

    setIssues(prev => [...prev, newIssue]);
  };

  // Handler: Update Issue Status (Yeni, İşlemde, Çözüldü)
  const handleUpdateIssueStatus = (id: string, status: 'Yeni' | 'İşlemde' | 'Çözüldü', comment?: string) => {
    setIssues(prev => prev.map(issue => {
      if (issue.id === id) {
        return { ...issue, status, comment: comment || issue.comment };
      }
      return issue;
    }));
  };

  // Handler: Delete Issue
  const handleDeleteIssue = (id: string) => {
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
