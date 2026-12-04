import express from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';
import Database from 'better-sqlite3';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import PDFDocument from 'pdfkit';
import dotenv from 'dotenv';

dotenv.config();

/* =========================================================================
 *  POLIMERSOFT APART & YURT YONETIMI - Multi-tenant SQLite backend
 * ========================================================================= */

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), 'data');
const DB_PATH = process.env.DB_PATH || path.join(DATA_DIR, 'apart.db');
const SESSION_SECRET = process.env.SESSION_SECRET || 'polimersoft-session-secret-change-me';
const COOKIE_SECURE = process.env.COOKIE_SECURE === '1';
const SUPER_ADMIN_PASSWORD = process.env.SUPER_ADMIN_PASSWORD || 'Polimersoft.2587';
const SUPER_ADMIN_EMAIL = process.env.SUPER_ADMIN_EMAIL || 'super@polimersoft.com';

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

/* ------------------------------ Helpers ------------------------------ */

const pad = (n: number) => String(n).padStart(2, '0');
function ymd(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function todayStr(): string {
  return ymd(new Date());
}
function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() + days);
  return ymd(d);
}
function daysLeft(endDate: string): number {
  const end = new Date(`${endDate}T00:00:00`);
  const today = new Date(`${todayStr()}T00:00:00`);
  return Math.ceil((end.getTime() - today.getTime()) / 86400000);
}
function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${crypto.randomBytes(3).toString('hex')}`;
}
function propCode(): string {
  return 'PLM-' + crypto.randomBytes(3).toString('hex').toUpperCase();
}
function hashPassword(pw: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(pw, salt, 64).toString('hex');
  return `s1:${salt}:${hash}`;
}
function verifyPassword(pw: string, stored: string): boolean {
  try {
    const [v, salt, hash] = (stored || '').split(':');
    if (v !== 's1' || !salt || !hash) return false;
    const test = crypto.scryptSync(pw, salt, 64).toString('hex');
    return crypto.timingSafeEqual(Buffer.from(test, 'hex'), Buffer.from(hash, 'hex'));
  } catch {
    return false;
  }
}

/* ------------------------------ Session ------------------------------ */

interface SessionUser {
  id: number;
  username: string;
  email: string | null;
  fullName: string;
  role: string;
  property_id: number | null;
  status: string;
}

function signToken(payload: Record<string, unknown>): string {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}
function verifyToken(token: string): any | null {
  try {
    const [body, sig] = token.split('.');
    if (!body || !sig) return null;
    const expected = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
    if (expected.length !== sig.length) return null;
    if (!crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) return null;
    const data = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!data.exp || data.exp < Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}
function parseCookies(req: express.Request): Record<string, string> {
  const out: Record<string, string> = {};
  (req.headers.cookie || '').split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > -1) out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  });
  return out;
}
function setSession(res: express.Response, user: SessionUser): void {
  const token = signToken({ uid: user.id, exp: Date.now() + 1000 * 60 * 60 * 24 * 14 });
  const flags = ['HttpOnly', 'Path=/', 'SameSite=Lax', 'Max-Age=' + 60 * 60 * 24 * 14];
  if (COOKIE_SECURE) flags.push('Secure');
  res.setHeader('Set-Cookie', `yurt_session=${token}; ${flags.join('; ')}`);
}
function clearSession(res: express.Response): void {
  res.setHeader('Set-Cookie', 'yurt_session=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax');
}
function currentUser(req: express.Request): SessionUser | null {
  const token = parseCookies(req)['yurt_session'];
  if (!token) return null;
  const data = verifyToken(token);
  if (!data?.uid) return null;
  const user = db.prepare('SELECT * FROM Users WHERE id = ?').get(data.uid) as SessionUser | undefined;
  if (!user || user.status === 'disabled') return null;
  return user;
}

/* ------------------------------ Licenses ------------------------------ */

interface PlanDef {
  key: string;
  name: string;
  days: number;
  maxBeds: number; // -1 = unlimited
  maxBranches: number;
}
const PLANS: Record<string, PlanDef> = {
  trial: { key: 'trial', name: 'Deneme', days: 7, maxBeds: 30, maxBranches: 1 },
  monthly: { key: 'monthly', name: 'Aylık', days: 30, maxBeds: 100, maxBranches: 1 },
  quarterly: { key: 'quarterly', name: '3 Aylık', days: 90, maxBeds: 250, maxBranches: 2 },
  semiannual: { key: 'semiannual', name: '6 Aylık', days: 180, maxBeds: 500, maxBranches: 5 },
  yearly: { key: 'yearly', name: 'Yıllık', days: 365, maxBeds: -1, maxBranches: -1 },
};
const PLAN_LIST = Object.values(PLANS);

function latestLicense(propertyId: number): any | null {
  return db.prepare('SELECT * FROM Licenses WHERE property_id = ? ORDER BY id DESC LIMIT 1').get(propertyId) || null;
}
function licenseInfo(propertyId: number) {
  const lic = latestLicense(propertyId);
  if (!lic) {
    return { plan: 'none', planName: 'Lisans Yok', startDate: null, endDate: null, maxBeds: 0, maxBranches: 0, daysRemaining: -1, expired: true };
  }
  const left = daysLeft(lic.endDate);
  return {
    id: lic.id,
    plan: lic.plan,
    planName: PLANS[lic.plan]?.name || lic.plan,
    startDate: lic.startDate,
    endDate: lic.endDate,
    maxBeds: lic.maxBeds,
    maxBranches: lic.maxBranches,
    daysRemaining: left,
    expired: left < 0,
  };
}

/* ------------------------------ Schema ------------------------------ */

db.exec(`
CREATE TABLE IF NOT EXISTS Properties (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  code TEXT UNIQUE NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  address TEXT,
  city TEXT,
  logoUrl TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  createdAt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS Users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  property_id INTEGER,
  email TEXT,
  username TEXT UNIQUE NOT NULL,
  fullName TEXT NOT NULL,
  role TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  createdAt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS Licenses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  property_id INTEGER NOT NULL,
  plan TEXT NOT NULL,
  startDate TEXT NOT NULL,
  endDate TEXT NOT NULL,
  maxBeds INTEGER NOT NULL DEFAULT 0,
  maxBranches INTEGER NOT NULL DEFAULT 1,
  amount REAL,
  note TEXT,
  createdAt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS SiteSettings (
  keyName TEXT PRIMARY KEY,
  value TEXT
);

CREATE TABLE IF NOT EXISTS Settings (
  property_id INTEGER NOT NULL,
  keyName TEXT NOT NULL,
  value TEXT,
  PRIMARY KEY (property_id, keyName)
);

CREATE TABLE IF NOT EXISTS Students (
  id TEXT PRIMARY KEY,
  property_id INTEGER NOT NULL,
  tcNo TEXT, name TEXT, surname TEXT, phone TEXT, email TEXT,
  roomNumber TEXT, bedNo INTEGER,
  registrationDate TEXT, checkInDate TEXT, checkOutDate TEXT,
  bloodType TEXT, guardianName TEXT, guardianPhone TEXT,
  emergencyName TEXT, emergencyPhone TEXT,
  status TEXT DEFAULT 'Aktif', balance REAL DEFAULT 0,
  university TEXT, department TEXT, healthNotes TEXT, address TEXT, notes TEXT
);

CREATE TABLE IF NOT EXISTS Rooms (
  id TEXT PRIMARY KEY,
  property_id INTEGER NOT NULL,
  roomNumber TEXT, capacity INTEGER, currentCount INTEGER DEFAULT 0,
  block TEXT, floor INTEGER, price REAL, priceType TEXT, status TEXT DEFAULT 'Mevcut'
);

CREATE TABLE IF NOT EXISTS Beds (
  id TEXT PRIMARY KEY,
  property_id INTEGER NOT NULL,
  room_id TEXT, roomNumber TEXT, bedNo INTEGER,
  status TEXT DEFAULT 'empty'
);

CREATE TABLE IF NOT EXISTS Contracts (
  id TEXT PRIMARY KEY,
  property_id INTEGER NOT NULL,
  studentId TEXT, studentName TEXT,
  startDate TEXT, endDate TEXT, amount REAL, deposit REAL,
  terms TEXT, status TEXT DEFAULT 'Aktif', createdAt TEXT
);

CREATE TABLE IF NOT EXISTS Payments (
  id TEXT PRIMARY KEY,
  property_id INTEGER NOT NULL,
  studentId TEXT, studentName TEXT, amount REAL,
  date TEXT, dueDate TEXT, status TEXT DEFAULT 'Bekliyor',
  month TEXT, type TEXT, receiptNo TEXT
);

CREATE TABLE IF NOT EXISTS Expenses (
  id TEXT PRIMARY KEY,
  property_id INTEGER NOT NULL,
  category TEXT, title TEXT, amount REAL, date TEXT, notes TEXT
);

CREATE TABLE IF NOT EXISTS Issues (
  id TEXT PRIMARY KEY,
  property_id INTEGER NOT NULL,
  studentId TEXT, studentName TEXT, roomNumber TEXT,
  title TEXT, description TEXT, category TEXT,
  status TEXT DEFAULT 'Yeni', date TEXT, comment TEXT, priority TEXT
);

CREATE TABLE IF NOT EXISTS MaintenanceRequests (
  id TEXT PRIMARY KEY,
  property_id INTEGER NOT NULL,
  roomNumber TEXT, title TEXT, description TEXT, category TEXT,
  priority TEXT DEFAULT 'Normal', status TEXT DEFAULT 'Yeni',
  assignedTo TEXT, reportedBy TEXT, date TEXT, resolvedAt TEXT
);

CREATE TABLE IF NOT EXISTS Assets (
  id TEXT PRIMARY KEY,
  property_id INTEGER NOT NULL,
  roomNumber TEXT, name TEXT, category TEXT, quantity INTEGER DEFAULT 1,
  condition TEXT DEFAULT 'Sağlam', assignedTo TEXT, date TEXT, notes TEXT
);

CREATE TABLE IF NOT EXISTS StudentLogs (
  id TEXT PRIMARY KEY,
  property_id INTEGER NOT NULL,
  studentId TEXT, studentName TEXT, type TEXT, time TEXT, date TEXT,
  isLate INTEGER DEFAULT 0, note TEXT
);

CREATE TABLE IF NOT EXISTS LeaveRequests (
  id TEXT PRIMARY KEY,
  property_id INTEGER NOT NULL,
  studentId TEXT, studentName TEXT, type TEXT,
  startDate TEXT, endDate TEXT, reason TEXT,
  status TEXT DEFAULT 'Bekliyor', approvedBy TEXT, createdAt TEXT
);

CREATE TABLE IF NOT EXISTS Announcements (
  id TEXT PRIMARY KEY,
  property_id INTEGER NOT NULL,
  title TEXT, content TEXT, date TEXT, active INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS MealMenu (
  id TEXT PRIMARY KEY,
  property_id INTEGER NOT NULL,
  date TEXT, dayName TEXT, soup TEXT, mainCourse TEXT,
  sideDish TEXT, dessertOrFruit TEXT, active INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS MealLogs (
  id TEXT PRIMARY KEY,
  property_id INTEGER NOT NULL,
  studentId TEXT, studentName TEXT, time TEXT, type TEXT, date TEXT
);
`);

/* ------------------------------ Seed ------------------------------ */

const DEFAULT_SITE_SETTINGS: Record<string, string> = {
  siteName: 'Polimersoft',
  siteSubtitle: 'Apart & Yurt Yönetim Sistemi',
  whatsapp: '905000000000',
  email: 'info@polimersoft.com',
  phone: '+90 500 000 00 00',
  address: 'İstanbul, Türkiye',
  workingHours: 'Hafta içi 09:00 - 18:00',
  about:
    'Polimersoft, apart ve yurt işletmelerinin günlük operasyonunu tek panelde toplayan bir yönetim yazılımıdır. Oda ve yatak takibinden taksitlere, giriş-çıkış kayıtlarından bakım taleplerine kadar işletmenin ihtiyaç duyduğu her şey aynı yerde durur. Amacımız, işletmecilere defter ve tablo karmaşası yerine sakin ve okunur bir çalışma alanı bırakmak.',
  kvkk_text:
    '6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamında veri sorumlusu Polimersoft’tur. Platform üzerinden işlenen kişisel veriler; barınma hizmetinin kurulması, sözleşmenin ifası, ödeme takibi ve yasal yükümlülüklerin yerine getirilmesi amacıyla işlenir. İlgili kişiler, Kanun’un 11. maddesi kapsamındaki haklarını info@polimersoft.com adresine yazarak kullanabilir. Veriler yalnızca hizmetin gerektirdiği süre boyunca ve yasal saklama süreleri kadar tutulur; üçüncü kişilerle reklam amacıyla paylaşılmaz.',
  cookie_policy_text:
    'Sitemizde oturum yönetimi ve güvenlik için zorunlu çerezler kullanılır. Onayınız hâlinde, deneyimi iyileştirmek amacıyla analitik çerezler de çalıştırılabilir. Çerez tercihlerinizi istediğiniz zaman sayfa altındaki “Çerez Ayarları” bağlantısından değiştirebilirsiniz. Zorunlu çerezler devre dışı bırakıldığında giriş gibi temel işlevler çalışmayabilir.',
  privacy_policy_text:
    'Veri sorumlusu Polimersoft’tur. Kişisel veriler yalnızca hizmetin sunulması, sözleşmenin ifası ve yasal yükümlülükler için işlenir. Verilere erişim, yetkilendirilmiş personelle sınırlıdır. İşletme hesabınız silindiğinde, yasal saklama yükümlülüğü bulunmayan kayıtlar makul süre içinde silinir. Talepleriniz için info@polimersoft.com adresine yazabilirsiniz.',
  terms_text:
    'Polimersoft hizmetini kullanırken hesap bilgilerinizin doğruluğundan ve gizliliğinden siz sorumlusunuz. Platform, barınma hizmetinin kendisini sunmaz; işletmenizin operasyonunu yönetmesine yardımcı olur. Lisans süresi boyunca hizmete erişim sağlanır. Hizmetin kötüye kullanımı, tersine mühendislik veya üçüncü kişilere yetkisiz erişim sağlanması hâlinde hesap askıya alınabilir.',
};

function upsertSiteSetting(key: string, value: string) {
  db.prepare(
    'INSERT INTO SiteSettings (keyName, value) VALUES (?, ?) ON CONFLICT(keyName) DO UPDATE SET value = excluded.value'
  ).run(key, value);
}

if ((db.prepare('SELECT COUNT(*) c FROM SiteSettings').get() as any).c === 0) {
  for (const [k, v] of Object.entries(DEFAULT_SITE_SETTINGS)) upsertSiteSetting(k, v);
}

function createProperty(input: {
  name: string;
  email: string;
  phone?: string;
  address?: string;
  city?: string;
  code?: string;
  plan?: string;
  days?: number;
}): number {
  const now = new Date().toISOString();
  let code = input.code || propCode();
  while (db.prepare('SELECT id FROM Properties WHERE code = ?').get(code)) code = propCode();
  const info = db
    .prepare(
      'INSERT INTO Properties (name, code, email, phone, address, city, status, createdAt) VALUES (?,?,?,?,?,?,?,?)'
    )
    .run(input.name, code, input.email, input.phone || '', input.address || '', input.city || '', 'active', now);
  const propertyId = Number(info.lastInsertRowid);
  const plan = PLANS[input.plan || 'trial'] || PLANS.trial;
  const days = input.days || plan.days;
  const start = todayStr();
  db.prepare(
    'INSERT INTO Licenses (property_id, plan, startDate, endDate, maxBeds, maxBranches, createdAt) VALUES (?,?,?,?,?,?,?)'
  ).run(propertyId, plan.key, start, addDays(start, days), plan.maxBeds, plan.maxBranches, now);
  db.prepare('INSERT OR REPLACE INTO Settings (property_id, keyName, value) VALUES (?,?,?)').run(
    propertyId,
    'dormitoryName',
    JSON.stringify(input.name)
  );
  return propertyId;
}

if ((db.prepare('SELECT COUNT(*) c FROM Users').get() as any).c === 0) {
  const now = new Date().toISOString();
  db.prepare(
    'INSERT INTO Users (property_id, email, username, fullName, role, password_hash, status, createdAt) VALUES (?,?,?,?,?,?,?,?)'
  ).run(null, SUPER_ADMIN_EMAIL, 'superadmin', 'Polimersoft Süper Admin', 'super_admin', hashPassword(SUPER_ADMIN_PASSWORD), 'active', now);
}

// Demo tenant is opt-in only (SEED_DEMO=1); production installs start clean.
if (process.env.SEED_DEMO === '1' && (db.prepare('SELECT COUNT(*) c FROM Properties').get() as any).c === 0) {
  const now = new Date().toISOString();
  const demoProp = createProperty({
    name: 'Polimersoft Demo Yurdu',
    email: 'demo@polimersoft.com',
    city: 'İstanbul',
    plan: 'yearly',
  });
  db.prepare(
    'INSERT INTO Users (property_id, email, username, fullName, role, password_hash, status, createdAt) VALUES (?,?,?,?,?,?,?,?)'
  ).run(demoProp, 'demo@polimersoft.com', 'admin', 'Demo Yurt Müdürü', 'manager', hashPassword('admin'), 'active', now);

  // Demo rooms
  const rooms = [
    ['r1', demoProp, '101', 4, 2, 'A', 1, 4500, 'Aylık', 'Mevcut'],
    ['r2', demoProp, '102', 4, 1, 'A', 1, 150, 'Günlük', 'Mevcut'],
    ['r3', demoProp, '103', 2, 0, 'A', 1, 24000, '6 Aylık', 'Bakımda'],
    ['r4', demoProp, '201', 2, 0, 'A', 2, 6000, 'Aylık', 'Mevcut'],
    ['r5', demoProp, '204', 3, 1, 'A', 2, 27000, '6 Aylık', 'Mevcut'],
    ['r6', demoProp, '301', 1, 1, 'B', 3, 8000, 'Aylık', 'Dolu'],
    ['r7', demoProp, '302', 2, 1, 'B', 3, 200, 'Günlük', 'Mevcut'],
  ];
  const insRoom = db.prepare(
    'INSERT INTO Rooms (id, property_id, roomNumber, capacity, currentCount, block, floor, price, priceType, status) VALUES (?,?,?,?,?,?,?,?,?,?)'
  );
  rooms.forEach((r) => insRoom.run(...(r as any[])));

  const students = [
    ['s1', demoProp, '12345678901', 'Ahmet', 'Yılmaz', '0532 111 2233', 'ahmet@yurt.edu.tr', '101', 'Mehmet Yılmaz', '0532 111 2234', 0, 'Aktif'],
    ['s2', demoProp, '98765432109', 'Burak', 'Şahin', '0544 222 3344', 'burak@yurt.edu.tr', '101', 'Ali Şahin', '0544 222 3345', 1250, 'Aktif'],
    ['s3', demoProp, '45612378923', 'Can', 'Öztürk', '0555 333 4455', 'can@yurt.edu.tr', '102', 'Fatma Öztürk', '0555 333 4456', -2500, 'Aktif'],
    ['s4', demoProp, '78945612387', 'Emre', 'Kılıç', '0533 444 5566', 'emre@yurt.edu.tr', '204', 'Hüseyin Kılıç', '0533 444 5567', 0, 'Aktif'],
    ['s5', demoProp, '32165498754', 'Mert', 'Demir', '0542 555 6677', 'mert@yurt.edu.tr', '302', 'Ayşe Demir', '0542 555 6678', -1500, 'Aktif'],
  ];
  const insStudent = db.prepare(
    'INSERT INTO Students (id, property_id, tcNo, name, surname, phone, email, roomNumber, guardianName, guardianPhone, balance, status, registrationDate) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)'
  );
  students.forEach((s) => insStudent.run(...(s as any[]), todayStr()));

  const payments = [
    ['p1', demoProp, 's1', 'Ahmet Yılmaz', 4500, '2026-07-01', 'Ödendi', 'Temmuz 2026'],
    ['p2', demoProp, 's2', 'Burak Şahin', 4500, '2026-07-03', 'Ödendi', 'Temmuz 2026'],
    ['p3', demoProp, 's3', 'Can Öztürk', 4500, '', 'Bekliyor', 'Temmuz 2026'],
    ['p4', demoProp, 's4', 'Emre Kılıç', 5000, '2026-07-05', 'Ödendi', 'Temmuz 2026'],
    ['p5', demoProp, 's5', 'Mert Demir', 6000, '2026-06-05', 'Gecikti', 'Haziran 2026'],
  ];
  const insPay = db.prepare(
    'INSERT INTO Payments (id, property_id, studentId, studentName, amount, date, status, month, dueDate) VALUES (?,?,?,?,?,?,?,?,?)'
  );
  payments.forEach((p) => insPay.run(...(p as any[]), p[5] || todayStr()));

  const insIssue = db.prepare(
    'INSERT INTO Issues (id, property_id, studentId, studentName, roomNumber, title, description, category, status, date, comment) VALUES (?,?,?,?,?,?,?,?,?,?,?)'
  );
  insIssue.run('i1', demoProp, 's1', 'Ahmet Yılmaz', '101', 'Banyo musluğu sızdırıyor', 'Sıcak su musluğu kapatılsa da su sızıyor.', 'Tesisat', 'Yeni', '2026-07-13', '');
  insIssue.run('i2', demoProp, 's3', 'Can Öztürk', '102', 'İnternet hızı düşük', 'Akşam saatlerinde kopmalar yaşanıyor.', 'İnternet', 'İşlemde', '2026-07-12', '');
  insIssue.run('i3', demoProp, 's4', 'Emre Kılıç', '204', 'Priz çalışmıyor', 'Masa yanındaki çiftli priz enerji vermiyor.', 'Elektrik', 'Çözüldü', '2026-07-10', 'Kablo bağlantısı sıkıldı.');

  const insExpense = db.prepare('INSERT INTO Expenses (id, property_id, category, title, amount, date, notes) VALUES (?,?,?,?,?,?,?)');
  insExpense.run('ex1', demoProp, 'Elektrik', 'A Blok elektrik faturası', 3450, '2026-07-10', '');
  insExpense.run('ex2', demoProp, 'Su', 'Temmuz su gideri', 1280, '2026-07-12', '');
  insExpense.run('ex3', demoProp, 'Personel', 'Personel maaşları', 24000, '2026-07-01', '');

  const menu = [
    ['m1', 'Pazartesi', 'Mercimek Çorbası', 'İzmir Köfte', 'Pirinç Pilavı', 'Kemalpaşa Tatlısı'],
    ['m2', 'Salı', 'Ezogelin Çorbası', 'Tavuk Sote', 'Bulgur Pilavı', 'Mevsim Meyvesi'],
    ['m3', 'Çarşamba', 'Yayla Çorbası', 'Kuru Fasulye', 'Pirinç Pilavı', 'Cacık'],
    ['m4', 'Perşembe', 'Domates Çorbası', 'Fırın Makarna', 'Mevsim Salata', 'Sütlaç'],
    ['m5', 'Cuma', 'Tarhana Çorbası', 'Tas Kebabı', 'Arpa Şehriye Pilavı', 'Revani'],
    ['m6', 'Cumartesi', 'Şehriye Çorbası', 'Tavuk Şinitzel', 'Patates Püresi', 'Puding'],
    ['m7', 'Pazar', 'Brokoli Çorbası', 'Sebzeli Güveç', 'Bulgur Pilavı', 'Mevsim Meyvesi'],
  ];
  const insMenu = db.prepare(
    'INSERT INTO MealMenu (id, property_id, date, dayName, soup, mainCourse, sideDish, dessertOrFruit, active) VALUES (?,?,?,?,?,?,?,?,1)'
  );
  menu.forEach((m) => insMenu.run(m[0], demoProp, m[1], m[1], m[2], m[3], m[4], m[5]));
}

console.log('[db] SQLite hazır:', DB_PATH);

/* ------------------------------ Meal menu seeding ------------------------------ */

const DEFAULT_MENU: [string, string, string, string, string][] = [
  ['Pazartesi', 'Mercimek Çorbası', 'İzmir Köfte', 'Pirinç Pilavı', 'Kemalpaşa Tatlısı'],
  ['Salı', 'Ezogelin Çorbası', 'Tavuk Sote', 'Bulgur Pilavı', 'Mevsim Meyvesi'],
  ['Çarşamba', 'Yayla Çorbası', 'Kuru Fasulye', 'Pirinç Pilavı', 'Cacık'],
  ['Perşembe', 'Domates Çorbası', 'Fırın Makarna', 'Mevsim Salata', 'Sütlaç'],
  ['Cuma', 'Tarhana Çorbası', 'Tas Kebabı', 'Arpa Şehriye Pilavı', 'Revani'],
  ['Cumartesi', 'Şehriye Çorbası', 'Tavuk Şinitzel', 'Patates Püresi', 'Puding'],
  ['Pazar', 'Brokoli Çorbası', 'Sebzeli Güveç', 'Bulgur Pilavı', 'Mevsim Meyvesi'],
];

function seedMenuForProperty(propertyId: number): void {
  const existing = (db.prepare('SELECT COUNT(*) c FROM MealMenu WHERE property_id = ?').get(propertyId) as any).c;
  if (existing > 0) return;
  const ins = db.prepare(
    'INSERT INTO MealMenu (id, property_id, date, dayName, soup, mainCourse, sideDish, dessertOrFruit, active) VALUES (?,?,?,?,?,?,?,?,1)'
  );
  DEFAULT_MENU.forEach((m, i) => {
    ins.run(`m${i + 1}_${propertyId}`, propertyId, m[0], m[0], m[1], m[2], m[3], m[4]);
  });
}

/* ------------------------------ Generic tenancy ------------------------------ */

const TENANT_TABLES: Record<string, { table: string; prefix: string; cols: string[]; beforeCreate?: (req: express.Request, body: any) => void }> = {
  students: {
    table: 'Students',
    prefix: 's',
    cols: ['id', 'tcNo', 'name', 'surname', 'phone', 'email', 'roomNumber', 'bedNo', 'registrationDate', 'checkInDate', 'checkOutDate', 'bloodType', 'guardianName', 'guardianPhone', 'emergencyName', 'emergencyPhone', 'status', 'balance', 'university', 'department', 'healthNotes', 'address', 'notes'],
    beforeCreate: (req, body) => {
      const pid = (req as any).user.property_id as number;
      const lic = licenseInfo(pid);
      if (lic.maxBeds > 0) {
        const c = (db.prepare("SELECT COUNT(*) c FROM Students WHERE property_id = ? AND status = 'Aktif'").get(pid) as any).c;
        if (c >= lic.maxBeds) {
          const err: any = new Error(`Lisans paketiniz en fazla ${lic.maxBeds} yatak destekliyor. Paket yükseltmesi için bizimle iletişime geçin.`);
          err.status = 403;
          err.code = 'BED_LIMIT';
          throw err;
        }
      }
      if (body.roomNumber) {
        db.prepare('UPDATE Rooms SET currentCount = currentCount + 1 WHERE property_id = ? AND roomNumber = ?').run(pid, body.roomNumber);
      }
    },
  },
  rooms: {
    table: 'Rooms',
    prefix: 'r',
    cols: ['id', 'roomNumber', 'capacity', 'currentCount', 'block', 'floor', 'price', 'priceType', 'status'],
    beforeCreate: (req, body) => {
      const pid = (req as any).user.property_id as number;
      const lic = licenseInfo(pid);
      if (lic.maxBranches > 0 && body.block) {
        const blocks = db.prepare('SELECT COUNT(DISTINCT block) c FROM Rooms WHERE property_id = ?').get(pid) as any;
        const exists = db.prepare('SELECT 1 FROM Rooms WHERE property_id = ? AND block = ? LIMIT 1').get(pid, body.block);
        if (!exists && blocks.c >= lic.maxBranches) {
          const err: any = new Error(`Lisans paketiniz en fazla ${lic.maxBranches} şube/blok destekliyor.`);
          err.status = 403;
          err.code = 'BRANCH_LIMIT';
          throw err;
        }
      }
    },
  },
  beds: { table: 'Beds', prefix: 'b', cols: ['id', 'room_id', 'roomNumber', 'bedNo', 'status'] },
  payments: { table: 'Payments', prefix: 'pay', cols: ['id', 'studentId', 'studentName', 'amount', 'date', 'dueDate', 'status', 'month', 'type', 'receiptNo'] },
  expenses: { table: 'Expenses', prefix: 'ex', cols: ['id', 'category', 'title', 'amount', 'date', 'notes'] },
  issues: { table: 'Issues', prefix: 'issue', cols: ['id', 'studentId', 'studentName', 'roomNumber', 'title', 'description', 'category', 'status', 'date', 'comment', 'priority'] },
  contracts: { table: 'Contracts', prefix: 'ctr', cols: ['id', 'studentId', 'studentName', 'startDate', 'endDate', 'amount', 'deposit', 'terms', 'status', 'createdAt'] },
  assets: { table: 'Assets', prefix: 'as', cols: ['id', 'roomNumber', 'name', 'category', 'quantity', 'condition', 'assignedTo', 'date', 'notes'] },
  'maintenance-requests': { table: 'MaintenanceRequests', prefix: 'mr', cols: ['id', 'roomNumber', 'title', 'description', 'category', 'priority', 'status', 'assignedTo', 'reportedBy', 'date', 'resolvedAt'] },
  'student-logs': { table: 'StudentLogs', prefix: 'log', cols: ['id', 'studentId', 'studentName', 'type', 'time', 'date', 'isLate', 'note'] },
  'leave-requests': { table: 'LeaveRequests', prefix: 'lv', cols: ['id', 'studentId', 'studentName', 'type', 'startDate', 'endDate', 'reason', 'status', 'approvedBy', 'createdAt'] },
  announcements: { table: 'Announcements', prefix: 'ann', cols: ['id', 'title', 'content', 'date', 'active'] },
  'meal-menu': { table: 'MealMenu', prefix: 'm', cols: ['id', 'date', 'dayName', 'soup', 'mainCourse', 'sideDish', 'dessertOrFruit', 'active'] },
  'meal-logs': { table: 'MealLogs', prefix: 'ml', cols: ['id', 'studentId', 'studentName', 'time', 'type', 'date'] },
};

function toDbValue(v: any): any {
  if (v === undefined) return null;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (v !== null && typeof v === 'object') return JSON.stringify(v);
  return v;
}

/* ------------------------------ App ------------------------------ */

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
  app.use(express.json({ limit: '50mb' }));
  app.use(express.text({ limit: '50mb' }));

  const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 60, standardHeaders: true, legacyHeaders: false });
  app.use('/api/auth/login', authLimiter);
  app.use('/api/auth/register', authLimiter);
  app.use('/api/', rateLimit({ windowMs: 15 * 60 * 1000, max: 3000, standardHeaders: true, legacyHeaders: false }));

  /* --------------------- middleware --------------------- */
  const requireAuth = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const user = currentUser(req);
    if (!user) return res.status(401).json({ error: 'UNAUTHORIZED', message: 'Oturum bulunamadı.' });
    (req as any).user = user;
    next();
  };
  const requireSuper = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const user = currentUser(req);
    if (!user) return res.status(401).json({ error: 'UNAUTHORIZED' });
    if (user.role !== 'super_admin') return res.status(403).json({ error: 'FORBIDDEN' });
    (req as any).user = user;
    next();
  };
  const requireTenant = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const user = currentUser(req);
    if (!user) return res.status(401).json({ error: 'UNAUTHORIZED', message: 'Oturum bulunamadı.' });
    if (!user.property_id) return res.status(403).json({ error: 'NO_PROPERTY' });
    const property = db.prepare('SELECT * FROM Properties WHERE id = ?').get(user.property_id) as any;
    if (!property) return res.status(403).json({ error: 'NO_PROPERTY' });
    if (property.status === 'suspended') {
      return res.status(403).json({ error: 'SUSPENDED', message: 'Hesabınız askıya alınmış. Lütfen bizimle iletişime geçin.' });
    }
    const lic = licenseInfo(user.property_id);
    if (lic.expired) {
      return res.status(403).json({ error: 'LICENSE_EXPIRED', message: 'Lisans süreniz doldu.', license: lic });
    }
    (req as any).user = user;
    (req as any).property = property;
    (req as any).license = lic;
    next();
  };
  const requireManager = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    if ((req as any).user?.role !== 'manager') return res.status(403).json({ error: 'FORBIDDEN', message: 'Bu işlem için yönetici yetkisi gerekli.' });
    next();
  };

  const mePayload = (user: SessionUser) => {
    const property = user.property_id ? (db.prepare('SELECT * FROM Properties WHERE id = ?').get(user.property_id) as any) : null;
    const license = user.property_id ? licenseInfo(user.property_id) : null;
    return {
      user: { id: user.id, username: user.username, email: user.email, fullName: user.fullName, role: user.role, property_id: user.property_id },
      property,
      license,
    };
  };

  /* --------------------- auth --------------------- */
  app.post('/api/auth/login', (req, res) => {
    const { identifier, password } = req.body || {};
    if (!identifier || !password) return res.status(400).json({ error: 'Eksik bilgi', message: 'Kullanıcı adı ve şifre gerekli.' });
    const user = db
      .prepare('SELECT * FROM Users WHERE lower(username) = lower(?) OR lower(email) = lower(?) LIMIT 1')
      .get(String(identifier).trim(), String(identifier).trim()) as any;
    if (!user || !verifyPassword(String(password), user.password_hash)) {
      return res.status(401).json({ error: 'INVALID_CREDENTIALS', message: 'Kullanıcı adı veya şifre hatalı.' });
    }
    if (user.status === 'disabled') return res.status(403).json({ error: 'DISABLED', message: 'Hesabınız devre dışı.' });
    if (user.property_id) {
      const prop = db.prepare('SELECT status FROM Properties WHERE id = ?').get(user.property_id) as any;
      if (prop?.status === 'suspended') return res.status(403).json({ error: 'SUSPENDED', message: 'İşletme hesabı askıya alınmış.' });
    }
    setSession(res, user);
    res.json(mePayload(user));
  });

  app.post('/api/auth/register', (req, res) => {
    const { businessName, email, username, password, phone, city, kvkkAccepted } = req.body || {};
    if (!businessName || !email || !username || !password) {
      return res.status(400).json({ error: 'Eksik bilgi', message: 'İşletme adı, e-posta, kullanıcı adı ve şifre zorunlu.' });
    }
    if (!kvkkAccepted) return res.status(400).json({ error: 'KVKK', message: 'KVKK aydınlatma metnini onaylamanız gerekli.' });
    if (String(password).length < 6) return res.status(400).json({ error: 'WEAK', message: 'Şifre en az 6 karakter olmalı.' });
    const exists = db.prepare('SELECT 1 FROM Users WHERE lower(username) = lower(?) OR lower(email) = lower(?)').get(String(username).trim(), String(email).trim());
    if (exists) return res.status(409).json({ error: 'EXISTS', message: 'Bu kullanıcı adı veya e-posta zaten kayıtlı.' });
    const propertyId = createProperty({ name: String(businessName).trim(), email: String(email).trim(), phone, city, plan: 'trial' });
    const now = new Date().toISOString();
    const info = db
      .prepare('INSERT INTO Users (property_id, email, username, fullName, role, password_hash, status, createdAt) VALUES (?,?,?,?,?,?,?,?)')
      .run(propertyId, String(email).trim(), String(username).trim(), String(businessName).trim() + ' Yöneticisi', 'manager', hashPassword(String(password)), 'active', now);
    const user = db.prepare('SELECT * FROM Users WHERE id = ?').get(Number(info.lastInsertRowid)) as any;
    setSession(res, user);
    res.status(201).json(mePayload(user));
  });

  app.post('/api/auth/logout', (_req, res) => {
    clearSession(res);
    res.json({ success: true });
  });

  app.get('/api/auth/me', (req, res) => {
    const user = currentUser(req);
    if (!user) return res.status(401).json({ error: 'UNAUTHORIZED' });
    res.json(mePayload(user));
  });

  app.get('/api/license', requireAuth, (req, res) => {
    const u = (req as any).user as SessionUser;
    if (!u.property_id) return res.json({ license: null });
    res.json({ license: licenseInfo(u.property_id) });
  });

  /* --------------------- public site --------------------- */
  app.get('/api/site-settings', (_req, res) => {
    const rows = db.prepare('SELECT keyName, value FROM SiteSettings').all() as any[];
    const out: Record<string, string> = {};
    rows.forEach((r) => (out[r.keyName] = r.value));
    res.json({ ...DEFAULT_SITE_SETTINGS, ...out });
  });

  app.get('/api/plans', (_req, res) => res.json(PLAN_LIST));

  // Public read-only "residence board": active announcements + weekly menu.
  app.get('/api/public/board/:code', (req, res) => {
    const property = db
      .prepare("SELECT id, name, code, city, status FROM Properties WHERE lower(code) = lower(?)")
      .get(String(req.params.code)) as any;
    if (!property || property.status !== 'active') {
      return res.status(404).json({ error: 'NOT_FOUND', message: 'Pano bulunamadı.' });
    }
    seedMenuForProperty(property.id);
    const announcements = db
      .prepare(
        "SELECT id, title, content, date FROM Announcements WHERE property_id = ? AND active = 1 ORDER BY date DESC, rowid DESC LIMIT 30"
      )
      .all(property.id);
    const menu = db
      .prepare(
        'SELECT dayName, soup, mainCourse, sideDish, dessertOrFruit FROM MealMenu WHERE property_id = ? AND active = 1 ORDER BY rowid ASC LIMIT 7'
      )
      .all(property.id);
    res.json({ property: { name: property.name, code: property.code, city: property.city }, announcements, menu });
  });

  /* --------------------- tenant settings --------------------- */
  app.get('/api/settings', requireTenant, (req, res) => {
    const pid = (req as any).user.property_id;
    const rows = db.prepare('SELECT keyName, value FROM Settings WHERE property_id = ?').all(pid) as any[];
    const out: Record<string, any> = {};
    rows.forEach((r) => {
      try {
        out[r.keyName] = JSON.parse(r.value);
      } catch {
        out[r.keyName] = r.value;
      }
    });
    res.json(out);
  });
  app.post('/api/settings', requireTenant, (req, res) => {
    const pid = (req as any).user.property_id;
    const { keyName, value } = req.body || {};
    if (!keyName) return res.status(400).json({ error: 'keyName gerekli' });
    db.prepare('INSERT INTO Settings (property_id, keyName, value) VALUES (?,?,?) ON CONFLICT(property_id, keyName) DO UPDATE SET value = excluded.value').run(pid, keyName, JSON.stringify(value));
    res.json({ success: true });
  });

  /* --------------------- team (role management) --------------------- */
  const cleanUser = (u: any) => ({ id: u.id, username: u.username, email: u.email, fullName: u.fullName, role: u.role, status: u.status, createdAt: u.createdAt });
  app.get('/api/team', requireTenant, (req, res) => {
    const pid = (req as any).user.property_id;
    res.json((db.prepare('SELECT * FROM Users WHERE property_id = ? ORDER BY id ASC').all(pid) as any[]).map(cleanUser));
  });
  app.post('/api/team', requireTenant, requireManager, (req, res) => {
    const pid = (req as any).user.property_id;
    const { username, email, fullName, role, password } = req.body || {};
    if (!username || !fullName || !password) return res.status(400).json({ error: 'Eksik bilgi' });
    const allowed = ['manager', 'accounting', 'reception', 'technical'];
    if (!allowed.includes(role)) return res.status(400).json({ error: 'Geçersiz rol' });
    if (db.prepare('SELECT 1 FROM Users WHERE lower(username) = lower(?)').get(String(username).trim())) {
      return res.status(409).json({ error: 'Bu kullanıcı adı kullanılıyor.' });
    }
    const info = db
      .prepare('INSERT INTO Users (property_id, email, username, fullName, role, password_hash, status, createdAt) VALUES (?,?,?,?,?,?,?,?)')
      .run(pid, email || null, String(username).trim(), fullName, role, hashPassword(String(password)), 'active', new Date().toISOString());
    res.status(201).json(cleanUser(db.prepare('SELECT * FROM Users WHERE id = ?').get(Number(info.lastInsertRowid))));
  });
  app.put('/api/team/:id', requireTenant, requireManager, (req, res) => {
    const pid = (req as any).user.property_id;
    const target = db.prepare('SELECT * FROM Users WHERE id = ? AND property_id = ?').get(Number(req.params.id), pid) as any;
    if (!target) return res.status(404).json({ error: 'Kullanıcı bulunamadı' });
    const { fullName, role, password, status } = req.body || {};
    db.prepare('UPDATE Users SET fullName = ?, role = ?, status = ? WHERE id = ?').run(
      fullName ?? target.fullName,
      role ?? target.role,
      status ?? target.status,
      target.id
    );
    if (password) db.prepare('UPDATE Users SET password_hash = ? WHERE id = ?').run(hashPassword(String(password)), target.id);
    res.json(cleanUser(db.prepare('SELECT * FROM Users WHERE id = ?').get(target.id)));
  });
  app.delete('/api/team/:id', requireTenant, requireManager, (req, res) => {
    const pid = (req as any).user.property_id;
    const me = (req as any).user;
    if (Number(req.params.id) === me.id) return res.status(400).json({ error: 'Kendi hesabınızı silemezsiniz.' });
    db.prepare('DELETE FROM Users WHERE id = ? AND property_id = ?').run(Number(req.params.id), pid);
    res.json({ success: true });
  });

  /* --------------------- generic tenant CRUD --------------------- */
  for (const [resource, cfg] of Object.entries(TENANT_TABLES)) {
    app.get(`/api/${resource}`, requireTenant, (req, res) => {
      const pid = (req as any).user.property_id;
      if (resource === 'meal-menu') seedMenuForProperty(pid);
      let sql = `SELECT * FROM ${cfg.table} WHERE property_id = ?`;
      const params: any[] = [pid];
      for (const [key, val] of Object.entries(req.query)) {
        if (key === 'userId' || key === 'role' || val === 'ALL' || val === '') continue;
        if (cfg.cols.includes(key) || key === 'id') {
          sql += ` AND ${key} = ?`;
          params.push(val);
        }
      }
      sql += resource === 'meal-menu' ? ' ORDER BY rowid ASC' : ' ORDER BY rowid DESC';
      res.json(db.prepare(sql).all(...params));
    });

    app.post(`/api/${resource}`, requireTenant, (req, res) => {
      try {
        const pid = (req as any).user.property_id;
        const body = { ...(req.body || {}) };
        if (cfg.beforeCreate) cfg.beforeCreate(req, body);
        const id = body.id || uid(cfg.prefix);
        const cols = ['id', 'property_id'];
        const vals: any[] = [id, pid];
        for (const c of cfg.cols) {
          if (c === 'id') continue;
          if (body[c] !== undefined) {
            cols.push(c);
            vals.push(toDbValue(body[c]));
          }
        }
        const placeholders = cols.map(() => '?').join(',');
        db.prepare(`INSERT INTO ${cfg.table} (${cols.join(',')}) VALUES (${placeholders})`).run(...vals);
        res.status(201).json({ ...body, id, property_id: pid });
      } catch (err: any) {
        res.status(err.status || 500).json({ error: err.code || 'ERROR', message: err.message });
      }
    });

    app.put(`/api/${resource}/:id`, requireTenant, (req, res) => {
      try {
        const pid = (req as any).user.property_id;
        const body = req.body || {};
        const sets: string[] = [];
        const vals: any[] = [];
        for (const c of cfg.cols) {
          if (c === 'id') continue;
          if (body[c] !== undefined) {
            sets.push(`${c} = ?`);
            vals.push(toDbValue(body[c]));
          }
        }
        if (!sets.length) return res.json({ success: true });
        vals.push(req.params.id, pid);
        db.prepare(`UPDATE ${cfg.table} SET ${sets.join(', ')} WHERE id = ? AND property_id = ?`).run(...vals);
        res.json({ ...body, id: req.params.id });
      } catch (err: any) {
        res.status(500).json({ error: 'ERROR', message: err.message });
      }
    });

    app.delete(`/api/${resource}/:id`, requireTenant, (req, res) => {
      const pid = (req as any).user.property_id;
      const row = db.prepare(`SELECT * FROM ${cfg.table} WHERE id = ? AND property_id = ?`).get(req.params.id, pid) as any;
      if (row && cfg.table === 'Students' && row.roomNumber) {
        db.prepare('UPDATE Rooms SET currentCount = MAX(0, currentCount - 1) WHERE property_id = ? AND roomNumber = ?').run(pid, row.roomNumber);
      }
      db.prepare(`DELETE FROM ${cfg.table} WHERE id = ? AND property_id = ?`).run(req.params.id, pid);
      res.json({ success: true });
    });
  }

  /* --------------------- PDF --------------------- */
  function pdfFont(doc: PDFKit.PDFDocument): string {
    const candidates = [
      process.env.PDF_FONT,
      '/usr/share/fonts/dejavu/DejaVuSans.ttf',
      '/usr/share/fonts/ttf-dejavu/DejaVuSans.ttf',
      '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
      '/usr/share/fonts/TTF/DejaVuSans.ttf',
      '/usr/share/fonts/DejaVuSans.ttf',
      path.join(process.cwd(), 'assets', 'DejaVuSans.ttf'),
    ].filter(Boolean) as string[];
    for (const p of candidates) {
      if (fs.existsSync(p)) {
        try {
          doc.registerFont('TR', p);
          return 'TR';
        } catch {
          /* ignore */
        }
      }
    }
    return 'Helvetica';
  }
  const money = (n: number) => (Number(n) || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2 }) + ' TL';

  app.get('/api/contracts/:id/pdf', requireTenant, (req, res) => {
    const pid = (req as any).user.property_id;
    const c = db.prepare('SELECT * FROM Contracts WHERE id = ? AND property_id = ?').get(req.params.id, pid) as any;
    if (!c) return res.status(404).json({ error: 'Sözleşme bulunamadı' });
    const prop = db.prepare('SELECT * FROM Properties WHERE id = ?').get(pid) as any;
    const student = db.prepare('SELECT * FROM Students WHERE id = ? AND property_id = ?').get(c.studentId, pid) as any;
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const font = pdfFont(doc);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="barinma-sozlesmesi-${c.id}.pdf"`);
    doc.pipe(res);
    doc.font(font).fontSize(18).text('BARINMA (KONAKLAMA) SÖZLEŞMESİ', { align: 'center' });
    doc.moveDown(0.4).fontSize(10).fillColor('#555').text(`${prop?.name || 'İşletme'} • ${prop?.code || ''}`, { align: 'center' });
    doc.moveDown(1).fillColor('#111').fontSize(11);
    doc.text(`Sözleşme No: ${c.id}`);
    doc.text(`Tarih: ${c.createdAt ? c.createdAt.slice(0, 10) : todayStr()}`);
    doc.moveDown(0.6);
    doc.text('TARAFLAR', { underline: true });
    doc.moveDown(0.3);
    doc.text(`İşletme: ${prop?.name || '-'} (${prop?.email || '-'})`);
    doc.text(`Misafir/Öğrenci: ${c.studentName || '-'}`);
    if (student) {
      doc.text(`T.C. Kimlik No: ${student.tcNo || '-'}`);
      doc.text(`Telefon: ${student.phone || '-'}   Oda: ${student.roomNumber || '-'}`);
      doc.text(`Veli/Vasi: ${student.guardianName || '-'} (${student.guardianPhone || '-'})`);
    }
    doc.moveDown(0.6).text('KONAKLAMA KOŞULLARI', { underline: true }).moveDown(0.3);
    doc.fontSize(10).text(
      c.terms ||
        '1. Misafir, tahsis edilen oda ve yatakta barınma hizmetinden yararlanır.\n2. Misafir, tesis kurallarına ve diğer misafirlerin huzuruna uymayı kabul eder.\n3. Konaklama ücreti belirtilen taksit planına göre ödenir; gecikme hâlinde işletme hatırlatma yapabilir.\n4. Misafir, tesiste verilen demirbaşlara zarar vermesi hâlinde bedelini karşılar.\n5. Sözleşme, belirtilen başlangıç ve bitiş tarihleri arasında geçerlidir.\n6. Taraflar, KVKK kapsamında kişisel verilerin hizmet amacıyla işlenmesine ilişkin bilgilendirilmiştir.'
    );
    doc.moveDown(0.6);
    doc.text(`Konaklama Dönemi: ${c.startDate || '-'} — ${c.endDate || '-'}`);
    doc.text(`Konaklama Bedeli: ${money(c.amount)}`);
    doc.text(`Depozito: ${money(c.deposit || 0)}`);
    doc.moveDown(1.4);
    doc.text('İşletme Yetkilisi: ____________________________', { continued: false });
    doc.moveDown(0.4).text('Misafir/Öğrenci: ____________________________');
    doc.moveDown(0.4).text('Veli/Vasi: ____________________________');
    doc.moveDown(1.2).fontSize(8).fillColor('#777').text('Bu belge Polimersoft yazılımı ile otomatik olarak oluşturulmuştur.', { align: 'center' });
    doc.end();
  });

  app.get('/api/payments/:id/receipt', requireTenant, (req, res) => {
    const pid = (req as any).user.property_id;
    const p = db.prepare('SELECT * FROM Payments WHERE id = ? AND property_id = ?').get(req.params.id, pid) as any;
    if (!p) return res.status(404).json({ error: 'Ödeme bulunamadı' });
    const prop = db.prepare('SELECT * FROM Properties WHERE id = ?').get(pid) as any;
    const doc = new PDFDocument({ size: 'A5', margin: 40 });
    const font = pdfFont(doc);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="tahsilat-makbuzu-${p.id}.pdf"`);
    doc.pipe(res);
    doc.font(font).fontSize(16).text('TAHSİLAT MAKBUZU', { align: 'center' });
    doc.moveDown(0.3).fontSize(9).fillColor('#555').text(`${prop?.name || ''} • ${prop?.code || ''}`, { align: 'center' });
    doc.moveDown(1).fontSize(11).fillColor('#111');
    doc.text(`Makbuz No: ${p.receiptNo || p.id}`);
    doc.text(`Tarih: ${p.date || todayStr()}`);
    doc.moveDown(0.6);
    doc.text(`Ad Soyad: ${p.studentName || '-'}`);
    doc.text(`Dönem: ${p.month || '-'}`);
    doc.text(`Tutar: ${money(p.amount)}`);
    doc.text(`Ödeme Durumu: ${p.status}`);
    doc.text(`Açıklama: ${p.type || 'Konaklama / aidat ödemesi'}`);
    doc.moveDown(2);
    doc.fontSize(9).fillColor('#555').text('Tahsil eden: ____________________', { align: 'right' });
    doc.end();
  });

  /* --------------------- super admin --------------------- */
  app.get('/api/super/stats', requireSuper, (_req, res) => {
    const properties = (db.prepare('SELECT * FROM Properties').all() as any[]).map((p) => {
      const lic = licenseInfo(p.id);
      const students = (db.prepare("SELECT COUNT(*) c FROM Students WHERE property_id = ? AND status = 'Aktif'").get(p.id) as any).c;
      const rooms = (db.prepare('SELECT COUNT(*) c, COALESCE(SUM(capacity),0) cap, COALESCE(SUM(currentCount),0) occ FROM Rooms WHERE property_id = ?').get(p.id) as any);
      return { id: p.id, name: p.name, code: p.code, email: p.email, phone: p.phone, city: p.city, status: p.status, createdAt: p.createdAt, license: lic, students, rooms: rooms.c, bedCapacity: rooms.cap, occupiedBeds: rooms.occ };
    });
    res.json({ properties, totals: { properties: properties.length, students: properties.reduce((a, p) => a + p.students, 0) } });
  });

  app.get('/api/super/properties', requireSuper, (_req, res) => {
    const rows = (db.prepare('SELECT * FROM Properties ORDER BY id DESC').all() as any[]).map((p) => ({
      ...p,
      license: licenseInfo(p.id),
      students: (db.prepare("SELECT COUNT(*) c FROM Students WHERE property_id = ? AND status = 'Aktif'").get(p.id) as any).c,
      rooms: (db.prepare('SELECT COUNT(*) c FROM Rooms WHERE property_id = ?').get(p.id) as any).c,
      bedCapacity: (db.prepare('SELECT COALESCE(SUM(capacity),0) c FROM Rooms WHERE property_id = ?').get(p.id) as any).c,
      occupiedBeds: (db.prepare('SELECT COALESCE(SUM(currentCount),0) c FROM Rooms WHERE property_id = ?').get(p.id) as any).c,
    }));
    res.json(rows);
  });

  app.post('/api/super/properties', requireSuper, (req, res) => {
    const { name, email, phone, city, address, plan, adminUsername, adminPassword, adminFullName } = req.body || {};
    if (!name || !email) return res.status(400).json({ error: 'İşletme adı ve e-posta gerekli.' });
    const username = String(adminUsername || email).trim();
    if (db.prepare('SELECT 1 FROM Users WHERE lower(username) = lower(?)').get(username)) {
      return res.status(409).json({ error: 'Bu kullanıcı adı zaten kayıtlı.' });
    }
    const propId = createProperty({ name, email, phone, city, address, plan: plan || 'trial' });
    const info = db
      .prepare('INSERT INTO Users (property_id, email, username, fullName, role, password_hash, status, createdAt) VALUES (?,?,?,?,?,?,?,?)')
      .run(propId, email, username, adminFullName || `${name} Yöneticisi`, 'manager', hashPassword(String(adminPassword || 'Polimersoft.1')), 'active', new Date().toISOString());
    res.status(201).json({ id: propId, adminUserId: Number(info.lastInsertRowid), username });
  });

  app.put('/api/super/properties/:id', requireSuper, (req, res) => {
    const { name, email, phone, city, address } = req.body || {};
    const p = db.prepare('SELECT * FROM Properties WHERE id = ?').get(Number(req.params.id)) as any;
    if (!p) return res.status(404).json({ error: 'İşletme bulunamadı' });
    db.prepare('UPDATE Properties SET name = ?, email = ?, phone = ?, city = ?, address = ? WHERE id = ?').run(
      name ?? p.name, email ?? p.email, phone ?? p.phone, city ?? p.city, address ?? p.address, p.id
    );
    res.json({ success: true });
  });

  app.put('/api/super/properties/:id/status', requireSuper, (req, res) => {
    const { status } = req.body || {};
    if (!['active', 'suspended'].includes(status)) return res.status(400).json({ error: 'Geçersiz durum' });
    db.prepare('UPDATE Properties SET status = ? WHERE id = ?').run(status, Number(req.params.id));
    res.json({ success: true });
  });

  app.post('/api/super/properties/:id/license', requireSuper, (req, res) => {
    const pid = Number(req.params.id);
    const prop = db.prepare('SELECT * FROM Properties WHERE id = ?').get(pid);
    if (!prop) return res.status(404).json({ error: 'İşletme bulunamadı' });
    const { plan, days, note } = req.body || {};
    const def = PLANS[plan] || PLANS.monthly;
    const duration = Number(days) > 0 ? Number(days) : def.days;
    const current = latestLicense(pid);
    const start = current && daysLeft(current.endDate) > 0 ? current.endDate : todayStr();
    const endDate = addDays(start, duration);
    db.prepare(
      'INSERT INTO Licenses (property_id, plan, startDate, endDate, maxBeds, maxBranches, note, createdAt) VALUES (?,?,?,?,?,?,?,?)'
    ).run(pid, def.key, start, endDate, def.maxBeds, def.maxBranches, note || null, new Date().toISOString());
    res.json({ success: true, license: licenseInfo(pid) });
  });

  app.get('/api/super/site-settings', requireSuper, (_req, res) => {
    const rows = db.prepare('SELECT keyName, value FROM SiteSettings').all() as any[];
    const out: Record<string, string> = {};
    rows.forEach((r) => (out[r.keyName] = r.value));
    res.json({ ...DEFAULT_SITE_SETTINGS, ...out });
  });

  app.put('/api/super/site-settings', requireSuper, (req, res) => {
    const body = req.body || {};
    for (const [k, v] of Object.entries(body)) {
      if (typeof v === 'string' || typeof v === 'number') upsertSiteSetting(k, String(v));
    }
    res.json({ success: true });
  });

  app.get('/api/super/properties/:id/users', requireSuper, (req, res) => {
    res.json((db.prepare('SELECT id, username, email, fullName, role, status, createdAt FROM Users WHERE property_id = ?').all(Number(req.params.id)) as any[]));
  });

  /* --------------------- static / SPA --------------------- */
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: process.env.DISABLE_HMR === 'true' ? false : undefined },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => res.sendFile(path.join(distPath, 'index.html')));
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Polimersoft server http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server start failed:', err);
  process.exit(1);
});
