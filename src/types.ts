export interface Student {
  id: string;
  tcNo: string;
  name: string;
  surname: string;
  phone: string;
  email: string;
  roomNumber: string;
  guardianName: string;
  guardianPhone: string;
  balance: number;
  status: 'Aktif' | 'Pasif';
}

export interface StudentLog {
  id: string;
  studentId: string;
  studentName: string;
  timestamp: string;
  type: 'giriş' | 'çıkış';
  notes?: string;
}

export interface Room {
  id: string;
  roomNumber: string;
  capacity: number;
  currentCount: number;
  block: string;
  floor: number;
  price: number;
  status: 'Mevcut' | 'Dolu' | 'Bakımda';
}

export interface MealMenu {
  id: string;
  date: string;
  dayName: string;
  soup: string;
  mainCourse: string;
  sideDish: string;
  dessertOrFruit: string;
  active: boolean;
}

export interface MealLog {
  id: string;
  studentId: string;
  studentName: string;
  timestamp: string;
  mealType: 'Sabah' | 'Öğle' | 'Akşam';
}

export interface Payment {
  id: string;
  studentId: string;
  studentName: string;
  amount: number;
  date: string;
  status: 'Ödendi' | 'Bekliyor' | 'Gecikti';
  month: string;
}

export interface Issue {
  id: string;
  studentId: string;
  studentName: string;
  roomNumber: string;
  title: string;
  description: string;
  category: 'Tesisat' | 'Elektrik' | 'Isıtma' | 'İnternet' | 'Temizlik' | 'Diğer';
  status: 'Yeni' | 'İşlemde' | 'Çözüldü';
  date: string;
  comment?: string;
}

export interface LicenseInfo {
  key: string;
  type: '1-Ay' | '3-Ay' | '6-Ay' | '1-Yıl' | 'Deneme';
  activatedAt: string;
  expiresAt: string;
  isValid: boolean;
}

export interface AppUser {
  id: string;
  username: string;
  fullName: string;
  role: 'Admin' | 'Personel';
  createdAt: string;
  licenseExpiresAt?: string;
}

export interface Expense {
  id: string;
  category: 'Elektrik' | 'Su' | 'Doğalgaz' | 'Personel' | 'Temizlik' | 'Yemekhane' | 'Diğer';
  title: string;
  amount: number;
  date: string;
  notes?: string;
}


