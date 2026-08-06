export interface Student {
  id: string;
  userId?: string;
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
  userId?: string;
  studentId: string;
  studentName: string;
  timestamp: string;
  type: 'giriş' | 'çıkış';
  notes?: string;
}

export interface Room {
  id: string;
  userId?: string;
  roomNumber: string;
  capacity: number;
  currentCount: number;
  block: string;
  floor: number;
  price: number;
  priceType?: 'Günlük' | 'Aylık' | '6 Aylık';
  status: 'Mevcut' | 'Dolu' | 'Bakımda';
}

export interface MealMenu {
  id: string;
  userId?: string;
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
  userId?: string;
  studentId: string;
  studentName: string;
  timestamp: string;
  mealType: 'Sabah' | 'Öğle' | 'Akşam';
}

export interface Payment {
  id: string;
  userId?: string;
  studentId: string;
  studentName: string;
  amount: number;
  date: string;
  status: 'Ödendi' | 'Bekliyor' | 'Gecikti';
  month: string;
}

export interface Issue {
  id: string;
  userId?: string;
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
  storageQuotaMB?: number; // 0 or undefined = Sınırsız (Unlimited)
  password?: string;
}

export interface TableStorageStat {
  tableName: string;
  rowCount: number;
  sizeKB: number;
  sizeMB: number;
}

export interface UserStorageStat {
  userId: string;
  username: string;
  fullName: string;
  role: string;
  usedKB: number;
  usedMB: number;
  quotaMB: number; // 0 means Unlimited
  percentage: number;
}

export interface DatabaseStorageOverview {
  totalSizeMB: number;
  totalSizeKB: number;
  unallocatedSpaceMB: number;
  reservedSpaceMB: number;
  tables: TableStorageStat[];
  userStats: UserStorageStat[];
}

export interface Expense {
  id: string;
  userId?: string;
  category: 'Elektrik' | 'Su' | 'Doğalgaz' | 'Personel' | 'Temizlik' | 'Yemekhane' | 'Diğer';
  title: string;
  amount: number;
  date: string;
  notes?: string;
}


