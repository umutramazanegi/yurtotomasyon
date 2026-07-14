import { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Overview from './components/Overview';
import Students from './components/Students';
import Rooms from './components/Rooms';
import Cafeteria from './components/Cafeteria';
import Payments from './components/Payments';
import Issues from './components/Issues';
import SetupGuide from './components/SetupGuide';

import { Student, Room, StudentLog, MealMenu, MealLog, Payment, Issue } from './types';
import { 
  initialStudents, 
  initialRooms, 
  initialStudentLogs, 
  initialMealMenu, 
  initialMealLogs, 
  initialPayments, 
  initialIssues 
} from './data';

export default function App() {
  const [activeTab, setActiveTab] = useState('overview');
  const [dormitoryName, setDormitoryName] = useState<string>(() => {
    const saved = localStorage.getItem('yurt_name');
    return saved || 'Hisar Yurdu';
  });

  // Load from LocalStorage or fallback to initial data
  const [students, setStudents] = useState<Student[]>(() => {
    const saved = localStorage.getItem('yurt_students');
    return saved ? JSON.parse(saved) : initialStudents;
  });

  const [rooms, setRooms] = useState<Room[]>(() => {
    const saved = localStorage.getItem('yurt_rooms');
    return saved ? JSON.parse(saved) : initialRooms;
  });

  const [logs, setLogs] = useState<StudentLog[]>(() => {
    const saved = localStorage.getItem('yurt_logs');
    return saved ? JSON.parse(saved) : initialStudentLogs;
  });

  const [menu, setMenu] = useState<MealMenu[]>(() => {
    const saved = localStorage.getItem('yurt_menu');
    return saved ? JSON.parse(saved) : initialMealMenu;
  });

  const [mealLogs, setMealLogs] = useState<MealLog[]>(() => {
    const saved = localStorage.getItem('yurt_meal_logs');
    return saved ? JSON.parse(saved) : initialMealLogs;
  });

  const [payments, setPayments] = useState<Payment[]>(() => {
    const saved = localStorage.getItem('yurt_payments');
    return saved ? JSON.parse(saved) : initialPayments;
  });

  const [issues, setIssues] = useState<Issue[]>(() => {
    const saved = localStorage.getItem('yurt_issues');
    return saved ? JSON.parse(saved) : initialIssues;
  });

  // Save to LocalStorage whenever states change
  useEffect(() => {
    localStorage.setItem('yurt_students', JSON.stringify(students));
  }, [students]);

  useEffect(() => {
    localStorage.setItem('yurt_rooms', JSON.stringify(rooms));
  }, [rooms]);

  useEffect(() => {
    localStorage.setItem('yurt_logs', JSON.stringify(logs));
  }, [logs]);

  useEffect(() => {
    localStorage.setItem('yurt_menu', JSON.stringify(menu));
  }, [menu]);

  useEffect(() => {
    localStorage.setItem('yurt_meal_logs', JSON.stringify(mealLogs));
  }, [mealLogs]);

  useEffect(() => {
    localStorage.setItem('yurt_payments', JSON.stringify(payments));
  }, [payments]);

  useEffect(() => {
    localStorage.setItem('yurt_issues', JSON.stringify(issues));
  }, [issues]);

  useEffect(() => {
    localStorage.setItem('yurt_name', dormitoryName);
  }, [dormitoryName]);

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
          />
        );
      case 'issues':
        return (
          <Issues 
            issues={issues} 
            students={students} 
            onAddIssue={handleAddIssue} 
            onUpdateIssueStatus={handleUpdateIssueStatus} 
          />
        );
      case 'setup':
        return <SetupGuide />;
      default:
        return <div>Gösterim Hatası</div>;
    }
  };

  return (
    <div id="app-root" className="min-h-screen bg-slate-50/50 flex">
      {/* Sidebar Navigation */}
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} dormitoryName={dormitoryName} setDormitoryName={setDormitoryName} />

      {/* Main Content Pane */}
      <main id="main-content-pane" className="flex-1 p-8 overflow-y-auto h-screen">
        {renderContent()}
      </main>
    </div>
  );
}
