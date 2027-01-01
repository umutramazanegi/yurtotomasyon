import express from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';
import Database from 'better-sqlite3';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import PDFDocument from 'pdfkit';
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

/* =========================================================================
 *  POLIMERSOFT APART & YURT YONETIMI - Hardened multi-tenant SQLite backend
 *  Security model:
 *   - Tenant identity is taken ONLY from the signed, HttpOnly session cookie.
 *   - Every tenant query is scoped by property_id on the server.
 *   - All mutating API calls require same-origin JSON (double CSRF defence).
 *   - Login/register/reset/contact are CAPTCHA + rate-limited.
 *   - New accounts must verify a 6-digit e-mail OTP before gaining access.
 * ========================================================================= */

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), 'data');
const DB_PATH = process.env.DB_PATH || path.join(DATA_DIR, 'apart.db');
const IS_PROD = process.env.NODE_ENV === 'production';
const COOKIE_SECURE = process.env.COOKIE_SECURE === '1' || IS_PROD;

let sessionSecretCache: string | null = null;
function getSessionSecret(): string {
  if (sessionSecretCache) return sessionSecretCache;
  const secret = process.env.SESSION_SECRET || '';
  if (!secret) {
    throw new Error('SESSION_SECRET is not set. Refusing to start without a session secret.');
  }
  if (IS_PROD && secret.length < 24) {
    throw new Error('SESSION_SECRET is too short (min 24 chars) for production.');
  }
  sessionSecretCache = secret;
  return secret;
}

const SECRET_PREFIX = 'enc:v1:';
function encryptSecret(plain: string): string {
  if (!plain || plain.startsWith(SECRET_PREFIX)) return plain;
  const key = crypto.createHash('sha256').update(getSessionSecret()).digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${SECRET_PREFIX}${iv.toString('base64url')}:${tag.toString('base64url')}:${ct.toString('base64url')}`;
}
function decryptSecret(stored: string): string {
  if (!stored) return '';
  if (!stored.startsWith(SECRET_PREFIX)) return stored;
  try {
    const [ivB64, tagB64, ctB64] = stored.slice(SECRET_PREFIX.length).split(':');
    const key = crypto.createHash('sha256').update(getSessionSecret()).digest();
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivB64, 'base64url'));
    decipher.setAuthTag(Buffer.from(tagB64, 'base64url'));
    return Buffer.concat([decipher.update(Buffer.from(ctB64, 'base64url')), decipher.final()]).toString('utf8');
  } catch {
    console.warn('[settings] smtp_pass çözülemedi; SMTP şifresi yeniden girilmelidir.');
    return '';
  }
}

let adminRandomPasswordWarned = false;
const SUPER_ADMIN_EMAIL = process.env.SUPER_ADMIN_EMAIL || 'super@polimersoft.com';
const APP_URL = process.env.APP_URL || '';
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || '';
const OAUTH_STATE_COOKIE = 'g_oauth_state';
const OAUTH_STATE_MAX_AGE = 10 * 60;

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
  return `${prefix}_${Date.now().toString(36)}${crypto.randomBytes(4).toString('hex')}`;
}
function propCode(): string {
  return 'PLM-' + crypto.randomBytes(4).toString('hex').toUpperCase();
}

/* Strong password hashing with scrypt (N=2^15). Format keeps a version tag. */
const SCRYPT_OPTS = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
function hashPassword(pw: string): string {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(pw, salt, 64, SCRYPT_OPTS);
  return `s2:${salt.toString('hex')}:${hash.toString('hex')}`;
}
function verifyPassword(pw: string, stored: string): boolean {
  try {
    const parts = (stored || '').split(':');
    if (parts[0] === 's2') {
      const [, saltHex, hashHex] = parts;
      const test = crypto.scryptSync(pw, Buffer.from(saltHex, 'hex'), 64, SCRYPT_OPTS);
      return crypto.timingSafeEqual(test, Buffer.from(hashHex, 'hex'));
    }
    if (parts[0] === 's1') {
      const [, salt, hash] = parts;
      const test = crypto.scryptSync(pw, salt, 64).toString('hex');
      return crypto.timingSafeEqual(Buffer.from(test, 'hex'), Buffer.from(hash, 'hex'));
    }
    return false;
  } catch {
    return false;
  }
}
// Constant-cost fallback to avoid user-enumeration timing on login.
const DUMMY_HASH = hashPassword('polimersoft-dummy-password');

/* Cryptographically strong human-friendly password: no 0/O/l/I, has upper+lower+digit+symbol. */
function generateStrongPassword(length?: number): string {
  const upper = 'ABCDEFGHJKMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnpqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%^&*()-_=+';
  const all = upper + lower + digits + symbols;
  const len = length ?? 12 + crypto.randomInt(0, 3); // 12-14 chars
  const pick = (set: string) => set[crypto.randomInt(0, set.length)];
  const chars = [pick(upper), pick(lower), pick(digits), pick(symbols)];
  while (chars.length < len) chars.push(pick(all));
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}
function isSuperRole(role: unknown): boolean {
  return role === 'super_admin' || role === 'superadmin';
}

/* 6-digit OTP: hashed at rest, never stored in plain text. */
function generateOtp(): string {
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
}
function hashOtp(code: string): string {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(code, salt, 32, { N: 16384, r: 8, p: 1, maxmem: 32 * 1024 * 1024 });
  return `${salt.toString('hex')}:${hash.toString('hex')}`;
}
function verifyOtpHash(code: string, stored: string | null): boolean {
  try {
    if (!stored) return false;
    const [saltHex, hashHex] = stored.split(':');
    if (!saltHex || !hashHex) return false;
    const test = crypto.scryptSync(code, Buffer.from(saltHex, 'hex'), 32, { N: 16384, r: 8, p: 1, maxmem: 32 * 1024 * 1024 });
    return crypto.timingSafeEqual(test, Buffer.from(hashHex, 'hex'));
  } catch {
    return false;
  }
}

/* Basic input hardening */
function cleanText(v: unknown, max = 4000): string {
  if (v === null || v === undefined) return '';
  return String(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').slice(0, max);
}
function isValidEmail(v: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) && v.length <= 254;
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
  email_verified: number;
  must_change_password?: number;
  session_version?: number;
  business_phone?: string | null;
}
interface ImpersonationInfo {
  adminId: number;
  adminEmail: string;
  exp: number;
}
interface AuthContext {
  user: SessionUser;
  imp: ImpersonationInfo | null;
  data: any;
}

function signToken(payload: Record<string, unknown>): string {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(body).digest('base64url');
  return `${body}.${sig}`;
}
function verifyToken(token: string): any | null {
  try {
    const [body, sig] = token.split('.');
    if (!body || !sig) return null;
    const expected = crypto.createHmac('sha256', getSessionSecret()).update(body).digest('base64url');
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
    if (idx > -1) {
      try {
        out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
      } catch {
        /* ignore malformed */
      }
    }
  });
  return out;
}
const SESSION_COOKIE = 'yurt_session';
const CSRF_COOKIE = 'yurt_csrf';
function cookieFlags(maxAge: number): string[] {
  const flags = ['HttpOnly', 'Path=/', 'SameSite=Strict', `Max-Age=${maxAge}`];
  if (COOKIE_SECURE) flags.push('Secure');
  return flags;
}
function writeSessionCookie(res: express.Response, token: string, maxAge: number): void {
  res.setHeader('Set-Cookie', [`${SESSION_COOKIE}=${token}; ${cookieFlags(maxAge).join('; ')}`]);
}
function setSession(res: express.Response, user: SessionUser): string {
  const maxAge = 60 * 60 * 24 * 14;
  const token = signToken({ uid: user.id, sv: user.session_version ?? 0, exp: Date.now() + maxAge * 1000 });
  const csrf = crypto.randomBytes(24).toString('base64url');
  res.setHeader('Set-Cookie', [
    `${SESSION_COOKIE}=${token}; ${cookieFlags(maxAge).join('; ')}`,
    // Readable by JS for the double-submit header, still SameSite=Strict.
    `${CSRF_COOKIE}=${csrf}; Path=/; SameSite=Strict; Max-Age=${maxAge}${COOKIE_SECURE ? '; Secure' : ''}`,
  ]);
  return csrf;
}
function clearSession(res: express.Response): void {
  res.setHeader('Set-Cookie', [
    `${SESSION_COOKIE}=; HttpOnly; Path=/; Max-Age=0; SameSite=Strict`,
    `${CSRF_COOKIE}=; Path=/; Max-Age=0; SameSite=Strict`,
  ]);
}
function authContext(req: express.Request): AuthContext | null {
  const token = parseCookies(req)[SESSION_COOKIE];
  if (!token) return null;
  const data = verifyToken(token);
  if (!data?.uid) return null;
  const user = db.prepare('SELECT * FROM Users WHERE id = ?').get(data.uid) as SessionUser | undefined;
  if (!user || user.status === 'disabled' || user.status === 'pending') return null;
  if (Number(data.sv ?? 0) !== Number(user.session_version ?? 0)) return null;
  let imp: ImpersonationInfo | null = null;
  if (data.imp) {
    const adminId = Number(data.imp.adminId);
    const exp = Number(data.imp.exp);
    if (!Number.isFinite(adminId) || !Number.isFinite(exp) || exp < Date.now() || exp > Number(data.exp)) return null;
    imp = { adminId, adminEmail: String(data.imp.adminEmail || ''), exp };
  }
  return { user, imp, data };
}
function currentUser(req: express.Request): SessionUser | null {
  return authContext(req)?.user ?? null;
}

/* ------------------------------ Google OAuth helpers ------------------------------ */

function oauthOrigin(req: express.Request): string {
  if (APP_URL) return APP_URL.replace(/\/$/, '');
  const xfProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  const proto = xfProto || req.protocol || (IS_PROD ? 'https' : 'http');
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  return `${proto}://${host}`;
}

function oauthStateCookie(state: string, maxAgeSec: number): string {
  return `${OAUTH_STATE_COOKIE}=${state}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAgeSec}${COOKIE_SECURE ? '; Secure' : ''}`;
}

function uniqueUsername(base: string): string {
  let clean = String(base || '').toLowerCase().replace(/[^a-z0-9._-]/g, '');
  if (clean.length < 3) clean = `user${clean}`;
  if (clean.length > 32) clean = clean.slice(0, 32);
  let candidate = clean;
  let n = 1;
  while (db.prepare('SELECT 1 FROM Users WHERE lower(username) = lower(?)').get(candidate)) {
    n += 1;
    const suffix = String(n);
    candidate = `${clean.slice(0, 40 - suffix.length)}${suffix}`;
  }
  return candidate;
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
const PLAN_ORDER = ['trial', 'monthly', 'quarterly', 'semiannual', 'yearly'];

function planChangeType(current: string | null | undefined, requested: string): 'upgrade' | 'downgrade' | 'same' {
  const cur = PLAN_ORDER.indexOf(current || 'trial');
  const req = PLAN_ORDER.indexOf(requested);
  if (req === cur) return 'same';
  return req > cur ? 'upgrade' : 'downgrade';
}

function purgeTenantData(propertyId: number): void {
  const tables = [
    'Students',
    'Rooms',
    'Beds',
    'Contracts',
    'Payments',
    'Expenses',
    'Issues',
    'MaintenanceRequests',
    'Assets',
    'StudentLogs',
    'LeaveRequests',
    'Announcements',
    'MealMenu',
    'MealLogs',
    'Licenses',
    'Settings',
    'UpgradeRequests',
    'AuditLogs',
    'Users',
  ];
  db.transaction(() => {
    for (const table of tables) {
      db.prepare(`DELETE FROM ${table} WHERE property_id = ?`).run(propertyId);
    }
    db.prepare('DELETE FROM Properties WHERE id = ?').run(propertyId);
  })();
}

function latestLicense(propertyId: number): any | null {
  return db.prepare('SELECT * FROM Licenses WHERE property_id = ? ORDER BY id DESC LIMIT 1').get(propertyId) || null;
}
function activeTempAccess(propertyId: number): { until: string; untilMs: number; grantedBy: string | null; reason: string | null } | null {
  const rows = db
    .prepare(
      'SELECT temp_full_access_until, temp_full_access_granted_by, temp_full_access_reason FROM Licenses WHERE property_id = ? AND temp_full_access_until IS NOT NULL ORDER BY id DESC'
    )
    .all(propertyId) as any[];
  const now = Date.now();
  let best: { until: string; untilMs: number; grantedBy: string | null; reason: string | null } | null = null;
  for (const r of rows) {
    const ms = Date.parse(String(r.temp_full_access_until));
    if (Number.isFinite(ms) && ms > now && (!best || ms > best.untilMs)) {
      best = {
        until: String(r.temp_full_access_until),
        untilMs: ms,
        grantedBy: r.temp_full_access_granted_by || null,
        reason: r.temp_full_access_reason || null,
      };
    }
  }
  return best;
}
function licenseInfo(propertyId: number) {
  const lic = latestLicense(propertyId);
  const temp = activeTempAccess(propertyId);
  const hasFullAccess = !!temp;
  const tempRemainingSeconds = temp ? Math.max(0, Math.ceil((temp.untilMs - Date.now()) / 1000)) : 0;
  if (!lic) {
    return {
      plan: 'none',
      planName: 'Lisans Yok',
      startDate: null,
      endDate: null,
      maxBeds: 0,
      maxBranches: 0,
      daysRemaining: -1,
      expired: true,
      hasFullAccess: false,
      tempFullAccessActive: false,
      tempFullAccessUntil: null,
      tempFullAccessGrantedBy: null,
      tempFullAccessReason: null,
      tempFullAccessRemainingSeconds: 0,
    };
  }
  const left = daysLeft(lic.endDate);
  return {
    id: lic.id,
    plan: lic.plan,
    planName: PLANS[lic.plan]?.name || lic.plan,
    startDate: lic.startDate,
    endDate: lic.endDate,
    maxBeds: hasFullAccess ? -1 : lic.maxBeds,
    maxBranches: hasFullAccess ? -1 : lic.maxBranches,
    originalMaxBeds: lic.maxBeds,
    originalMaxBranches: lic.maxBranches,
    daysRemaining: left,
    expired: hasFullAccess ? false : left < 0,
    hasFullAccess,
    tempFullAccessActive: hasFullAccess,
    tempFullAccessUntil: temp ? temp.until : lic.temp_full_access_until || null,
    tempFullAccessGrantedBy: temp ? temp.grantedBy : null,
    tempFullAccessReason: temp ? temp.reason : null,
    tempFullAccessRemainingSeconds: tempRemainingSeconds,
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
  google_id TEXT,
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

CREATE TABLE IF NOT EXISTS SiteSettings ( keyName TEXT PRIMARY KEY, value TEXT );
CREATE TABLE IF NOT EXISTS Settings (
  property_id INTEGER NOT NULL, keyName TEXT NOT NULL, value TEXT,
  PRIMARY KEY (property_id, keyName)
);

CREATE TABLE IF NOT EXISTS Students (
  id TEXT PRIMARY KEY, property_id INTEGER NOT NULL,
  tcNo TEXT, name TEXT, surname TEXT, phone TEXT, email TEXT,
  roomNumber TEXT, bedNo INTEGER,
  registrationDate TEXT, checkInDate TEXT, checkOutDate TEXT,
  bloodType TEXT, guardianName TEXT, guardianPhone TEXT,
  emergencyName TEXT, emergencyPhone TEXT,
  status TEXT DEFAULT 'Aktif', balance REAL DEFAULT 0,
  university TEXT, department TEXT, healthNotes TEXT, address TEXT, notes TEXT
);
CREATE TABLE IF NOT EXISTS Rooms (
  id TEXT PRIMARY KEY, property_id INTEGER NOT NULL,
  roomNumber TEXT, capacity INTEGER, currentCount INTEGER DEFAULT 0,
  block TEXT, floor INTEGER, price REAL, priceType TEXT, status TEXT DEFAULT 'Mevcut'
);
CREATE TABLE IF NOT EXISTS Beds (
  id TEXT PRIMARY KEY, property_id INTEGER NOT NULL,
  room_id TEXT, roomNumber TEXT, bedNo INTEGER, status TEXT DEFAULT 'empty'
);
CREATE TABLE IF NOT EXISTS Contracts (
  id TEXT PRIMARY KEY, property_id INTEGER NOT NULL,
  studentId TEXT, studentName TEXT, startDate TEXT, endDate TEXT,
  amount REAL, deposit REAL, terms TEXT, status TEXT DEFAULT 'Aktif', createdAt TEXT
);
CREATE TABLE IF NOT EXISTS Payments (
  id TEXT PRIMARY KEY, property_id INTEGER NOT NULL,
  studentId TEXT, studentName TEXT, amount REAL, date TEXT, dueDate TEXT,
  status TEXT DEFAULT 'Bekliyor', month TEXT, type TEXT, receiptNo TEXT
);
CREATE TABLE IF NOT EXISTS Expenses (
  id TEXT PRIMARY KEY, property_id INTEGER NOT NULL,
  category TEXT, title TEXT, amount REAL, date TEXT, notes TEXT
);
CREATE TABLE IF NOT EXISTS Issues (
  id TEXT PRIMARY KEY, property_id INTEGER NOT NULL,
  studentId TEXT, studentName TEXT, roomNumber TEXT, title TEXT, description TEXT,
  category TEXT, status TEXT DEFAULT 'Yeni', date TEXT, comment TEXT, priority TEXT
);
CREATE TABLE IF NOT EXISTS MaintenanceRequests (
  id TEXT PRIMARY KEY, property_id INTEGER NOT NULL,
  roomNumber TEXT, title TEXT, description TEXT, category TEXT,
  priority TEXT DEFAULT 'Normal', status TEXT DEFAULT 'Yeni',
  assignedTo TEXT, reportedBy TEXT, date TEXT, resolvedAt TEXT
);
CREATE TABLE IF NOT EXISTS Assets (
  id TEXT PRIMARY KEY, property_id INTEGER NOT NULL,
  roomNumber TEXT, name TEXT, category TEXT, quantity INTEGER DEFAULT 1,
  condition TEXT DEFAULT 'Sağlam', assignedTo TEXT, date TEXT, notes TEXT
);
CREATE TABLE IF NOT EXISTS StudentLogs (
  id TEXT PRIMARY KEY, property_id INTEGER NOT NULL,
  studentId TEXT, studentName TEXT, type TEXT, time TEXT, date TEXT,
  isLate INTEGER DEFAULT 0, note TEXT
);
CREATE TABLE IF NOT EXISTS LeaveRequests (
  id TEXT PRIMARY KEY, property_id INTEGER NOT NULL,
  studentId TEXT, studentName TEXT, type TEXT, startDate TEXT, endDate TEXT,
  reason TEXT, status TEXT DEFAULT 'Bekliyor', approvedBy TEXT, createdAt TEXT
);
CREATE TABLE IF NOT EXISTS Announcements (
  id TEXT PRIMARY KEY, property_id INTEGER NOT NULL,
  title TEXT, content TEXT, date TEXT, active INTEGER DEFAULT 1
);
CREATE TABLE IF NOT EXISTS MealMenu (
  id TEXT PRIMARY KEY, property_id INTEGER NOT NULL,
  date TEXT, dayName TEXT, soup TEXT, mainCourse TEXT,
  sideDish TEXT, dessertOrFruit TEXT, active INTEGER DEFAULT 1
);
CREATE TABLE IF NOT EXISTS MealLogs (
  id TEXT PRIMARY KEY, property_id INTEGER NOT NULL,
  studentId TEXT, studentName TEXT, time TEXT, type TEXT, date TEXT
);

CREATE TABLE IF NOT EXISTS CaptchaTokens (
  jti TEXT PRIMARY KEY, answer TEXT NOT NULL, exp INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS ContactMessages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT, email TEXT, message TEXT, ip TEXT, createdAt TEXT
);
CREATE TABLE IF NOT EXISTS AuditLogs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  property_id INTEGER,
  user_id INTEGER,
  action TEXT NOT NULL,
  detail TEXT,
  ip TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_audit_prop ON AuditLogs(property_id, created_at);

CREATE TABLE IF NOT EXISTS AdminAuditLogs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_id INTEGER,
  actor_email TEXT,
  target_id INTEGER,
  action TEXT NOT NULL,
  details TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_admin_audit_target ON AdminAuditLogs(target_id, created_at);

CREATE TABLE IF NOT EXISTS UpgradeRequests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  property_id INTEGER NOT NULL,
  requested_plan TEXT NOT NULL,
  request_type TEXT NOT NULL DEFAULT 'upgrade',
  note TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  admin_note TEXT,
  created_at TEXT NOT NULL,
  handled_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_upgrade_requests_prop ON UpgradeRequests(property_id, status);
`);

function auditLog(propertyId: number | null, userId: number | null, action: string, detail: string, ip?: string | null) {
  try {
    db.prepare('INSERT INTO AuditLogs (property_id, user_id, action, detail, ip, created_at) VALUES (?,?,?,?,?,?)').run(
      propertyId ?? null,
      userId ?? null,
      action,
      String(detail || '').slice(0, 800),
      ip || null,
      new Date().toISOString()
    );
  } catch {
    /* log yazımı işlemi engellemez */
  }
}

function adminAuditLog(actor: SessionUser, targetId: number | null, action: string, details: Record<string, unknown>) {
  try {
    db.prepare('INSERT INTO AdminAuditLogs (actor_id, actor_email, target_id, action, details, created_at) VALUES (?,?,?,?,?,?)').run(
      actor.id ?? null,
      actor.email || actor.username || null,
      targetId ?? null,
      action,
      JSON.stringify(details),
      new Date().toISOString()
    );
  } catch {
    /* log yazımı işlemi engellemez */
  }
}

/* Indexes for tenant-scoped lookups and cleanup */
db.exec(`
CREATE INDEX IF NOT EXISTS idx_students_prop ON Students(property_id);
CREATE INDEX IF NOT EXISTS idx_rooms_prop ON Rooms(property_id);
CREATE INDEX IF NOT EXISTS idx_payments_prop ON Payments(property_id);
CREATE INDEX IF NOT EXISTS idx_issues_prop ON Issues(property_id);
CREATE INDEX IF NOT EXISTS idx_announcements_prop ON Announcements(property_id);
CREATE INDEX IF NOT EXISTS idx_users_prop ON Users(property_id);
CREATE INDEX IF NOT EXISTS idx_users_email ON Users(email);
`);

/* Schema migrations (idempotent) */
function ensureColumn(table: string, column: string, definition: string) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as any[];
  if (!cols.some((c) => c.name === column)) {
    db.prepare(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`).run();
  }
}
ensureColumn('Users', 'email_verified', 'INTEGER NOT NULL DEFAULT 1');
ensureColumn('Users', 'otp_hash', 'TEXT');
ensureColumn('Users', 'otp_expires_at', 'TEXT');
ensureColumn('Users', 'otp_attempts', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('Users', 'otp_last_sent_at', 'TEXT');
ensureColumn('Users', 'business_name', 'TEXT');
ensureColumn('Users', 'business_phone', 'TEXT');
ensureColumn('Users', 'business_city', 'TEXT');
ensureColumn('Users', 'failed_count', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('Users', 'locked_until', 'TEXT');
ensureColumn('Users', 'consent_marketing', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('Users', 'consent_at', 'TEXT');
ensureColumn('Users', 'consent_source', 'TEXT');
ensureColumn('Users', 'consent_ip', 'TEXT');
ensureColumn('Users', 'unsubscribe_token', 'TEXT');
ensureColumn('Users', 'unsubscribed_at', 'TEXT');
ensureColumn('Users', 'google_id', 'TEXT');
ensureColumn('Users', 'must_change_password', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('Users', 'session_version', 'INTEGER NOT NULL DEFAULT 0');
db.exec(`CREATE TABLE IF NOT EXISTS AdminAuditLogs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_id INTEGER,
  actor_email TEXT,
  target_id INTEGER,
  action TEXT NOT NULL,
  details TEXT,
  created_at TEXT NOT NULL
)`);
db.exec('CREATE INDEX IF NOT EXISTS idx_admin_audit_target ON AdminAuditLogs(target_id, created_at)');
db.exec('CREATE INDEX IF NOT EXISTS idx_users_google ON Users(google_id)');
ensureColumn('ContactMessages', 'consent_marketing', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('ContactMessages', 'consent_at', 'TEXT');
ensureColumn('ContactMessages', 'consent_source', 'TEXT');
ensureColumn('ContactMessages', 'consent_ip', 'TEXT');
ensureColumn('ContactMessages', 'unsubscribe_token', 'TEXT');
ensureColumn('ContactMessages', 'unsubscribed_at', 'TEXT');
ensureColumn('Licenses', 'temp_full_access_until', 'TEXT');
ensureColumn('Licenses', 'temp_full_access_granted_by', 'TEXT');
ensureColumn('Licenses', 'temp_full_access_reason', 'TEXT');

/* ------------------------------ Seed ------------------------------ */

const DEFAULT_SITE_SETTINGS: Record<string, string> = {
  siteName: 'Polimersoft',
  siteSubtitle: 'Apart & Yurt Yönetim Sistemi',
  whatsapp: '905435073342',
  email: 'info@polimersoft.com',
  phone: '+90 543 507 33 42',
  address: 'Gaziosmanpaşa, İstanbul',
  workingHours: 'Hafta içi 09:00 - 18:00',
  about:
    'Polimersoft, apart ve yurt işletmelerinin günlük operasyonunu tek panelde toplayan bir yönetim yazılımıdır. Oda ve yatak takibinden taksitlere, giriş-çıkış kayıtlarından bakım taleplerine kadar işletmenin ihtiyaç duyduğu her şey aynı yerde durur. Amacımız, işletmecilere defter ve tablo karmaşası yerine sakin ve okunur bir çalışma alanı bırakmak.',
  kvkk_text:
    '6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") kapsamında bu aydınlatma metni, veri sorumlusu Polimersoft tarafından hazırlanmıştır.\n\n' +
    '1. İşlenen Kişisel Veriler\n' +
    'Kayıt ve iletişim formları ile platform kullanımı sırasında işletme adı, yetkili adı soyadı, kullanıcı adı, e-posta adresi, telefon numarası, şehir, şifre (geri döndürülemez biçimde hash\'lenir), IP adresi, oturum ve işlem güvenliği kayıtları; işletmenin sisteme eklediği misafir, oda, yatak, sözleşme ve ödeme verileri işlenir. Pazarlama amaçlı iletişim izni vermeniz hâlinde izin durumunuz, izin tarihi ve kaynağı da saklanır.\n\n' +
    '2. İşleme Amaçları\n' +
    'Veriler; barınma hizmetinin ve işletme hesabının yönetimi, sözleşmenin ifası, ödeme takibi, sistem güvenliği, destek taleplerinin yanıtlanması ve yasal yükümlülüklerin yerine getirilmesi amacıyla işlenir. Ayrı açık rızanız bulunması hâlinde ürün, kampanya ve duyuru bilgilendirmeleri için de kullanılabilir.\n\n' +
    '3. Hukuki Sebepler\n' +
    'Veriler; sözleşmenin kurulması veya ifası, veri sorumlusunun meşru menfaati ve yasal yükümlülüklerin yerine getirilmesi hukuki sebeplerine dayanılarak işlenir. Pazarlama amaçlı iletişim yalnızca açık rızanıza dayanır; rızanızı dilediğiniz zaman geri alabilirsiniz.\n\n' +
    '4. Saklama Yeri ve Süresi\n' +
    'Veriler, Türkiye\'de bulunan hizmet aldığımız sunucu altyapısı üzerinde barındırılır. Hesap ve hizmet verileri üyelik süresi boyunca ve hesap kapatıldıktan sonra en fazla 2 yıl, iletişim kayıtları talebin sonuçlanmasından itibaren en fazla 2 yıl, pazarlama iznine ilişkin kayıtlar izin geri alınana kadar saklanır; yasal saklama süreleri bunun dışındadır. Sürenin sonunda veriler silinir, yok edilir veya anonim hâle getirilir.\n\n' +
    '5. Aktarım\n' +
    'Kişisel verileriniz yasal yükümlülükler dışında üçüncü kişilerle paylaşılmaz ve reklam amacıyla satılmaz. Barındırma, e-posta ve güvenlik altyapısı sağlayıcılarıyla yalnızca hizmetin gerektirdiği ölçüde ve gizlilik güvencesi altında paylaşılabilir. Sitede kullanılan Cloudflare Turnstile (CAPTCHA), Google Fonts ve WhatsApp gibi üçüncü taraf hizmetleri nedeniyle kişisel verileriniz yurt dışına aktarılabilir; bu aktarımlar KVKK’nın yurt dışına aktarım hükümleri ve uygun güvenceler kapsamında yapılır.\n\n' +
    '6. Haklarınız ve Başvuru\n' +
    'KVKK madde 11 kapsamında verilerinize erişme, düzeltilmesini, silinmesini veya yok edilmesini talep etme, işlemeye itiraz etme ve kanuna aykırı işleme nedeniyle zararın giderilmesini talep etme haklarına sahipsiniz. Taleplerinizi info@polimersoft.com adresine iletebilirsiniz; başvurular en geç 30 gün içinde yanıtlanır.\n\n' +
    '7. Ön Bilgilendirme ve Abonelik Koşulları\n' +
    'Sitede online ödeme veya checkout bulunmaz. Fiyatlar, KDV dahil tutarlar ve ön bilgilendirme satın alma öncesinde tarafınıza iletilir. Hizmet dijitaldir; ödeme onaylandığında lisans hesabınıza elektronik olarak tanımlanır ve panel erişiminiz açılır. 6502 sayılı Kanun m.15/1-ğ ve Mesafeli Sözleşmeler Yönetmeliği uyarınca dijital hizmetin ifasına başlandığı anda cayma hakkı kullanılamaz; ifaya başlanmamışsa 14 gün içinde iade edilir. Abonelik süre sonunda otomatik yenilenmez; süre bitiminde yenileme talebiniz üzerine uzatılır. İptal ve iade taleplerinizi info@polimersoft.com adresine veya WhatsApp üzerinden iletebilirsiniz.\n\n' +
    'Veri sorumlusu: Polimersoft',
  cookie_policy_text:
    'Sitemizde oturum yönetimi ve güvenlik için zorunlu çerezler kullanılır. Onayınız hâlinde, deneyimi iyileştirmek amacıyla analitik çerezler de çalıştırılabilir. Çerez tercihlerinizi istediğiniz zaman sayfa altındaki “Çerez Ayarları” bağlantısından değiştirebilirsiniz. Zorunlu çerezler devre dışı bırakıldığında giriş gibi temel işlevler çalışmayabilir.',
  privacy_policy_text:
    'Veri sorumlusu Polimersoft’tur. Kişisel veriler yalnızca hizmetin sunulması, sözleşmenin ifası ve yasal yükümlülükler için işlenir. Verilere erişim, yetkilendirilmiş personelle sınırlıdır. İşletme hesabınız silindiğinde, yasal saklama yükümlülüğü bulunmayan kayıtlar makul süre içinde silinir. Talepleriniz için info@polimersoft.com adresine yazabilirsiniz.',
  terms_text:
    'Polimersoft hizmetini kullanırken hesap bilgilerinizin doğruluğundan ve gizliliğinden siz sorumlusunuz. Platform, barınma hizmetinin kendisini sunmaz; işletmenizin operasyonunu yönetmesine yardımcı olur. Lisans süresi boyunca hizmete erişim sağlanır. Hizmetin kötüye kullanımı, tersine mühendislik veya üçüncü kişilere yetkisiz erişim sağlanması hâlinde hesap askıya alınabilir.',
  // SMTP (optional; env overrides these)
  smtp_host: '', smtp_port: '587', smtp_user: '', smtp_pass: '', smtp_from: 'Polimersoft <info@polimersoft.com>', smtp_secure: '0',
  // CAPTCHA site keys (secrets should be set via env; stored values supported as fallback)
  turnstile_site_key: '', recaptcha_site_key: '',
  // Bakım modu
  maintenance_mode: '0',
  maintenance_message: 'Sitemiz kısa süreli bakım çalışmasında. En kısa sürede tekrar hizmetinizdeyiz.',
};

function maintenancePage(message: string): string {
  const safe = (message || 'Sitemiz kısa süreli bakım çalışmasında. En kısa sürede tekrar hizmetinizdeyiz.')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Bakımdayız · Polimersoft Apart & Yurt</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f7f6f2;color:#0f1c33;font-family:system-ui,-apple-system,Segoe UI,sans-serif;padding:24px}main{max-width:480px;text-align:center}.badge{display:inline-flex;align-items:center;gap:8px;border:1px solid #d8d3c6;border-radius:999px;padding:6px 14px;font-size:12px;font-weight:700;color:#8a6a2f;background:#fff}.dot{width:7px;height:7px;border-radius:50%;background:#c9a36a}h1{margin:18px 0 10px;font-size:28px;line-height:1.2}p{margin:0;color:#5b6779;line-height:1.6}.info{margin-top:24px;font-size:13px;color:#8a94a3}</style></head>
<body><main><div class="badge"><span class="dot"></span>Bakım modu</div><h1>Kısa bir bakım çalışması yapıyoruz</h1><p>${safe}</p><p class="info">Polimersoft &middot; Gaziosmanpaşa, İstanbul &middot; +90 543 507 33 42 &middot; info@polimersoft.com</p></main></body></html>`;
}

function upsertSiteSetting(key: string, value: string) {
  const stored = key === 'smtp_pass' ? encryptSecret(value) : value;
  db.prepare(
    'INSERT INTO SiteSettings (keyName, value) VALUES (?, ?) ON CONFLICT(keyName) DO UPDATE SET value = excluded.value'
  ).run(key, stored);
}
function getSiteSetting(key: string): string | undefined {
  const row = db.prepare('SELECT value FROM SiteSettings WHERE keyName = ?').get(key) as any;
  return row?.value;
}

if ((db.prepare('SELECT COUNT(*) c FROM SiteSettings').get() as any).c === 0) {
  for (const [k, v] of Object.entries(DEFAULT_SITE_SETTINGS)) upsertSiteSetting(k, v);
}
// Make sure any newly added default keys exist.
for (const [k, v] of Object.entries(DEFAULT_SITE_SETTINGS)) {
  if (getSiteSetting(k) === undefined) upsertSiteSetting(k, v);
}
{
  const cur = getSiteSetting('kvkk_text') || '';
  if (cur.includes('Polimersoft') && (!cur.includes('Saklama Yeri') || !cur.includes('Ön Bilgilendirme') || !cur.includes('yurt dışına aktarılabilir'))) {
    upsertSiteSetting('kvkk_text', DEFAULT_SITE_SETTINGS.kvkk_text);
  }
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
    .prepare('INSERT INTO Properties (name, code, email, phone, address, city, status, createdAt) VALUES (?,?,?,?,?,?,?,?)')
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
  let initialPassword = process.env.SUPER_ADMIN_PASSWORD || '';
  if (!initialPassword) {
    initialPassword = crypto.randomBytes(18).toString('base64url');
    console.warn('[seed] SUPER_ADMIN_PASSWORD tanımlı değil. İlk süper yönetici için rastgele bir şifre üretildi; lütfen SUPER_ADMIN_PASSWORD ortam değişkenini ayarlayın veya ilk girişten sonra şifreyi sıfırlayın.');
  }
  db.prepare(
    'INSERT INTO Users (property_id, email, username, fullName, role, password_hash, status, email_verified, createdAt) VALUES (?,?,?,?,?,?,?,?,?)'
  ).run(null, SUPER_ADMIN_EMAIL, 'superadmin', 'Polimersoft Süper Admin', 'super_admin', hashPassword(initialPassword), 'active', 1, now);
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
    'INSERT INTO Users (property_id, email, username, fullName, role, password_hash, status, email_verified, createdAt) VALUES (?,?,?,?,?,?,?,?,?)'
  ).run(demoProp, 'demo@polimersoft.com', 'admin', 'Demo Yurt Müdürü', 'manager', hashPassword('admin'), 'active', 1, now);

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

/* ------------------------------ Mail / CAPTCHA ------------------------------ */

function smtpConfig() {
  const host = process.env.SMTP_HOST || getSiteSetting('smtp_host') || '';
  const port = Number(process.env.SMTP_PORT || getSiteSetting('smtp_port') || 587);
  const user = process.env.SMTP_USER || getSiteSetting('smtp_user') || '';
  const pass = process.env.SMTP_PASS || decryptSecret(getSiteSetting('smtp_pass') || '');
  const from = process.env.SMTP_FROM || getSiteSetting('smtp_from') || 'Polimersoft <info@polimersoft.com>';
  const secure = (process.env.SMTP_SECURE || getSiteSetting('smtp_secure') || '0') === '1';
  return { host, port, user, pass, from, secure };
}

function otpEmailHtml(code: string): string {
  return `<!doctype html><html><body style="margin:0;background:#f4f7fb;font-family:Arial,Helvetica,sans-serif;color:#0e1a2b">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f7fb;padding:32px 0">
    <tr><td align="center">
      <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 10px 30px rgba(10,22,40,.08)">
        <tr><td style="background:#0a1628;padding:26px 32px">
          <span style="display:inline-block;font-size:20px;font-weight:800;color:#ffffff;letter-spacing:-.02em">Polimersoft</span>
          <span style="display:block;font-size:10px;letter-spacing:.16em;color:#ffa14a;text-transform:uppercase;margin-top:4px">Apart &amp; Yurt</span>
        </td></tr>
        <tr><td style="padding:32px">
          <h1 style="font-size:20px;margin:0 0 8px">E-posta adresinizi doğrulayın</h1>
          <p style="font-size:14px;line-height:1.6;color:#475569;margin:0 0 22px">Polimersoft hesabınızı etkinleştirmek için aşağıdaki 6 haneli doğrulama kodunu girin. Kod 10 dakika geçerlidir.</p>
          <div style="text-align:center;margin:0 0 22px">
            <div style="display:inline-block;background:#fff4ea;border:1px solid #ffe0c4;border-radius:12px;padding:18px 28px;font-size:34px;font-weight:800;letter-spacing:.4em;color:#b8540c">${code}</div>
          </div>
          <p style="font-size:12px;line-height:1.6;color:#94a3b8;margin:0">Bu kodu siz istemediyseniz bu e-postayı dikkate almayın. Hesabınıza erişim kodla sağlanır; kodu kimseyle paylaşmayın.</p>
        </td></tr>
        <tr><td style="padding:18px 32px;background:#f8fafc;border-top:1px solid #eef2f7;font-size:11px;color:#94a3b8">Bu e-posta Polimersoft tarafından otomatik olarak gönderilmiştir.<br><span style="display:block;margin-top:6px">E-postayı gelen kutunuzda göremiyorsanız spam / gereksiz klasörünü kontrol etmeyi unutmayın. Gönderen adresini (info@polimersoft.com) güvenli listeye ekleyebilirsiniz.</span></td></tr>
      </table>
    </td></tr>
  </table></body></html>`;
}

async function sendMail(to: string, subject: string, html: string): Promise<{ sent: boolean; dev?: boolean }> {
  const cfg = smtpConfig();
  if (!cfg.host) {
    console.log(`[mail:dev] SMTP yapılandırılmamış. To=${to} Subject=${subject}`);
    return { sent: false, dev: true };
  }
  const transport = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: cfg.user ? { user: cfg.user, pass: cfg.pass } : undefined,
  });
  await transport.sendMail({ from: cfg.from, to, subject, html });
  return { sent: true };
}

async function sendCodeEmail(email: string, subject: string, code: string): Promise<{ sent: boolean; dev?: boolean }> {
  const result = await sendMail(email, subject, otpEmailHtml(code));
  if (result.dev) console.log(`[mail:dev] OTP for ${email}: ${code}`);
  return result;
}

async function sendOtpEmail(email: string, code: string): Promise<{ sent: boolean; dev?: boolean }> {
  return sendCodeEmail(email, 'Polimersoft · E-posta doğrulama kodunuz', code);
}

function escapeHtml(v: string): string {
  return String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as Record<string, string>)[c]);
}

function passwordResetEmailHtml(opts: { name: string; login: string; password: string; mustChange: boolean }): string {
  const safeName = escapeHtml(opts.name || '');
  const safeLogin = escapeHtml(opts.login);
  const safePassword = escapeHtml(opts.password);
  const changeWarning = opts.mustChange
    ? `<p style="font-size:13px;line-height:1.6;color:#b8540c;background:#fff4ea;border:1px solid #ffe0c4;border-radius:10px;padding:12px 14px;margin:0 0 18px">İlk girişte şifrenizi değiştirmeniz gerekiyor. Panel sizden yeni bir şifre belirlemenizi isteyecek.</p>`
    : '';
  return `<!doctype html><html><body style="margin:0;background:#f4f7fb;font-family:Arial,Helvetica,sans-serif;color:#0e1a2b">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f7fb;padding:32px 0">
    <tr><td align="center">
      <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 10px 30px rgba(10,22,40,.08)">
        <tr><td style="background:#0a1628;padding:26px 32px">
          <span style="display:inline-block;font-size:20px;font-weight:800;color:#ffffff;letter-spacing:-.02em">Polimersoft</span>
          <span style="display:block;font-size:10px;letter-spacing:.16em;color:#ffa14a;text-transform:uppercase;margin-top:4px">Apart &amp; Yurt</span>
        </td></tr>
        <tr><td style="padding:32px">
          <h1 style="font-size:20px;margin:0 0 8px">Şifreniz sıfırlandı</h1>
          <p style="font-size:14px;line-height:1.6;color:#475569;margin:0 0 20px">Merhaba ${safeName}, hesabınızın şifresi yönetici tarafından sıfırlandı. Aşağıdaki bilgilerle giriş yapabilirsiniz.</p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px">
            <tr><td style="padding:6px 0;font-size:12px;color:#94a3b8;text-transform:uppercase;letter-spacing:.08em">Giriş adresi</td></tr>
            <tr><td style="padding:0 0 14px;font-size:15px;font-weight:700;color:#0a1628">${safeLogin}</td></tr>
            <tr><td style="padding:6px 0;font-size:12px;color:#94a3b8;text-transform:uppercase;letter-spacing:.08em">Geçici şifre</td></tr>
            <tr><td style="padding:0"><div style="display:inline-block;background:#fff4ea;border:1px solid #ffe0c4;border-radius:12px;padding:14px 20px;font-size:22px;font-weight:800;letter-spacing:.08em;color:#b8540c;font-family:Consolas,Menlo,monospace">${safePassword}</div></td></tr>
          </table>
          ${changeWarning}
          <p style="font-size:13px;line-height:1.6;color:#475569;margin:0 0 8px">Giriş sayfası: <a href="https://apart.polimersoft.com" style="color:#b8540c;font-weight:700">apart.polimersoft.com</a></p>
          <p style="font-size:12px;line-height:1.6;color:#94a3b8;margin:0">Bu şifreyi kimseyle paylaşmayın. Bu işlemi siz istemediyseniz lütfen info@polimersoft.com adresinden bizimle iletişime geçin.</p>
        </td></tr>
        <tr><td style="padding:18px 32px;background:#f8fafc;border-top:1px solid #eef2f7;font-size:11px;color:#94a3b8">Bu e-posta Polimersoft tarafından otomatik olarak gönderilmiştir.<br><span style="display:block;margin-top:6px">E-postayı gelen kutunuzda göremiyorsanız spam / gereksiz klasörünü kontrol etmeyi unutmayın. Gönderen adresini (info@polimersoft.com) güvenli listeye ekleyebilirsiniz.</span></td></tr>
      </table>
    </td></tr>
  </table></body></html>`;
}

/* CAPTCHA provider resolution */
function captchaProvider(): 'turnstile' | 'recaptcha' | 'builtin' {
  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY;
  const recaptchaSecret = process.env.RECAPTCHA_SECRET_KEY;
  const turnstileSite = process.env.TURNSTILE_SITE_KEY || getSiteSetting('turnstile_site_key');
  const recaptchaSite = process.env.RECAPTCHA_SITE_KEY || getSiteSetting('recaptcha_site_key');
  if (turnstileSecret && turnstileSite) return 'turnstile';
  if (recaptchaSecret && recaptchaSite) return 'recaptcha';
  return 'builtin';
}
function captchaSiteKey(): string {
  const provider = captchaProvider();
  if (provider === 'turnstile') return process.env.TURNSTILE_SITE_KEY || getSiteSetting('turnstile_site_key') || '';
  if (provider === 'recaptcha') return process.env.RECAPTCHA_SITE_KEY || getSiteSetting('recaptcha_site_key') || '';
  return '';
}

function captchaSvg(a: number, b: number): string {
  const rnd = (n: number) => Math.floor(Math.random() * n);
  const noise = Array.from({ length: 6 }, () => {
    const x1 = rnd(200), y1 = rnd(70), x2 = rnd(200), y2 = rnd(70);
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#c7d2e0" stroke-width="1"/>`;
  }).join('');
  const rot = (deg: number) => `rotate(${deg} 0 0)`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="70" viewBox="0 0 200 70">
  <rect width="200" height="70" fill="#f4f7fb"/>
  ${noise}
  <text x="26" y="46" font-family="Arial" font-size="34" font-weight="700" fill="#0a1628" transform="${rot(-6)}">${a}</text>
  <text x="72" y="46" font-family="Arial" font-size="30" font-weight="700" fill="#d9660f">+</text>
  <text x="104" y="46" font-family="Arial" font-size="34" font-weight="700" fill="#0a1628" transform="${rot(5)}">${b}</text>
  <text x="150" y="46" font-family="Arial" font-size="30" font-weight="700" fill="#d9660f">= ?</text>
</svg>`;
}

function issueCaptcha(): { token: string; svg: string } {
  const a = 1 + Math.floor(Math.random() * 9);
  const b = 1 + Math.floor(Math.random() * 9);
  const jti = crypto.randomBytes(16).toString('hex');
  const exp = Date.now() + 5 * 60 * 1000;
  db.prepare('INSERT INTO CaptchaTokens (jti, answer, exp) VALUES (?,?,?)').run(jti, String(a + b), exp);
  // prune expired
  db.prepare('DELETE FROM CaptchaTokens WHERE exp < ?').run(Date.now());
  const body = Buffer.from(JSON.stringify({ jti, exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(body).digest('base64url');
  return { token: `${body}.${sig}`, svg: captchaSvg(a, b) };
}

function consumeBuiltinCaptcha(token: string, answer: string): boolean {
  try {
    const [body, sig] = String(token || '').split('.');
    if (!body || !sig) return false;
    const expected = crypto.createHmac('sha256', getSessionSecret()).update(body).digest('base64url');
    if (expected.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) return false;
    const data = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!data.jti || !data.exp || data.exp < Date.now()) return false;
    const row = db.prepare('SELECT answer, exp FROM CaptchaTokens WHERE jti = ?').get(data.jti) as any;
    if (!row) return false; // single use: missing row = already used or expired
    db.prepare('DELETE FROM CaptchaTokens WHERE jti = ?').run(data.jti);
    if (row.exp < Date.now()) return false;
    return String(answer).trim() === String(row.answer);
  } catch {
    return false;
  }
}

async function verifyExternalCaptcha(provider: 'turnstile' | 'recaptcha', token: string, ip: string): Promise<boolean> {
  try {
    const secret = provider === 'turnstile' ? process.env.TURNSTILE_SECRET_KEY! : process.env.RECAPTCHA_SECRET_KEY!;
    const url =
      provider === 'turnstile'
        ? 'https://challenges.cloudflare.com/turnstile/v0/siteverify'
        : 'https://www.google.com/recaptcha/api/siteverify';
    const form = new URLSearchParams({ secret, response: token, remoteip: ip });
    const r = await fetch(url, { method: 'POST', body: form, headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
    const data: any = await r.json();
    return !!data.success;
  } catch {
    return false;
  }
}

async function verifyCaptcha(req: express.Request): Promise<boolean> {
  const provider = captchaProvider();
  const body = (req.body || {}) as any;
  if (provider === 'builtin') {
    return consumeBuiltinCaptcha(String(body.captchaToken || ''), String(body.captchaAnswer || ''));
  }
  const token = String(body.captchaToken || '');
  if (!token) return false;
  return verifyExternalCaptcha(provider, token, req.ip || '');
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
          const err: any = new Error(`Lisans paketiniz en fazla ${lic.maxBeds} yatak destekliyor.`);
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
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: IS_PROD
        ? {
            directives: {
              defaultSrc: ["'self'"],
              scriptSrc: ["'self'", 'https://challenges.cloudflare.com', 'https://www.google.com', 'https://www.gstatic.com'],
              styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
              fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
              imgSrc: ["'self'", 'data:'],
              connectSrc: ["'self'"],
              frameSrc: ['https://challenges.cloudflare.com', 'https://www.google.com'],
              frameAncestors: ["'none'"],
              objectSrc: ["'none'"],
              baseUri: ["'self'"],
              formAction: ["'self'"],
              upgradeInsecureRequests: [],
            },
          }
        : false,
      frameguard: { action: 'deny' },
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
      crossOriginEmbedderPolicy: false,
      hsts: IS_PROD ? { maxAge: 15552000, includeSubDomains: true } : false,
    })
  );

  app.use(express.json({ limit: '1mb' }));

  // Bakım modu: süper admin paneli, giriş ve API'ler açık kalır; ziyaretçiler bakım ekranı görür.
  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    const p = req.path || '/';
    if (
      p.startsWith('/api') ||
      p === '/super-admin' || p.startsWith('/super-admin/') ||
      p === '/login' || p.startsWith('/login/') ||
      p === '/panel' || p.startsWith('/panel/') ||
      p === '/admin' || p.startsWith('/admin/') ||
      p.startsWith('/assets/') || p.startsWith('/uploads/') || p.startsWith('/media/') ||
      p.startsWith('/@') || p.startsWith('/src/') || p.startsWith('/node_modules/') ||
      /\.[a-z0-9]+$/i.test(p)
    ) return next();
    if (getSiteSetting('maintenance_mode') !== '1') return next();
    res.status(503);
    res.setHeader('Retry-After', '3600');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.send(maintenancePage(getSiteSetting('maintenance_message') || ''));
  });

  // No-cache for API responses (prevents sensitive data in shared caches)
  // and a UTF-8 charset default for text/JSON payloads.
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    next();
  });

  /* --------------------- CSRF / origin guard --------------------- */
  const allowedOrigins = (): string[] => {
    const list: string[] = [];
    if (APP_URL) list.push(APP_URL.replace(/\/$/, ''));
    return list;
  };
  app.use('/api', (req, res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    const origin = req.headers.origin;
    if (origin) {
      const host = req.headers.host || '';
      const sameOriginHosts = [`https://${host}`, `http://${host}`, `https://apart.polimersoft.com`];
      if (![...sameOriginHosts, ...allowedOrigins()].some((o) => o && origin.startsWith(o))) {
        return res.status(403).json({ error: 'CSRF', message: 'Geçersiz istek kaynağı.' });
      }
    }
    // Require a JSON content-type for body-carrying methods. DELETE has no body;
    // it is protected by the Origin check above + SameSite=Strict cookie.
    if (['POST', 'PUT', 'PATCH'].includes(req.method)) {
      const ct = String(req.headers['content-type'] || '');
      if (!ct.includes('application/json')) {
        return res.status(415).json({ error: 'UNSUPPORTED_MEDIA_TYPE', message: 'Content-Type application/json olmalıdır.' });
      }
    }
    next();
  });

  /* --------------------- rate limiters --------------------- */
  const jsonLimiter = (windowMs: number, limit: number) =>
    rateLimit({ windowMs, limit, standardHeaders: true, legacyHeaders: false });

  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'TOO_MANY_ATTEMPTS', message: 'Çok fazla başarısız deneme. Lütfen 15 dakika sonra tekrar deneyin.' },
    keyGenerator: (req) => `${req.ip}|${String((req.body as any)?.identifier || '').toLowerCase()}`,
  });
  const registerLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 8,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'TOO_MANY_REQUESTS', message: 'Çok fazla kayıt isteği. Lütfen daha sonra tekrar deneyin.' },
    keyGenerator: (req) => `${req.ip}`,
  });
  const otpLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 12,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'TOO_MANY_ATTEMPTS', message: 'Çok fazla kod denemesi. Lütfen sonra tekrar deneyin.' },
    keyGenerator: (req) => `${req.ip}|${String((req.body as any)?.identifier || '').toLowerCase()}`,
  });
  const resendLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'TOO_MANY_REQUESTS', message: 'Çok fazla kod isteği. Lütfen daha sonra tekrar deneyin.' },
    keyGenerator: (req) => `${req.ip}|${String((req.body as any)?.identifier || '').toLowerCase()}`,
  });
  const forgotLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'TOO_MANY_REQUESTS', message: 'Çok fazla şifre sıfırlama isteği. Lütfen sonra tekrar deneyin.' },
    keyGenerator: (req) => `${req.ip}|${String((req.body as any)?.identifier || '').toLowerCase()}`,
  });
  const contactLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'TOO_MANY_REQUESTS', message: 'Çok fazla mesaj. Lütfen daha sonra tekrar deneyin.' },
    keyGenerator: (req) => `${req.ip}`,
  });
  const oauthCallbackLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'TOO_MANY_REQUESTS', message: 'Çok fazla Google giriş denemesi. Lütfen daha sonra tekrar deneyin.' },
  });
  app.use('/api/', jsonLimiter(15 * 60 * 1000, 3000));

  /* --------------------- auth middleware --------------------- */
  const mustChangePassword = (ctx: AuthContext) => ctx.user.must_change_password === 1 && !ctx.imp;
  const requireAuth = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const ctx = authContext(req);
    if (!ctx) return res.status(401).json({ error: 'UNAUTHORIZED', message: 'Oturum bulunamadı.' });
    if (mustChangePassword(ctx)) return res.status(403).json({ error: 'MUST_CHANGE_PASSWORD', message: 'Devam etmek için şifrenizi değiştirmeniz gerekiyor.' });
    (req as any).user = ctx.user;
    (req as any).imp = ctx.imp;
    next();
  };
  const requireSuper = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const ctx = authContext(req);
    if (!ctx) return res.status(401).json({ error: 'UNAUTHORIZED' });
    if (ctx.user.role !== 'super_admin') return res.status(403).json({ error: 'FORBIDDEN' });
    if (mustChangePassword(ctx)) return res.status(403).json({ error: 'MUST_CHANGE_PASSWORD', message: 'Devam etmek için şifrenizi değiştirmeniz gerekiyor.' });
    (req as any).user = ctx.user;
    (req as any).imp = ctx.imp;
    next();
  };
  const requireTenant = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const ctx = authContext(req);
    if (!ctx) return res.status(401).json({ error: 'UNAUTHORIZED', message: 'Oturum bulunamadı.' });
    const user = ctx.user;
    if (mustChangePassword(ctx)) return res.status(403).json({ error: 'MUST_CHANGE_PASSWORD', message: 'Devam etmek için şifrenizi değiştirmeniz gerekiyor.' });
    if (user.email_verified !== 1) return res.status(403).json({ error: 'EMAIL_NOT_VERIFIED' });
    if (!user.property_id) return res.status(403).json({ error: 'NO_PROPERTY' });
    const property = db.prepare('SELECT * FROM Properties WHERE id = ?').get(user.property_id) as any;
    if (!property) return res.status(403).json({ error: 'NO_PROPERTY' });
    if (property.status === 'suspended') {
      return res.status(403).json({ error: 'SUSPENDED', message: 'Hesabınız askıya alınmış.' });
    }
    const lic = licenseInfo(user.property_id);
    if (lic.expired) {
      return res.status(403).json({ error: 'LICENSE_EXPIRED', message: 'Lisans süreniz doldu.', license: lic });
    }
    (req as any).user = user;
    (req as any).imp = ctx.imp;
    (req as any).property = property;
    (req as any).license = lic;
    next();
  };
  const requireManager = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    if ((req as any).user?.role !== 'manager') return res.status(403).json({ error: 'FORBIDDEN', message: 'Bu işlem için yönetici yetkisi gerekli.' });
    next();
  };

  const mePayload = (user: SessionUser, imp: ImpersonationInfo | null = null) => {
    const property = user.property_id ? (db.prepare('SELECT * FROM Properties WHERE id = ?').get(user.property_id) as any) : null;
    const license = user.property_id ? licenseInfo(user.property_id) : null;
    return {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        property_id: user.property_id,
        email_verified: user.email_verified === 1,
      },
      property,
      license,
      mustChangePassword: user.must_change_password === 1 && !imp,
      impersonation: imp
        ? { adminId: imp.adminId, adminEmail: imp.adminEmail, targetEmail: user.email, targetName: user.fullName || user.username, expiresAt: imp.exp }
        : null,
    };
  };

  /* --------------------- CAPTCHA endpoints --------------------- */
  app.get('/api/auth/captcha-config', (_req, res) => {
    res.json({ provider: captchaProvider(), siteKey: captchaSiteKey() });
  });
  app.get('/api/auth/captcha', (_req, res) => {
    // Always use the built-in math captcha for this endpoint (used when provider === 'builtin').
    const { token, svg } = issueCaptcha();
    res.json({ token, svg });
  });

  /* --------------------- OTP helpers --------------------- */
  function issueOtp(user: any): { code: string } {
    const code = generateOtp();
    const now = new Date();
    db.prepare(
      'UPDATE Users SET otp_hash = ?, otp_expires_at = ?, otp_attempts = 0, otp_last_sent_at = ? WHERE id = ?'
    ).run(hashOtp(code), new Date(now.getTime() + 10 * 60 * 1000).toISOString(), now.toISOString(), user.id);
    return { code };
  }
  function findByIdentifier(identifier: string): any | null {
    return (
      (db
        .prepare('SELECT * FROM Users WHERE lower(username) = lower(?) OR lower(email) = lower(?) LIMIT 1')
        .get(identifier.trim(), identifier.trim()) as any) || null
    );
  }

  function activateOnVerify(user: any): any {
    let propertyId = user.property_id as number | null;
    if (!propertyId) {
      propertyId = createProperty({
        name: user.business_name || `${user.username} İşletmesi`,
        email: user.email || '',
        phone: user.business_phone || '',
        city: user.business_city || '',
        plan: 'trial',
      });
    }
    db.prepare("UPDATE Users SET property_id = ?, email_verified = 1, status = 'active', otp_hash = NULL, otp_attempts = 0, otp_expires_at = NULL WHERE id = ?").run(propertyId, user.id);
    return db.prepare('SELECT * FROM Users WHERE id = ?').get(user.id);
  }

  /* --------------------- auth routes --------------------- */
  // Polimersoft panelinden tek tıkla süper admin girişi (HMAC imzalı kısa ömürlü token)
  app.get('/api/sso/enter', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    try {
      const secret = process.env.SSO_SHARED_SECRET || '';
      const token = String(req.query.token || '');
      if (secret.length < 16 || !token) return res.status(404).send('SSO kapalı');
      const [payload, sig] = token.split('.');
      if (!payload || !sig) return res.status(400).send('Geçersiz token');
      const expected = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
      const a = Buffer.from(sig);
      const b = Buffer.from(expected);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return res.status(403).send('Geçersiz imza');
      const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { aud?: string; exp?: number };
      const now = Math.floor(Date.now() / 1000);
      if (data.aud !== 'apart' || typeof data.exp !== 'number' || data.exp < now) return res.status(403).send('Token süresi dolmuş');
      const user = db.prepare("SELECT * FROM Users WHERE role = 'super_admin' AND status = 'active' ORDER BY id LIMIT 1").get() as any;
      if (!user) return res.status(404).send('Süper admin bulunamadı');
      setSession(res, user);
      auditLog(user.property_id ?? null, user.id ?? null, 'auth.sso.ok', 'Polimersoft panelinden süper admin girişi', req.ip);
      return res.redirect(302, '/super-admin');
    } catch {
      return res.status(400).send('SSO hatası');
    }
  });

  /* --------------------- Google OAuth (login + register) --------------------- */
  const GOOGLE_AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
  const GOOGLE_TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';

  app.get('/api/auth/google', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) return res.redirect(302, '/login?oauth_error=disabled');
    const redirectUri = `${oauthOrigin(req)}/api/auth/google/callback`;
    const state = crypto.randomBytes(16).toString('base64url');
    res.append('Set-Cookie', oauthStateCookie(state, OAUTH_STATE_MAX_AGE));
    const query =
      `client_id=${encodeURIComponent(GOOGLE_CLIENT_ID)}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&response_type=code` +
      `&scope=${encodeURIComponent('openid email profile')}` +
      `&state=${encodeURIComponent(state)}` +
      `&prompt=select_account`;
    return res.redirect(302, `${GOOGLE_AUTH_ENDPOINT}?${query}`);
  });

  app.get('/api/auth/google/callback', oauthCallbackLimiter, async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    const clearState = () => res.append('Set-Cookie', oauthStateCookie('', 0));
    const fail = (code: string) => {
      clearState();
      return res.redirect(302, `/login?oauth_error=${encodeURIComponent(code)}`);
    };
    try {
      if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) return fail('disabled');
      if (req.query.error) return fail('denied');
      const state = String(req.query.state || '');
      const cookieState = parseCookies(req)[OAUTH_STATE_COOKIE] || '';
      const stateBuf = Buffer.from(state);
      const cookieBuf = Buffer.from(cookieState);
      if (!state || !cookieState || stateBuf.length !== cookieBuf.length || !crypto.timingSafeEqual(stateBuf, cookieBuf)) {
        return fail('state');
      }
      const code = String(req.query.code || '');
      if (!code) return fail('token');

      const redirectUri = `${oauthOrigin(req)}/api/auth/google/callback`;
      const form = new URLSearchParams({
        code,
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      });
      let idToken = '';
      try {
        const tokenRes = await fetch(GOOGLE_TOKEN_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: form.toString(),
        });
        if (!tokenRes.ok) return fail('token');
        const tokenData = (await tokenRes.json()) as any;
        idToken = String(tokenData?.id_token || '');
      } catch {
        return fail('token');
      }
      if (!idToken) return fail('token');

      let claims: any;
      try {
        const payloadPart = idToken.split('.')[1] || '';
        claims = JSON.parse(Buffer.from(payloadPart, 'base64url').toString('utf8'));
      } catch {
        return fail('token');
      }
      const sub = String(claims?.sub || '').trim();
      const email = String(claims?.email || '').trim().toLowerCase();
      if (!sub || !email || !isValidEmail(email) || claims?.email_verified !== true) return fail('email');
      const displayName = cleanText(claims?.name, 160).trim() || email.split('@')[0];

      let user = (db.prepare('SELECT * FROM Users WHERE google_id = ? LIMIT 1').get(sub) as any) || null;
      if (!user) {
        user = (db.prepare('SELECT * FROM Users WHERE lower(email) = lower(?) ORDER BY id LIMIT 1').get(email) as any) || null;
      }

      if (user) {
        if (user.status === 'disabled') return fail('inactive');
        if (user.property_id) {
          const prop = db.prepare('SELECT status FROM Properties WHERE id = ?').get(user.property_id) as any;
          if (prop?.status === 'suspended') return fail('inactive');
        }
        try {
          if (user.status === 'pending') user = activateOnVerify(user);
          if (!user.google_id) db.prepare('UPDATE Users SET google_id = ? WHERE id = ?').run(sub, user.id);
          if (user.email_verified !== 1) db.prepare('UPDATE Users SET email_verified = 1 WHERE id = ?').run(user.id);
          user = db.prepare('SELECT * FROM Users WHERE id = ?').get(user.id) as any;
        } catch (e) {
          console.error('[oauth] account link failed:', (e as Error).message);
          return fail('signup');
        }
        if (!user || user.status !== 'active') return fail('inactive');
      } else {
        try {
          const now = new Date().toISOString();
          const businessName = cleanText(`${displayName} İşletmesi`, 160);
          const username = uniqueUsername(email.split('@')[0]);
          // Unverifiable placeholder: a scrypt hash of a random 256-bit secret nobody knows.
          const placeholderHash = hashPassword(crypto.randomBytes(32).toString('base64url'));
          const signup = db.transaction(() => {
            const info = db
              .prepare(
                'INSERT INTO Users (property_id, email, username, fullName, role, password_hash, status, email_verified, business_name, business_phone, business_city, createdAt, consent_marketing, consent_at, consent_source, consent_ip, unsubscribe_token, google_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)'
              )
              .run(
                null,
                email,
                username,
                displayName,
                'manager',
                placeholderHash,
                'active',
                1,
                businessName,
                '',
                '',
                now,
                0,
                now,
                'google_oauth',
                req.ip || null,
                crypto.randomBytes(16).toString('hex'),
                sub
              );
            const newId = Number(info.lastInsertRowid);
            const propertyId = createProperty({ name: businessName, email, plan: 'trial' });
            db.prepare('UPDATE Users SET property_id = ? WHERE id = ?').run(propertyId, newId);
            return db.prepare('SELECT * FROM Users WHERE id = ?').get(newId) as any;
          });
          user = signup();
        } catch (e) {
          console.error('[oauth] signup failed:', (e as Error).message);
          return fail('signup');
        }
        if (!user) return fail('signup');
      }

      setSession(res, user);
      auditLog(user.property_id ?? null, user.id ?? null, 'auth.google.ok', `Google ile giriş: ${user.username || user.email}`, req.ip);
      clearState();
      return res.redirect(302, user.role === 'super_admin' ? '/super-admin' : '/');
    } catch (e) {
      console.error('[oauth] callback failed:', (e as Error).message);
      return fail('signup');
    }
  });

  app.post('/api/auth/login', loginLimiter, async (req, res) => {
    if (!(await verifyCaptcha(req))) {
      return res.status(400).json({ error: 'CAPTCHA_FAILED', message: 'Güvenlik doğrulaması geçersiz veya süresi dolmuş. Lütfen tekrar deneyin.' });
    }
    const { identifier, password } = req.body || {};
    if (!identifier || !password) return res.status(400).json({ error: 'Eksik bilgi', message: 'Kullanıcı adı ve şifre gerekli.' });
    const user = findByIdentifier(String(identifier)) as any;
    // constant-cost path for non-existent users
    const ok = user ? verifyPassword(String(password), user.password_hash) : (verifyPassword(String(password), DUMMY_HASH), false);
    if (!user || !ok) {
      auditLog(user?.property_id ?? null, user?.id ?? null, 'auth.login.fail', `Başarısız giriş: ${String(identifier).slice(0, 80)}`, req.ip);
      return res.status(401).json({ error: 'INVALID_CREDENTIALS', message: 'Kullanıcı adı veya şifre hatalı.' });
    }
    if (user.status === 'disabled') return res.status(403).json({ error: 'DISABLED', message: 'Hesabınız devre dışı.' });
    if (user.status === 'pending' || user.email_verified !== 1) {
      return res.status(403).json({ error: 'EMAIL_NOT_VERIFIED', identifier: user.email || user.username, message: 'E-posta adresiniz doğrulanmamış. Lütfen doğrulama kodunu girin.' });
    }
    if (user.property_id) {
      const prop = db.prepare('SELECT status FROM Properties WHERE id = ?').get(user.property_id) as any;
      if (prop?.status === 'suspended') return res.status(403).json({ error: 'SUSPENDED', message: 'İşletme hesabı askıya alınmış.' });
    }
    setSession(res, user);
    auditLog(user.property_id ?? null, user.id ?? null, 'auth.login.ok', `Giriş: ${user.username || user.email}`, req.ip);
    res.json(mePayload(user));
  });

  app.post('/api/auth/register', registerLimiter, async (req, res) => {
    if (!(await verifyCaptcha(req))) {
      return res.status(400).json({ error: 'CAPTCHA_FAILED', message: 'Güvenlik doğrulaması geçersiz veya süresi dolmuş.' });
    }
    const { businessName, email, username, password, phone, city, kvkkAccepted, marketingAccepted } = req.body || {};
    if (!businessName || !email || !username || !password) {
      return res.status(400).json({ error: 'Eksik bilgi', message: 'İşletme adı, e-posta, kullanıcı adı ve şifre zorunlu.' });
    }
    if (!kvkkAccepted) return res.status(400).json({ error: 'KVKK', message: 'KVKK aydınlatma metnini onaylamanız gerekli.' });
    const cleanEmail = String(email).trim().toLowerCase();
    const cleanUser = String(username).trim();
    if (!isValidEmail(cleanEmail)) return res.status(400).json({ error: 'EMAIL', message: 'Geçerli bir e-posta adresi girin.' });
    if (!/^[a-zA-Z0-9._-]{3,40}$/.test(cleanUser)) return res.status(400).json({ error: 'USERNAME', message: 'Kullanıcı adı 3-40 karakter olmalı; harf, rakam, nokta, tire kullanın.' });
    if (String(password).length < 8) return res.status(400).json({ error: 'WEAK', message: 'Şifre en az 8 karakter olmalı.' });
    const exists = db.prepare('SELECT 1 FROM Users WHERE lower(username) = lower(?) OR lower(email) = lower(?)').get(cleanUser, cleanEmail);
    if (exists) return res.status(409).json({ error: 'EXISTS', message: 'Bu kullanıcı adı veya e-posta zaten kayıtlı.' });

    const now = new Date().toISOString();
    const info = db
      .prepare('INSERT INTO Users (property_id, email, username, fullName, role, password_hash, status, email_verified, business_name, business_phone, business_city, createdAt, consent_marketing, consent_at, consent_source, consent_ip, unsubscribe_token) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(
        null,
        cleanEmail,
        cleanUser,
        cleanText(businessName, 160) + ' Yöneticisi',
        'manager',
        hashPassword(String(password)),
        'pending',
        0,
        cleanText(businessName, 160),
        cleanText(phone, 40),
        cleanText(city, 80),
        now,
        marketingAccepted === true ? 1 : 0,
        new Date().toISOString(),
        'website_register',
        req.ip || null,
        crypto.randomBytes(16).toString('hex')
      );
    const user = db.prepare('SELECT * FROM Users WHERE id = ?').get(Number(info.lastInsertRowid)) as any;
    const { code } = issueOtp(user);
    try {
      await sendOtpEmail(cleanEmail, code);
    } catch (e) {
      console.error('[mail] OTP send failed:', (e as Error).message);
    }
    res.status(201).json({ pending: true, email: cleanEmail, username: cleanUser, message: 'Doğrulama kodu e-posta adresinize gönderildi.' });
  });

  app.post('/api/auth/resend-otp', resendLimiter, async (req, res) => {
    const identifier = String((req.body || {}).identifier || '').trim();
    if (!identifier) return res.status(400).json({ error: 'Eksik bilgi' });
    const user = findByIdentifier(identifier) as any;
    // Always act generic to avoid account enumeration.
    if (!user || user.email_verified === 1) {
      return res.json({ ok: true, cooldown: 60 });
    }
    const last = user.otp_last_sent_at ? new Date(user.otp_last_sent_at).getTime() : 0;
    const wait = 60_000 - (Date.now() - last);
    if (wait > 0) return res.status(429).json({ error: 'COOLDOWN', cooldown: Math.ceil(wait / 1000), message: 'Lütfen kodu tekrar istemeden önce bekleyin.' });
    const { code } = issueOtp(user);
    try {
      await sendOtpEmail(user.email, code);
    } catch (e) {
      console.error('[mail] OTP resend failed:', (e as Error).message);
    }
    res.json({ ok: true, cooldown: 60 });
  });

  app.post('/api/auth/verify-otp', otpLimiter, (req, res) => {
    const { identifier, code } = req.body || {};
    if (!identifier || !code) return res.status(400).json({ error: 'Eksik bilgi', message: 'E-posta ve kod gerekli.' });
    const user = findByIdentifier(String(identifier)) as any;
    if (!user) return res.status(400).json({ error: 'INVALID_OTP', message: 'Kod geçersiz veya süresi dolmuş.' });
    if (user.email_verified === 1) {
      setSession(res, user);
      return res.json(mePayload(user));
    }
    if (!user.otp_hash || !user.otp_expires_at) {
      return res.status(400).json({ error: 'INVALID_OTP', message: 'Doğrulama kodu bulunamadı. Lütfen yeni kod isteyin.' });
    }
    if (new Date(user.otp_expires_at).getTime() < Date.now()) {
      db.prepare('UPDATE Users SET otp_hash = NULL WHERE id = ?').run(user.id);
      return res.status(400).json({ error: 'OTP_EXPIRED', message: 'Kodun süresi doldu. Lütfen yeni kod isteyin.' });
    }
    const attempts = Number(user.otp_attempts || 0);
    if (attempts >= 5) {
      db.prepare('UPDATE Users SET otp_hash = NULL WHERE id = ?').run(user.id);
      return res.status(429).json({ error: 'OTP_LOCKED', message: 'Çok fazla hatalı deneme. Lütfen yeni kod isteyin.' });
    }
    if (!verifyOtpHash(String(code), user.otp_hash)) {
      db.prepare('UPDATE Users SET otp_attempts = otp_attempts + 1 WHERE id = ?').run(user.id);
      const left = 5 - (attempts + 1);
      if (left <= 0) {
        db.prepare('UPDATE Users SET otp_hash = NULL WHERE id = ?').run(user.id);
        return res.status(429).json({ error: 'OTP_LOCKED', message: 'Çok fazla hatalı deneme. Lütfen yeni kod isteyin.' });
      }
      return res.status(400).json({ error: 'INVALID_OTP', message: `Kod hatalı. Kalan deneme: ${left}.` });
    }
    const verified = activateOnVerify(user);
    setSession(res, verified);
    res.json(mePayload(verified));
  });

  app.post('/api/auth/forgot-password', forgotLimiter, async (req, res) => {
    if (!(await verifyCaptcha(req))) {
      return res.status(400).json({ error: 'CAPTCHA_FAILED', message: 'Güvenlik doğrulaması geçersiz veya süresi dolmuş.' });
    }
    const identifier = String((req.body || {}).identifier || '').trim();
    if (!identifier) return res.status(400).json({ error: 'Eksik bilgi', message: 'E-posta veya kullanıcı adı gerekli.' });
    const user = findByIdentifier(identifier) as any;
    // Generic response to prevent account enumeration.
    if (user && user.status !== 'disabled' && user.email) {
      const last = user.otp_last_sent_at ? new Date(user.otp_last_sent_at).getTime() : 0;
      if (Date.now() - last >= 60_000) {
        const { code } = issueOtp(user);
        try {
          await sendCodeEmail(user.email, 'Polimersoft · Şifre sıfırlama kodunuz', code);
        } catch (e) {
          console.error('[mail] reset send failed:', (e as Error).message);
        }
      }
    }
    res.json({ ok: true, cooldown: 60, message: 'Kayıtlı e-posta adresinize sıfırlama kodu gönderildi (varsa).' });
  });

  app.post('/api/auth/reset-password', otpLimiter, (req, res) => {
    const { identifier, code, password } = req.body || {};
    if (!identifier || !code || !password) return res.status(400).json({ error: 'Eksik bilgi', message: 'E-posta, kod ve yeni şifre gerekli.' });
    if (String(password).length < 8) return res.status(400).json({ error: 'WEAK', message: 'Şifre en az 8 karakter olmalı.' });
    const user = findByIdentifier(String(identifier)) as any;
    if (!user || !user.otp_hash || !user.otp_expires_at) {
      return res.status(400).json({ error: 'INVALID_OTP', message: 'Kod geçersiz veya süresi dolmuş.' });
    }
    if (new Date(user.otp_expires_at).getTime() < Date.now()) {
      db.prepare('UPDATE Users SET otp_hash = NULL WHERE id = ?').run(user.id);
      return res.status(400).json({ error: 'OTP_EXPIRED', message: 'Kodun süresi doldu. Lütfen yeni kod isteyin.' });
    }
    const attempts = Number(user.otp_attempts || 0);
    if (attempts >= 5) {
      db.prepare('UPDATE Users SET otp_hash = NULL WHERE id = ?').run(user.id);
      return res.status(429).json({ error: 'OTP_LOCKED', message: 'Çok fazla hatalı deneme. Lütfen yeni kod isteyin.' });
    }
    if (!verifyOtpHash(String(code), user.otp_hash)) {
      db.prepare('UPDATE Users SET otp_attempts = otp_attempts + 1 WHERE id = ?').run(user.id);
      const left = 5 - (attempts + 1);
      if (left <= 0) {
        db.prepare('UPDATE Users SET otp_hash = NULL WHERE id = ?').run(user.id);
        return res.status(429).json({ error: 'OTP_LOCKED', message: 'Çok fazla hatalı deneme. Lütfen yeni kod isteyin.' });
      }
      return res.status(400).json({ error: 'INVALID_OTP', message: `Kod hatalı. Kalan deneme: ${left}.` });
    }
    db.prepare('UPDATE Users SET password_hash = ?, otp_hash = NULL, otp_attempts = 0, otp_expires_at = NULL, must_change_password = 0, session_version = session_version + 1 WHERE id = ?').run(
      hashPassword(String(password)),
      user.id
    );
    res.json({ ok: true, message: 'Şifreniz güncellendi. Yeni şifrenizle giriş yapabilirsiniz.' });
  });

  app.post('/api/auth/logout', (_req, res) => {
    clearSession(res);
    res.json({ success: true });
  });

  app.get('/api/auth/me', (req, res) => {
    const ctx = authContext(req);
    if (!ctx) return res.status(401).json({ error: 'UNAUTHORIZED' });
    res.json(mePayload(ctx.user, ctx.imp));
  });

  // Change password for the signed-in user. Allowed while must_change_password = 1
  // (currentPassword is optional then, required otherwise).
  app.post('/api/auth/change-password', (req, res) => {
    const ctx = authContext(req);
    if (!ctx) return res.status(401).json({ error: 'UNAUTHORIZED', message: 'Oturum bulunamadı.' });
    if (ctx.imp) return res.status(403).json({ error: 'IMPERSONATION_ACTIVE', message: 'Taklit oturumunda şifre değiştirilemez.' });
    const user = ctx.user;
    const { currentPassword, newPassword } = req.body || {};
    if (typeof newPassword !== 'string' || newPassword.length < 8) {
      return res.status(400).json({ error: 'WEAK', message: 'Yeni şifre en az 8 karakter olmalı.' });
    }
    const mustChange = user.must_change_password === 1;
    if (!mustChange) {
      if (typeof currentPassword !== 'string' || !currentPassword) {
        return res.status(400).json({ error: 'CURRENT_PASSWORD_REQUIRED', message: 'Mevcut şifrenizi girin.' });
      }
      if (!verifyPassword(currentPassword, (user as any).password_hash)) {
        return res.status(400).json({ error: 'INVALID_CURRENT_PASSWORD', message: 'Mevcut şifreniz hatalı.' });
      }
    }
    db.prepare('UPDATE Users SET password_hash = ?, must_change_password = 0, session_version = session_version + 1 WHERE id = ?').run(
      hashPassword(newPassword),
      user.id
    );
    const fresh = db.prepare('SELECT * FROM Users WHERE id = ?').get(user.id) as SessionUser;
    setSession(res, fresh);
    auditLog(user.property_id ?? null, user.id, 'password.change', 'Kullanıcı şifresini değiştirdi', req.ip);
    res.json({ ok: true, mustChangePassword: false });
  });

  app.get('/api/license', requireAuth, (req, res) => {
    const u = (req as any).user as SessionUser;
    if (!u.property_id) return res.json({ license: null });
    res.json({ license: licenseInfo(u.property_id) });
  });

  /* --------------------- account termination & plan requests --------------------- */
  app.delete('/api/account', requireAuth, (req, res) => {
    const u = (req as any).user as SessionUser;
    if (u.role !== 'manager') {
      return res.status(403).json({ error: 'FORBIDDEN', message: 'Hesabı yalnızca işletme yöneticisi sonlandırabilir.' });
    }
    if (!u.property_id) return res.status(400).json({ error: 'NO_PROPERTY' });
    if (req.body?.confirm !== true) {
      return res.status(400).json({ error: 'CONFIRM_REQUIRED', message: 'Silme işleminin geri alınamayacağını onaylamanız gerekiyor.' });
    }
    const property = db.prepare('SELECT id FROM Properties WHERE id = ?').get(u.property_id);
    if (!property) return res.status(404).json({ error: 'NOT_FOUND', message: 'Hesap bulunamadı.' });
    purgeTenantData(u.property_id);
    auditLog(null, null, 'account.delete', `Hesap kalıcı olarak silindi (property: ${u.property_id})`, req.ip);
    clearSession(res);
    res.json({ success: true });
  });

  app.get('/api/plan-requests', requireAuth, (req, res) => {
    const u = (req as any).user as SessionUser;
    if (!u.property_id) return res.json([]);
    res.json(db.prepare('SELECT * FROM UpgradeRequests WHERE property_id = ? ORDER BY created_at DESC LIMIT 20').all(u.property_id));
  });

  app.post('/api/plan-requests', requireAuth, (req, res) => {
    const u = (req as any).user as SessionUser;
    if (u.role !== 'manager') {
      return res.status(403).json({ error: 'FORBIDDEN', message: 'Paket değişikliği talebini yalnızca işletme yöneticisi gönderebilir.' });
    }
    if (!u.property_id) return res.status(400).json({ error: 'NO_PROPERTY' });
    const plan = String(req.body?.plan || '');
    if (!PLANS[plan]) return res.status(400).json({ error: 'INVALID_PLAN', message: 'Geçerli bir paket seçin.' });
    if (plan === 'trial') return res.status(400).json({ error: 'INVALID_PLAN', message: 'Deneme paketine geri dönülemez.' });
    const currentPlan = licenseInfo(u.property_id).plan;
    const direction = planChangeType(currentPlan, plan);
    if (direction === 'same') return res.status(400).json({ error: 'SAME_PLAN', message: 'Zaten bu pakettesiniz.' });
    const note = cleanText(req.body?.note, 800) || null;
    const now = new Date().toISOString();
    const pending = db.prepare("SELECT id FROM UpgradeRequests WHERE property_id = ? AND status = 'pending' LIMIT 1").get(u.property_id) as any;
    if (pending) {
      db.prepare('UPDATE UpgradeRequests SET requested_plan = ?, request_type = ?, note = ?, created_at = ? WHERE id = ?')
        .run(plan, direction, note, now, pending.id);
    } else {
      db.prepare('INSERT INTO UpgradeRequests (property_id, requested_plan, request_type, note, status, created_at) VALUES (?,?,?,?,?,?)')
        .run(u.property_id, plan, direction, note, 'pending', now);
    }
    res.json({ success: true, request_type: direction });
  });

  app.delete('/api/plan-requests', requireAuth, (req, res) => {
    const u = (req as any).user as SessionUser;
    if (!u.property_id) return res.json({ success: true });
    db.prepare("DELETE FROM UpgradeRequests WHERE property_id = ? AND status = 'pending'").run(u.property_id);
    res.json({ success: true });
  });

  /* --------------------- hub maintenance (server-to-server, x-hub-secret) --------------------- */
  const hubSecretOk = (req: any): boolean => {
    const secret = process.env.HUB_STATS_SECRET || '';
    const provided = req.headers['x-hub-secret'];
    if (!secret || typeof provided !== 'string' || !provided) return false;
    const a = crypto.createHash('sha256').update(provided).digest();
    const b = crypto.createHash('sha256').update(secret).digest();
    return crypto.timingSafeEqual(a, b);
  };
  app.get('/api/hub/maintenance', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!hubSecretOk(req)) return res.status(401).json({ error: 'Unauthorized' });
    res.json({
      mode: getSiteSetting('maintenance_mode') === '1',
      message: getSiteSetting('maintenance_message') || '',
    });
  });
  app.post('/api/hub/maintenance', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!hubSecretOk(req)) return res.status(401).json({ error: 'Unauthorized' });
    const b = req.body || {};
    const mode = b.mode === true || b.mode === '1' || b.mode === 1;
    const message = String(b.message ?? getSiteSetting('maintenance_message') ?? '').slice(0, 500);
    upsertSiteSetting('maintenance_mode', mode ? '1' : '0');
    if (message) upsertSiteSetting('maintenance_message', message);
    res.json({ ok: true, mode, message: message || getSiteSetting('maintenance_message') || '' });
  });

  /* --------------------- hub stats (server-to-server, read-only) --------------------- */
  app.get('/api/hub/stats', (req, res) => {
    const secret = process.env.HUB_STATS_SECRET || '';
    const provided = req.headers['x-hub-secret'];
    if (!secret || typeof provided !== 'string' || !provided) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const providedHash = crypto.createHash('sha256').update(provided).digest();
    const secretHash = crypto.createHash('sha256').update(secret).digest();
    if (!crypto.timingSafeEqual(providedHash, secretHash)) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    let degraded = false;
    const safe = <T,>(fn: () => T, fallback: T): T => {
      try {
        return fn();
      } catch {
        degraded = true;
        return fallback;
      }
    };

    const parseDate = (value: unknown): Date | null => {
      if (value === null || value === undefined) return null;
      let raw = String(value).trim();
      if (!raw) return null;
      if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(raw)) {
        raw = raw.replace(' ', 'T') + (/[zZ]|[+-]\d{2}:?\d{2}$/.test(raw) ? '' : 'Z');
      }
      const ms = Date.parse(raw);
      return Number.isFinite(ms) ? new Date(ms) : null;
    };
    const toIsoStr = (value: unknown): string => {
      const d = parseDate(value);
      if (d) return d.toISOString();
      return value === null || value === undefined ? '' : String(value);
    };
    const dayKey = (d: Date): string =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    const trendDays: string[] = [];
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    for (let i = 6; i >= 0; i--) {
      const d = new Date(todayStart);
      d.setDate(d.getDate() - i);
      trendDays.push(dayKey(d));
    }
    const trendCounts = new Map<string, number>(trendDays.map((k) => [k, 0]));

    const exactEmails = new Set<string>();
    const domainRules = new Set<string>();
    const rawExclude = req.query.exclude_emails;
    if (rawExclude !== undefined) {
      const excludeStr = (Array.isArray(rawExclude) ? rawExclude.join(',') : String(rawExclude)).slice(0, 8000);
      for (const part of excludeStr.split(',').slice(0, 500)) {
        const item = part.trim().toLowerCase();
        if (!item) continue;
        if (item.startsWith('*@')) {
          const domain = item.slice(2).trim();
          if (domain) domainRules.add(domain);
        } else if (item.startsWith('@')) {
          const domain = item.slice(1).trim();
          if (domain) domainRules.add(domain);
        } else if (!item.includes('@')) {
          domainRules.add(item);
        } else {
          exactEmails.add(item);
        }
      }
    }
    const hasExcludeRules = exactEmails.size > 0 || domainRules.size > 0;
    const isExcludedEmail = (value: unknown): boolean => {
      if (!hasExcludeRules) return false;
      const email = String(value ?? '').trim().toLowerCase();
      if (!email) return false;
      if (exactEmails.has(email)) return true;
      const at = email.lastIndexOf('@');
      if (at < 0) return false;
      return domainRules.has(email.slice(at + 1));
    };

    const userRowsAll = safe(
      () =>
        db
          .prepare(
            "SELECT id, property_id, role, fullName, username, email, status, createdAt, business_name FROM Users WHERE role NOT IN ('super_admin','superadmin')"
          )
          .all() as any[],
      []
    );
    const userRows = hasExcludeRules ? userRowsAll.filter((u) => !isExcludedEmail(u.email)) : userRowsAll;
    let excludedAccountCount = userRowsAll.length - userRows.length;

    const sortedUsers = [...userRows].sort(
      (a, b) => (parseDate(b.createdAt)?.getTime() || 0) - (parseDate(a.createdAt)?.getTime() || 0)
    );
    for (const u of userRows) {
      const d = parseDate(u.createdAt);
      if (!d) continue;
      const key = dayKey(d);
      const cur = trendCounts.get(key);
      if (cur !== undefined) trendCounts.set(key, cur + 1);
    }
    const dailyTrend = trendDays.map((date) => ({ date, count: trendCounts.get(date) || 0 }));
    const newUsers7d = dailyTrend.reduce((sum, d) => sum + d.count, 0);

    const recentUsers = sortedUsers.slice(0, 5).map((u) => ({
      name: u.fullName || u.business_name || u.username || u.email || '',
      email: u.email || u.username || '',
      status: u.status || 'active',
      date: toIsoStr(u.createdAt),
    }));

    const licenseStats = safe(
      () => {
        let active = 0;
        let trial = 0;
        const props = db.prepare('SELECT id, email FROM Properties').all() as any[];
        const usersByProperty = new Map<number, any[]>();
        if (hasExcludeRules) {
          for (const u of userRowsAll) {
            if (u.property_id === null || u.property_id === undefined) continue;
            const list = usersByProperty.get(u.property_id);
            if (list) list.push(u);
            else usersByProperty.set(u.property_id, [u]);
          }
        }
        for (const p of props) {
          if (hasExcludeRules) {
            const propUsers = usersByProperty.get(p.id) || [];
            const owners = propUsers.filter((u) => u.role === 'manager');
            const excluded = isExcludedEmail(p.email) || owners.some((u) => isExcludedEmail(u.email));
            if (excluded) {
              if (!propUsers.some((u) => isExcludedEmail(u.email))) excludedAccountCount++;
              continue;
            }
          }
          const info = licenseInfo(p.id);
          if (!info.expired) active++;
          if (info.plan === 'trial') trial++;
        }
        return { active, trial };
      },
      { active: 0, trial: 0 }
    );

    const requestRows = safe(
      () =>
        db
          .prepare(
            `SELECT r.*, p.name AS property_name, p.email AS property_email
             FROM UpgradeRequests r LEFT JOIN Properties p ON p.id = r.property_id`
          )
          .all() as any[],
      []
    );
    const pendingRequests = requestRows.filter((r) => r.status === 'pending').length;
    const recentRequests = requestRows
      .filter((r) => (r.status === 'pending' || r.status === 'contacted') && !isExcludedEmail(r.property_email))
      .sort(
        (a, b) => (parseDate(b.created_at)?.getTime() || 0) - (parseDate(a.created_at)?.getTime() || 0)
      )
      .slice(0, 5)
      .map((r) => ({
        id: r.id,
        name: r.property_name || '',
        email: r.property_email || '',
        type: r.request_type || r.requested_plan || '',
        date: toIsoStr(r.created_at),
        detail: `Plan: ${r.requested_plan || '-'}${r.note ? ` — ${String(r.note).slice(0, 180)}` : ''}`,
      }));

    const messageRows = safe(() => db.prepare('SELECT * FROM ContactMessages').all() as any[], []);
    const isRead = (m: any): boolean => {
      if ('read' in m) return m.read === 1 || m.read === true || m.read === '1';
      if ('is_read' in m) return m.is_read === 1 || m.is_read === true || m.is_read === '1';
      if ('read_at' in m) return !!m.read_at;
      return false;
    };
    const unreadMessages = messageRows.filter((m) => !isRead(m)).length;
    const recentMessages = messageRows
      .filter((m) => !isExcludedEmail(m.email))
      .sort(
        (a, b) => (parseDate(b.createdAt)?.getTime() || 0) - (parseDate(a.createdAt)?.getTime() || 0)
      )
      .slice(0, 5)
      .map((m) => ({
        id: m.id,
        name: m.name || '',
        email: m.email || '',
        subject: m.subject || '',
        message: String(m.message || '').slice(0, 180),
        read: isRead(m),
        date: toIsoStr(m.createdAt),
      }));

    return res.status(200).json({
      project: 'apart',
      status: degraded ? 'degraded' : 'online',
      totalUsers: userRows.length,
      activeLicenses: licenseStats.active,
      trialUsers: licenseStats.trial,
      excludedUsers: degraded ? 0 : excludedAccountCount,
      newUsers7d,
      pendingRequests,
      unreadMessages,
      recentUsers,
      recentRequests,
      recentMessages,
      dailyTrend,
    });
  });

  /* --------------------- public site --------------------- */
  app.get('/api/site-settings', (_req, res) => {
    const rows = db.prepare('SELECT keyName, value FROM SiteSettings').all() as any[];
    const out: Record<string, string> = {};
    rows.forEach((r) => {
      // Never expose SMTP secrets or captcha secrets to the public site.
      if (/^smtp_/i.test(r.keyName)) return;
      if (/secret/i.test(r.keyName)) return;
      out[r.keyName] = r.value;
    });
    const publicDefaults = Object.fromEntries(
      Object.entries(DEFAULT_SITE_SETTINGS).filter(([k]) => !/^smtp_/i.test(k) && !/secret/i.test(k))
    );
    res.json({ ...publicDefaults, ...out });
  });

  app.get('/api/plans', (_req, res) => res.json(PLAN_LIST));

  app.get('/api/super/audit-logs', requireSuper, (req, res) => {
    const limit = Math.min(Number(req.query.limit) || 200, 1000);
    const rows = db.prepare('SELECT * FROM AuditLogs ORDER BY id DESC LIMIT ?').all(limit);
    res.json(rows);
  });

  app.get('/api/unsubscribe', (req, res) => {
    const token = String(req.query.token || '');
    let ok = false;
    if (/^[a-f0-9]{32}$/.test(token)) {
      const now = new Date().toISOString();
      const u = db.prepare('UPDATE Users SET consent_marketing = 0, unsubscribed_at = ? WHERE unsubscribe_token = ?').run(now, token);
      const c = db.prepare('UPDATE ContactMessages SET consent_marketing = 0, unsubscribed_at = ? WHERE unsubscribe_token = ?').run(now, token);
      ok = u.changes > 0 || c.changes > 0;
      if (ok) auditLog(null, null, 'consent.unsubscribe', 'Pazarlama izni kaldırıldı', req.ip);
    }
    const title = ok ? 'İzniniz kaldırıldı' : 'Bağlantı geçersiz';
    const message = ok
      ? 'Pazarlama amaçlı e-posta ve SMS gönderimlerinden çıkarıldınız. Teşekkür ederiz.'
      : 'Bu çıkış bağlantısı geçersiz veya daha önce kullanılmış.';
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.status(ok ? 200 : 404).send(
      `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head><body style="font-family:system-ui,sans-serif;background:#f4f7fb;color:#0a1628;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0"><div style="background:#fff;border-radius:16px;padding:32px;max-width:420px;text-align:center"><h1 style="font-size:20px;margin:0 0 12px">${title}</h1><p style="font-size:14px;line-height:1.6;margin:0">${message}</p></div></body></html>`
    );
  });

  // Public read-only residence board.
  app.get('/api/public/board/:code', (req, res) => {
    const property = db
      .prepare('SELECT id, name, code, city, status FROM Properties WHERE lower(code) = lower(?)')
      .get(String(req.params.code).slice(0, 40)) as any;
    if (!property || property.status !== 'active') {
      return res.status(404).json({ error: 'NOT_FOUND', message: 'Pano bulunamadı.' });
    }
    seedMenuForProperty(property.id);
    const announcements = db
      .prepare("SELECT id, title, content, date FROM Announcements WHERE property_id = ? AND active = 1 ORDER BY date DESC, rowid DESC LIMIT 30")
      .all(property.id);
    const menu = db
      .prepare('SELECT dayName, soup, mainCourse, sideDish, dessertOrFruit FROM MealMenu WHERE property_id = ? AND active = 1 ORDER BY rowid ASC LIMIT 7')
      .all(property.id);
    res.json({ property: { name: property.name, code: property.code, city: property.city }, announcements, menu });
  });

  // Public contact form with CAPTCHA + rate limit
  app.post('/api/contact', contactLimiter, async (req, res) => {
    if (!(await verifyCaptcha(req))) {
      return res.status(400).json({ error: 'CAPTCHA_FAILED', message: 'Güvenlik doğrulaması geçersiz.' });
    }
    const { name, email, message, kvkk, marketing } = req.body || {};
    if (!name || !email || !message) return res.status(400).json({ error: 'Eksik bilgi', message: 'Ad, e-posta ve mesaj zorunlu.' });
    if (!isValidEmail(String(email))) return res.status(400).json({ error: 'EMAIL', message: 'Geçerli bir e-posta girin.' });
    if (kvkk !== true) return res.status(400).json({ error: 'KVKK', message: 'KVKK Aydınlatma Metni onayı gereklidir.' });
    const payload = {
      name: cleanText(name, 120),
      email: cleanText(email, 254),
      message: cleanText(message, 4000),
    };
    db.prepare('INSERT INTO ContactMessages (name, email, message, ip, createdAt, consent_marketing, consent_at, consent_source, consent_ip, unsubscribe_token) VALUES (?,?,?,?,?,?,?,?,?,?)').run(
      payload.name, payload.email, payload.message, req.ip || '', new Date().toISOString(),
      marketing === true ? 1 : 0, new Date().toISOString(), 'website_contact_form', req.ip || null, crypto.randomBytes(16).toString('hex')
    );
    const to = 'info@polimersoft.com';
    try {
      await sendMail(
        to,
        `Polimersoft · Yeni iletişim mesajı (${payload.name})`,
        `<p><strong>${payload.name}</strong> &lt;${payload.email}&gt; yazdı:</p><p>${payload.message.replace(/</g, '&lt;')}</p><p style="margin-top:24px;font-size:12px;color:#64748b">Polimersoft · Gaziosmanpaşa, İstanbul · +90 543 507 33 42 · info@polimersoft.com</p><p style="margin-top:8px;font-size:12px;color:#64748b">E-postayı gelen kutunuzda göremiyorsanız spam / gereksiz klasörünü kontrol etmeyi unutmayın. Gönderen adresini (info@polimersoft.com) güvenli listeye ekleyebilirsiniz.</p>`
      );
    } catch (e) {
      console.error('[mail] contact send failed:', (e as Error).message);
    }
    res.status(201).json({ ok: true, message: 'Mesajınız alındı. En kısa sürede dönüş yapacağız.' });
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
    if (!keyName || typeof keyName !== 'string' || !/^[a-zA-Z0-9_.-]{1,60}$/.test(keyName)) {
      return res.status(400).json({ error: 'Geçersiz anahtar' });
    }
    if (/temp[_-]?full[_-]?access/i.test(keyName)) {
      return res.status(403).json({ error: 'FORBIDDEN_FIELD', message: 'Bu alan yalnızca süper yönetici tarafından değiştirilebilir.' });
    }
    const json = JSON.stringify(value);
    if (json.length > 20000) return res.status(413).json({ error: 'Değer çok büyük.' });
    db.prepare('INSERT INTO Settings (property_id, keyName, value) VALUES (?,?,?) ON CONFLICT(property_id, keyName) DO UPDATE SET value = excluded.value').run(pid, keyName, json);
    res.json({ success: true });
  });

  /* --------------------- team (role management) --------------------- */
  const TENANT_ROLES = ['manager', 'accounting', 'reception', 'technical'];
  const cleanUser = (u: any) => ({ id: u.id, username: u.username, email: u.email, fullName: u.fullName, role: u.role, status: u.status, createdAt: u.createdAt });
  app.get('/api/team', requireTenant, (req, res) => {
    const pid = (req as any).user.property_id;
    res.json((db.prepare('SELECT * FROM Users WHERE property_id = ? ORDER BY id ASC').all(pid) as any[]).map(cleanUser));
  });
  app.post('/api/team', requireTenant, requireManager, (req, res) => {
    const pid = (req as any).user.property_id;
    const { username, email, fullName, role, password } = req.body || {};
    if (!username || !fullName || !password) return res.status(400).json({ error: 'Eksik bilgi' });
    if (!TENANT_ROLES.includes(role)) return res.status(400).json({ error: 'Geçersiz rol' });
    if (String(password).length < 8) return res.status(400).json({ error: 'WEAK', message: 'Şifre en az 8 karakter olmalı.' });
    if (db.prepare('SELECT 1 FROM Users WHERE lower(username) = lower(?)').get(String(username).trim())) {
      return res.status(409).json({ error: 'Bu kullanıcı adı kullanılıyor.' });
    }
    const info = db
      .prepare('INSERT INTO Users (property_id, email, username, fullName, role, password_hash, status, email_verified, createdAt) VALUES (?,?,?,?,?,?,?,?,?)')
      .run(pid, email ? cleanText(email, 254) : null, String(username).trim(), cleanText(fullName, 160), role, hashPassword(String(password)), 'active', 1, new Date().toISOString());
    res.status(201).json(cleanUser(db.prepare('SELECT * FROM Users WHERE id = ?').get(Number(info.lastInsertRowid))));
  });
  app.put('/api/team/:id', requireTenant, requireManager, (req, res) => {
    const pid = (req as any).user.property_id;
    const me = (req as any).user as SessionUser;
    const target = db.prepare('SELECT * FROM Users WHERE id = ? AND property_id = ?').get(Number(req.params.id), pid) as any;
    if (!target) return res.status(404).json({ error: 'Kullanıcı bulunamadı' });
    const { fullName, role, password, status } = req.body || {};
    // Never allow privilege escalation outside the tenant role set, and never on self.
    let nextRole = target.role;
    if (role !== undefined) {
      if (!TENANT_ROLES.includes(role)) return res.status(400).json({ error: 'Geçersiz rol' });
      if (target.id === me.id && role !== 'manager') return res.status(400).json({ error: 'Kendi rolünüzü değiştiremezsiniz.' });
      nextRole = role;
    }
    let nextStatus = target.status;
    if (status !== undefined) {
      if (!['active', 'disabled'].includes(status)) return res.status(400).json({ error: 'Geçersiz durum' });
      if (target.id === me.id) return res.status(400).json({ error: 'Kendi hesabınızı devre dışı bırakamazsınız.' });
      nextStatus = status;
    }
    db.prepare('UPDATE Users SET fullName = ?, role = ?, status = ? WHERE id = ?').run(
      fullName !== undefined ? cleanText(fullName, 160) : target.fullName,
      nextRole,
      nextStatus,
      target.id
    );
    if (password) {
      if (String(password).length < 8) return res.status(400).json({ error: 'WEAK', message: 'Şifre en az 8 karakter olmalı.' });
      db.prepare('UPDATE Users SET password_hash = ? WHERE id = ?').run(hashPassword(String(password)), target.id);
    }
    res.json(cleanUser(db.prepare('SELECT * FROM Users WHERE id = ?').get(target.id)));
  });
  app.delete('/api/team/:id', requireTenant, requireManager, (req, res) => {
    const pid = (req as any).user.property_id;
    const me = (req as any).user;
    if (Number(req.params.id) === me.id) return res.status(400).json({ error: 'Kendi hesabınızı silemezsiniz.' });
    db.prepare('DELETE FROM Users WHERE id = ? AND property_id = ?').run(Number(req.params.id), pid);
    auditLog(pid, me.id, 'team.delete', `Kullanıcı silindi: #${req.params.id}`, req.ip);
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
        const id = typeof body.id === 'string' && body.id.length <= 80 ? body.id : uid(cfg.prefix);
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
        res.status(err.status || 500).json({ error: err.code || 'ERROR', message: IS_PROD ? 'İşlem tamamlanamadı.' : err.message });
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
        res.status(500).json({ error: 'ERROR', message: IS_PROD ? 'İşlem tamamlanamadı.' : err.message });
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
    doc.moveDown(0.6).text('TARAFLAR', { underline: true }).moveDown(0.3);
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
        '1. Misafir, tahsis edilen oda ve yatakta barınma hizmetinden yararlanır.\n2. Misafir, tesis kurallarına ve diğer misafirlerin huzuruna uymayı kabul eder.\n3. Konaklama ücreti belirtilen taksit planına göre ödenir.\n4. Misafir, tesiste verilen demirbaşlara zarar vermesi hâlinde bedelini karşılar.\n5. Sözleşme, belirtilen başlangıç ve bitiş tarihleri arasında geçerlidir.\n6. Taraflar, KVKK kapsamında bilgilendirilmiştir.'
    );
    doc.moveDown(0.6);
    doc.text(`Konaklama Dönemi: ${c.startDate || '-'} — ${c.endDate || '-'}`);
    doc.text(`Konaklama Bedeli: ${money(c.amount)}`);
    doc.text(`Depozito: ${money(c.deposit || 0)}`);
    doc.moveDown(1.4).text('İşletme Yetkilisi: ____________________________');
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
    const adminStmt = db.prepare(
      `SELECT id, username, email, fullName, business_phone FROM Users
       WHERE property_id = ? AND role NOT IN ('super_admin','superadmin')
       ORDER BY CASE role WHEN 'manager' THEN 0 ELSE 1 END, id ASC LIMIT 1`
    );
    const rows = (db.prepare('SELECT * FROM Properties ORDER BY id DESC').all() as any[]).map((p) => {
      const admin = adminStmt.get(p.id) as any;
      return {
        ...p,
        license: licenseInfo(p.id),
        students: (db.prepare("SELECT COUNT(*) c FROM Students WHERE property_id = ? AND status = 'Aktif'").get(p.id) as any).c,
        rooms: (db.prepare('SELECT COUNT(*) c FROM Rooms WHERE property_id = ?').get(p.id) as any).c,
        bedCapacity: (db.prepare('SELECT COALESCE(SUM(capacity),0) c FROM Rooms WHERE property_id = ?').get(p.id) as any).c,
        occupiedBeds: (db.prepare('SELECT COALESCE(SUM(currentCount),0) c FROM Rooms WHERE property_id = ?').get(p.id) as any).c,
        adminUserId: admin?.id ?? null,
        adminUsername: admin?.username ?? null,
        adminFullName: admin?.fullName ?? null,
        adminEmail: admin?.email ?? null,
        adminPhone: admin?.business_phone || p.phone || null,
      };
    });
    res.json(rows);
  });

  app.post('/api/super/properties', requireSuper, (req, res) => {
    const { name, email, phone, city, address, plan, adminUsername, adminPassword, adminFullName } = req.body || {};
    if (!name || !email) return res.status(400).json({ error: 'İşletme adı ve e-posta gerekli.' });
    if (!isValidEmail(String(email))) return res.status(400).json({ error: 'Geçerli bir e-posta girin.' });
    const username = String(adminUsername || email).trim();
    if (db.prepare('SELECT 1 FROM Users WHERE lower(username) = lower(?)').get(username)) {
      return res.status(409).json({ error: 'Bu kullanıcı adı zaten kayıtlı.' });
    }
    let initialPassword = typeof adminPassword === 'string' ? adminPassword : '';
    if (!initialPassword) {
      initialPassword = crypto.randomBytes(12).toString('base64url');
      if (!adminRandomPasswordWarned) {
        adminRandomPasswordWarned = true;
        console.warn('[seed] Yeni işletme yöneticisi için şifre belirtilmedi; rastgele bir şifre üretildi. Şifre güvenlik gereği gösterilmez ve kaydedilmez; yönetici şifresini güvenli bir yolla iletin veya sıfırlayın.');
      }
    }
    const propId = createProperty({ name: cleanText(name, 160), email: String(email).trim(), phone, city, address, plan: plan || 'trial' });
    const info = db
      .prepare('INSERT INTO Users (property_id, email, username, fullName, role, password_hash, status, email_verified, createdAt) VALUES (?,?,?,?,?,?,?,?,?)')
      .run(propId, String(email).trim(), username, cleanText(adminFullName, 160) || `${name} Yöneticisi`, 'manager', hashPassword(initialPassword), 'active', 1, new Date().toISOString());
    res.status(201).json({ id: propId, adminUserId: Number(info.lastInsertRowid), username });
  });

  app.put('/api/super/properties/:id', requireSuper, (req, res) => {
    const { name, email, phone, city, address } = req.body || {};
    const p = db.prepare('SELECT * FROM Properties WHERE id = ?').get(Number(req.params.id)) as any;
    if (!p) return res.status(404).json({ error: 'İşletme bulunamadı' });
    db.prepare('UPDATE Properties SET name = ?, email = ?, phone = ?, city = ?, address = ? WHERE id = ?').run(
      name !== undefined ? cleanText(name, 160) : p.name,
      email !== undefined ? cleanText(email, 254) : p.email,
      phone !== undefined ? cleanText(phone, 40) : p.phone,
      city !== undefined ? cleanText(city, 80) : p.city,
      address !== undefined ? cleanText(address, 300) : p.address,
      p.id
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
    const duration = Number(days) > 0 ? Math.min(Number(days), 3650) : def.days;
    const current = latestLicense(pid);
    const start = current && daysLeft(current.endDate) > 0 ? current.endDate : todayStr();
    const endDate = addDays(start, duration);
    db.prepare(
      'INSERT INTO Licenses (property_id, plan, startDate, endDate, maxBeds, maxBranches, note, createdAt) VALUES (?,?,?,?,?,?,?,?)'
    ).run(pid, def.key, start, endDate, def.maxBeds, def.maxBranches, cleanText(note, 300) || null, new Date().toISOString());
    auditLog(pid, (req as any).user?.id ?? null, 'license.extend', `Lisans: ${def.key} ${duration} gün (bitiş ${endDate})`, req.ip);
    res.json({ success: true, license: licenseInfo(pid) });
  });

  app.post('/api/super/properties/:id/temp-access', requireSuper, (req, res) => {
    const actor = (req as any).user as SessionUser;
    const pid = Number(req.params.id);
    const prop = db.prepare('SELECT * FROM Properties WHERE id = ?').get(pid) as any;
    if (!prop) return res.status(404).json({ error: 'NOT_FOUND', message: 'İşletme bulunamadı' });
    const lic = latestLicense(pid);
    if (!lic) return res.status(400).json({ error: 'NO_LICENSE', message: 'Bu işletmenin lisans kaydı bulunamadı.' });
    const body = req.body || {};
    const hasHours = body.hours !== undefined && body.hours !== null && body.hours !== '';
    const rawMinutes = body.minutes ?? body.dakika;
    let minutes = 0;
    if (hasHours) minutes = Math.round(Number(body.hours) * 60);
    else if (rawMinutes !== undefined && rawMinutes !== null && rawMinutes !== '') minutes = Math.round(Number(rawMinutes));
    if (!Number.isFinite(minutes) || minutes <= 0) {
      return res.status(400).json({ error: 'INVALID_DURATION', message: 'Geçerli bir süre (saat veya dakika) girin.' });
    }
    if (minutes > 60 * 24 * 90) {
      return res.status(400).json({ error: 'INVALID_DURATION', message: 'Geçici erişim en fazla 90 gün olabilir.' });
    }
    const note = cleanText(body.note, 500) || null;
    const until = new Date(Date.now() + minutes * 60000).toISOString();
    const grantedBy = actor.email || actor.username || `#${actor.id}`;
    db.prepare(
      'UPDATE Licenses SET temp_full_access_until = ?, temp_full_access_granted_by = ?, temp_full_access_reason = ? WHERE id = ?'
    ).run(until, grantedBy, note, lic.id);
    adminAuditLog(actor, pid, 'temp_full_access.grant', {
      tenant: prop.name,
      tenant_code: prop.code,
      hours: Number((minutes / 60).toFixed(2)),
      minutes,
      until,
      note,
    });
    auditLog(pid, actor.id ?? null, 'temp_full_access.grant', `Tüm özellikler ${minutes} dk açıldı (bitiş ${until})${note ? ` — ${note}` : ''}`, req.ip);
    res.json({ success: true, license: licenseInfo(pid) });
  });

  app.delete('/api/super/properties/:id/temp-access', requireSuper, (req, res) => {
    const actor = (req as any).user as SessionUser;
    const pid = Number(req.params.id);
    const prop = db.prepare('SELECT * FROM Properties WHERE id = ?').get(pid) as any;
    if (!prop) return res.status(404).json({ error: 'NOT_FOUND', message: 'İşletme bulunamadı' });
    const active = activeTempAccess(pid);
    const remainingMinutes = active ? Math.max(0, Math.ceil((active.untilMs - Date.now()) / 60000)) : 0;
    const note = cleanText((req.body || {}).note, 500) || null;
    db.prepare(
      'UPDATE Licenses SET temp_full_access_until = NULL, temp_full_access_granted_by = NULL, temp_full_access_reason = NULL WHERE property_id = ?'
    ).run(pid);
    adminAuditLog(actor, pid, 'temp_full_access.revoke', {
      tenant: prop.name,
      tenant_code: prop.code,
      previous_until: active?.until || null,
      remaining_minutes: remainingMinutes,
      note,
    });
    auditLog(pid, actor.id ?? null, 'temp_full_access.revoke', `Geçici tam erişim kapatıldı (kalan ${remainingMinutes} dk)${note ? ` — ${note}` : ''}`, req.ip);
    res.json({ success: true, license: licenseInfo(pid) });
  });

  app.get('/api/super/site-settings', requireSuper, (_req, res) => {
    const rows = db.prepare('SELECT keyName, value FROM SiteSettings').all() as any[];
    const out: Record<string, string> = {};
    rows.forEach((r) => {
      if (/^smtp_/i.test(r.keyName)) return;
      if (/secret/i.test(r.keyName)) return;
      out[r.keyName] = r.value;
    });
    res.json({ ...DEFAULT_SITE_SETTINGS, ...out, smtp_host: getSiteSetting('smtp_host') || '', smtp_port: getSiteSetting('smtp_port') || '', smtp_user: getSiteSetting('smtp_user') || '', smtp_from: getSiteSetting('smtp_from') || '', smtp_secure: getSiteSetting('smtp_secure') || '0', smtp_pass: '' });
  });

  app.put('/api/super/site-settings', requireSuper, (req, res) => {
    const body = req.body || {};
    for (const [k, v] of Object.entries(body)) {
      if (!/^[a-zA-Z0-9_]{1,60}$/.test(k)) continue;
      if (k === 'smtp_pass' && (v === '' || v === undefined || v === null)) continue;
      if (typeof v === 'string' || typeof v === 'number') upsertSiteSetting(k, cleanText(v, 8000));
    }
    res.json({ success: true });
  });

  app.get('/api/super/properties/:id/users', requireSuper, (req, res) => {
    res.json(db.prepare('SELECT id, username, email, fullName, role, status, email_verified, createdAt FROM Users WHERE property_id = ?').all(Number(req.params.id)) as any[]);
  });

  /* --------------------- super admin: password reset & impersonation --------------------- */
  app.post('/api/super/users/:id/reset-password', requireSuper, async (req, res) => {
    const actor = (req as any).user as SessionUser;
    const target = db.prepare('SELECT * FROM Users WHERE id = ?').get(Number(req.params.id)) as any;
    if (!target) return res.status(404).json({ error: 'NOT_FOUND', message: 'Kullanıcı bulunamadı.' });
    if (isSuperRole(target.role)) {
      return res.status(403).json({ error: 'FORBIDDEN', message: 'Süper admin hesabının şifresi buradan sıfırlanamaz.' });
    }
    const body = req.body || {};
    let newPassword: string;
    if (typeof body.password === 'string' && body.password.length > 0) {
      if (body.password.length < 8) return res.status(400).json({ error: 'WEAK', message: 'Şifre en az 8 karakter olmalı.' });
      newPassword = body.password;
    } else {
      newPassword = generateStrongPassword();
    }
    const mustChange = body.mustChangePassword === false ? 0 : 1;
    const sendEmail = body.sendEmail === true;
    const note = cleanText(body.note, 500) || null;

    db.prepare(
      'UPDATE Users SET password_hash = ?, must_change_password = ?, session_version = session_version + 1, failed_count = 0, locked_until = NULL WHERE id = ?'
    ).run(hashPassword(newPassword), mustChange, target.id);

    let emailSent = false;
    let emailError: string | null = null;
    if (sendEmail) {
      if (target.email && isValidEmail(String(target.email))) {
        try {
          const login = target.email || target.username;
          const result = await sendMail(
            String(target.email),
            'Polimersoft · Şifreniz sıfırlandı',
            passwordResetEmailHtml({ name: target.fullName || target.username, login, password: newPassword, mustChange: mustChange === 1 })
          );
          emailSent = result.sent === true;
          if (!emailSent) emailError = 'SMTP_NOT_CONFIGURED';
        } catch (e) {
          emailError = 'SEND_FAILED';
          console.error('[mail] password reset send failed:', (e as Error).message);
        }
      } else {
        emailError = 'NO_EMAIL';
      }
    }

    adminAuditLog(actor, target.id, 'password.reset', {
      must_change: mustChange === 1,
      email_sent: emailSent,
      note,
      target_email: target.email || null,
      target_username: target.username || null,
    });
    auditLog(target.property_id ?? null, actor.id ?? null, 'password.reset', `Süper admin şifre sıfırladı: ${target.username || target.email}`, req.ip);
    res.json({ ok: true, password: newPassword, emailSent, emailError, mustChangePassword: mustChange === 1 });
  });

  app.post('/api/impersonation/start', requireSuper, (req, res) => {
    const admin = (req as any).user as SessionUser;
    const targetId = Number(req.body?.userId);
    if (!Number.isFinite(targetId)) return res.status(400).json({ error: 'INVALID_USER', message: 'Geçerli bir kullanıcı seçin.' });
    const target = db.prepare('SELECT * FROM Users WHERE id = ?').get(targetId) as SessionUser | undefined;
    if (!target) return res.status(404).json({ error: 'NOT_FOUND', message: 'Kullanıcı bulunamadı.' });
    if (isSuperRole(target.role)) return res.status(403).json({ error: 'FORBIDDEN', message: 'Süper admin hesabına kullanıcı olarak girilemez.' });
    if (target.status === 'disabled' || target.status === 'pending') {
      return res.status(400).json({ error: 'INACTIVE_USER', message: 'Pasif veya askıdaki kullanıcıyla giriş yapılamaz.' });
    }
    const maxAge = 60 * 60;
    const exp = Date.now() + maxAge * 1000;
    const token = signToken({
      uid: target.id,
      sv: target.session_version ?? 0,
      exp,
      imp: { adminId: admin.id, adminEmail: admin.email || admin.username, exp },
    });
    writeSessionCookie(res, token, maxAge);
    adminAuditLog(admin, target.id, 'impersonation.start', {
      admin_email: admin.email || admin.username,
      target_email: target.email || null,
      target_username: target.username || null,
      expires_at: new Date(exp).toISOString(),
    });
    auditLog(target.property_id ?? null, admin.id, 'impersonation.start', `Süper admin kullanıcı olarak giriş yaptı: ${target.username || target.email}`, req.ip);
    res.json({
      ok: true,
      impersonation: {
        adminEmail: admin.email || admin.username,
        targetEmail: target.email || target.username,
        userName: target.fullName || target.username,
      },
    });
  });

  app.post('/api/impersonation/stop', (req, res) => {
    const ctx = authContext(req);
    if (!ctx) return res.status(401).json({ error: 'UNAUTHORIZED', message: 'Oturum bulunamadı veya süresi doldu.' });
    if (!ctx.imp) return res.status(400).json({ error: 'NOT_IMPERSONATING', message: 'Aktif bir taklit oturumu yok.' });
    if (ctx.imp.exp < Date.now()) return res.status(401).json({ error: 'IMPERSONATION_EXPIRED', message: 'Taklit oturumunun süresi doldu.' });
    const admin = db.prepare('SELECT * FROM Users WHERE id = ?').get(ctx.imp.adminId) as SessionUser | undefined;
    if (!admin || admin.role !== 'super_admin' || admin.status === 'disabled' || admin.status === 'pending') {
      clearSession(res);
      return res.status(403).json({ error: 'FORBIDDEN', message: 'Taklit eden süper admin hesabı artık geçerli değil.' });
    }
    const maxAge = 60 * 60 * 24 * 14;
    const token = signToken({ uid: admin.id, sv: admin.session_version ?? 0, exp: Date.now() + maxAge * 1000 });
    writeSessionCookie(res, token, maxAge);
    adminAuditLog(admin, ctx.user.id, 'impersonation.stop', {
      admin_email: admin.email || admin.username,
      target_email: ctx.user.email || null,
      target_username: ctx.user.username || null,
    });
    auditLog(ctx.user.property_id ?? null, admin.id, 'impersonation.stop', `Süper admin taklit oturumunu kapattı`, req.ip);
    res.json({ ok: true, redirect: '/super-admin' });
  });

  /* --------------------- super admin: plan requests --------------------- */
  app.get('/api/super/plan-requests', requireSuper, (_req, res) => {
    const rows = db
      .prepare(
        `SELECT r.*, p.name AS property_name, p.code AS property_code, p.email AS property_email,
                (SELECT l.plan FROM Licenses l WHERE l.property_id = r.property_id ORDER BY l.id DESC LIMIT 1) AS current_plan
         FROM UpgradeRequests r JOIN Properties p ON p.id = r.property_id
         ORDER BY CASE r.status WHEN 'pending' THEN 0 WHEN 'contacted' THEN 1 ELSE 2 END, r.created_at DESC
         LIMIT 200`
      )
      .all();
    res.json(rows);
  });

  app.put('/api/super/plan-requests/:id', requireSuper, (req, res) => {
    const row = db.prepare('SELECT * FROM UpgradeRequests WHERE id = ?').get(Number(req.params.id)) as any;
    if (!row) return res.status(404).json({ error: 'NOT_FOUND', message: 'Talep bulunamadı.' });
    const adminNote = cleanText(req.body?.admin_note, 600) || null;
    const now = new Date().toISOString();

    if (req.body?.apply === true) {
      const def = PLANS[row.requested_plan];
      if (!def) return res.status(400).json({ error: 'INVALID_PLAN', message: 'Talepteki paket geçersiz.' });
      const mode = req.body?.mode === 'extend' ? 'extend' : 'supersede';
      let start = todayStr();
      if (mode === 'extend') {
        const cur = latestLicense(row.property_id);
        if (cur && daysLeft(cur.endDate) > 0) start = cur.endDate;
      }
      const endDate = addDays(start, def.days);
      db.prepare(
        'INSERT INTO Licenses (property_id, plan, startDate, endDate, maxBeds, maxBranches, note, createdAt) VALUES (?,?,?,?,?,?,?,?)'
      ).run(row.property_id, def.key, start, endDate, def.maxBeds, def.maxBranches, `Talep #${row.id}`, now);
      auditLog(row.property_id, (req as any).user?.id ?? null, 'license.request.apply', `${def.key}/${mode} (talep #${row.id})`, req.ip);
      db.prepare("UPDATE UpgradeRequests SET status = 'closed', admin_note = ?, handled_at = ? WHERE id = ?").run(adminNote, now, row.id);
      return res.json({ success: true, applied: def.key });
    }

    const status = String(req.body?.status || '');
    if (!['pending', 'contacted', 'closed'].includes(status)) {
      return res.status(400).json({ error: 'INVALID_STATUS', message: 'Geçersiz durum.' });
    }
    db.prepare('UPDATE UpgradeRequests SET status = ?, admin_note = ?, handled_at = ? WHERE id = ?')
      .run(status, adminNote, status === 'pending' ? null : now, row.id);
    res.json({ success: true });
  });

  app.delete('/api/super/properties/:id', requireSuper, (req, res) => {
    const pid = Number(req.params.id);
    const property = db.prepare('SELECT id FROM Properties WHERE id = ?').get(pid);
    if (!property) return res.status(404).json({ error: 'NOT_FOUND', message: 'İşletme bulunamadı.' });
    purgeTenantData(pid);
    auditLog(null, (req as any).user?.id ?? null, 'property.delete', `İşletme kalıcı olarak silindi (property: ${pid})`, req.ip);
    res.json({ success: true });
  });

  /* --------------------- API 404 (never fall through to SPA) --------------------- */
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'NOT_FOUND', message: 'Kaynak bulunamadı.' });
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
    // Never serve source maps publicly.
    app.use((req, res, next) => {
      if (/\.map$/i.test(req.path)) return res.status(404).end();
      next();
    });
    // Force UTF-8 charset on static text assets.
    app.use(
      express.static(distPath, {
        index: false,
        setHeaders: (res, filePath) => {
          const ext = path.extname(filePath).toLowerCase();
          if (ext === '.html') res.setHeader('Content-Type', 'text/html; charset=utf-8');
          else if (ext === '.css') res.setHeader('Content-Type', 'text/css; charset=utf-8');
          else if (ext === '.js' || ext === '.mjs') res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
          else if (ext === '.json') res.setHeader('Content-Type', 'application/json; charset=utf-8');
          else if (ext === '.svg') res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  /* --------------------- error handler --------------------- */
  app.use('/api', (err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('[api-error]', err?.message || err);
    res.status(err?.status || 500).json({ error: 'SERVER_ERROR', message: IS_PROD ? 'Beklenmeyen bir hata oluştu.' : String(err?.message || err) });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Polimersoft server http://localhost:${PORT} (captcha=${captchaProvider()})`);
  });
}

startServer().catch((err) => {
  console.error('Server start failed:', err);
  process.exit(1);
});
