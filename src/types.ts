export type Role = 'super_admin' | 'manager' | 'accounting' | 'reception' | 'technical';

export interface Student {
  id: string;
  property_id?: number;
  tcNo: string;
  name: string;
  surname: string;
  phone: string;
  email: string;
  roomNumber: string;
  bedNo?: number;
  registrationDate?: string;
  checkInDate?: string;
  checkOutDate?: string;
  bloodType?: string;
  guardianName: string;
  guardianPhone: string;
  emergencyName?: string;
  emergencyPhone?: string;
  balance: number;
  status: 'Aktif' | 'Pasif';
  university?: string;
  department?: string;
  healthNotes?: string;
  address?: string;
  notes?: string;
}

export interface StudentLog {
  id: string;
  property_id?: number;
  studentId: string;
  studentName: string;
  time?: string;
  date?: string;
  timestamp?: string;
  type: 'giriş' | 'çıkış';
  isLate?: boolean;
  notes?: string;
  note?: string;
}

export interface Room {
  id: string;
  property_id?: number;
  roomNumber: string;
  capacity: number;
  currentCount: number;
  block: string;
  floor: number;
  price: number;
  priceType?: 'Günlük' | 'Aylık' | '6 Aylık';
  status: 'Mevcut' | 'Dolu' | 'Bakımda';
}

export interface Bed {
  id: string;
  property_id?: number;
  room_id: string;
  roomNumber: string;
  bedNo: number;
  status: 'empty' | 'occupied' | 'reserved';
}

export interface MealMenu {
  id: string;
  property_id?: number;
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
  property_id?: number;
  studentId: string;
  studentName: string;
  timestamp?: string;
  time?: string;
  date?: string;
  mealType?: 'Sabah' | 'Öğle' | 'Akşam';
  type?: string;
}

export interface Payment {
  id: string;
  property_id?: number;
  studentId: string;
  studentName: string;
  amount: number;
  date: string;
  dueDate?: string;
  status: 'Ödendi' | 'Bekliyor' | 'Gecikti';
  month: string;
  type?: string;
  receiptNo?: string;
}

export interface Issue {
  id: string;
  property_id?: number;
  studentId: string;
  studentName: string;
  roomNumber: string;
  title: string;
  description: string;
  category: 'Tesisat' | 'Elektrik' | 'Isıtma' | 'İnternet' | 'Temizlik' | 'Diğer';
  status: 'Yeni' | 'İşlemde' | 'Çözüldü';
  date: string;
  comment?: string;
  priority?: string;
}

export interface Contract {
  id: string;
  property_id?: number;
  studentId: string;
  studentName: string;
  startDate: string;
  endDate: string;
  amount: number;
  deposit: number;
  terms?: string;
  status: 'Aktif' | 'Sona Erdi' | 'İptal';
  createdAt?: string;
}

export interface Expense {
  id: string;
  property_id?: number;
  category: 'Elektrik' | 'Su' | 'Doğalgaz' | 'Personel' | 'Temizlik' | 'Yemekhane' | 'Diğer';
  title: string;
  amount: number;
  date: string;
  notes?: string;
}

export interface Asset {
  id: string;
  property_id?: number;
  roomNumber: string;
  name: string;
  category: string;
  quantity: number;
  condition: string;
  assignedTo?: string;
  date?: string;
  notes?: string;
}

export interface MaintenanceRequest {
  id: string;
  property_id?: number;
  roomNumber: string;
  title: string;
  description: string;
  category: string;
  priority: 'Düşük' | 'Normal' | 'Yüksek';
  status: 'Yeni' | 'İşlemde' | 'Çözüldü';
  assignedTo?: string;
  reportedBy?: string;
  date?: string;
  resolvedAt?: string;
}

export interface LeaveRequest {
  id: string;
  property_id?: number;
  studentId: string;
  studentName: string;
  type: string;
  startDate: string;
  endDate: string;
  reason?: string;
  status: 'Bekliyor' | 'Onaylandı' | 'Reddedildi';
  approvedBy?: string;
  createdAt?: string;
}

export interface Announcement {
  id: string;
  property_id?: number;
  title: string;
  content: string;
  date: string;
  active: boolean;
}

export interface TeamUser {
  id: number;
  username: string;
  email?: string;
  fullName: string;
  role: Role;
  status: string;
  createdAt: string;
  password?: string;
}

export interface AppUser {
  id: number | string;
  username: string;
  email?: string;
  fullName: string;
  role: Role | 'Admin' | 'Personel';
  property_id?: number | null;
  createdAt?: string;
  status?: string;
  password?: string;
  email_verified?: boolean;
  mustChangePassword?: boolean;
}

export interface PlanRequest {
  id: number;
  property_id: number;
  requested_plan: string;
  request_type: 'upgrade' | 'downgrade';
  note: string | null;
  status: 'pending' | 'contacted' | 'closed';
  admin_note: string | null;
  created_at: string;
  handled_at: string | null;
  property_name?: string;
  property_code?: string;
  property_email?: string;
  current_plan?: string;
}

export interface LicenseSummary {
  id?: number;
  plan: string;
  planName: string;
  startDate: string | null;
  endDate: string | null;
  maxBeds: number;
  maxBranches: number;
  originalMaxBeds?: number;
  originalMaxBranches?: number;
  daysRemaining: number;
  expired: boolean;
  hasFullAccess?: boolean;
  tempFullAccessActive?: boolean;
  tempFullAccessUntil?: string | null;
  tempFullAccessGrantedBy?: string | null;
  tempFullAccessReason?: string | null;
  tempFullAccessRemainingSeconds?: number;
}

export interface Property {
  id: number;
  name: string;
  code: string;
  email: string;
  phone?: string;
  address?: string;
  city?: string;
  logoUrl?: string;
  status: 'active' | 'suspended';
  createdAt: string;
}

export interface SuperProperty extends Property {
  license: LicenseSummary;
  students: number;
  rooms: number;
  bedCapacity: number;
  occupiedBeds: number;
  adminUserId?: number | null;
  adminUsername?: string | null;
  adminFullName?: string | null;
  adminEmail?: string | null;
  adminPhone?: string | null;
}

export interface ImpersonationInfo {
  adminId: number;
  adminEmail: string;
  targetEmail: string | null;
  targetName: string;
  expiresAt: number;
}

export interface SessionData {
  user: AppUser;
  property: Property | null;
  license: LicenseSummary | null;
  mustChangePassword?: boolean;
  impersonation?: ImpersonationInfo | null;
}

export interface SiteSettings {
  siteName: string;
  siteSubtitle: string;
  whatsapp: string;
  email: string;
  phone: string;
  address: string;
  workingHours: string;
  about: string;
  kvkk_text: string;
  cookie_policy_text: string;
  privacy_policy_text: string;
  terms_text: string;
  [key: string]: string;
}

export interface PlanDef {
  key: string;
  name: string;
  days: number;
  maxBeds: number;
  maxBranches: number;
}

export interface LicenseInfo {
  key: string;
  type: '1-Ay' | '3-Ay' | '6-Ay' | '1-Yıl' | 'Deneme';
  activatedAt: string;
  expiresAt: string;
  isValid: boolean;
}
