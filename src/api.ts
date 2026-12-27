import type {
  LicenseSummary,
  SessionData,
  SiteSettings,
  PlanDef,
  PlanRequest,
  SuperProperty,
  TeamUser,
} from './types';

export const API_URL = '/api';

async function jsonFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    ...init,
  });
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    const err: any = new Error(data?.message || data?.error || `İstek başarısız (${res.status})`);
    err.status = res.status;
    err.code = data?.error;
    err.payload = data;
    throw err;
  }
  return data as T;
}

const safeJson = async (res: Response, fallback: any = []) => {
  if (!res.ok) return fallback;
  try {
    const data = await res.json();
    if (data && data.error) return fallback;
    return data;
  } catch {
    return fallback;
  }
};

/* ------------------------------- auth ------------------------------- */

export interface CaptchaPayload {
  captchaToken?: string;
  captchaAnswer?: string;
}
export interface CaptchaConfig {
  provider: 'turnstile' | 'recaptcha' | 'builtin';
  siteKey: string;
}
export interface BuiltinCaptcha {
  token: string;
  svg: string;
}

export const getCaptchaConfig = () => jsonFetch<CaptchaConfig>(`${API_URL}/auth/captcha-config`);
export const getBuiltinCaptcha = () => jsonFetch<BuiltinCaptcha>(`${API_URL}/auth/captcha`);

export const login = (identifier: string, password: string, captcha?: CaptchaPayload) =>
  jsonFetch<SessionData>(`${API_URL}/auth/login`, {
    method: 'POST',
    body: JSON.stringify({ identifier, password, ...(captcha || {}) }),
  });

export interface RegisterPayload extends CaptchaPayload {
  businessName: string;
  email: string;
  username: string;
  password: string;
  phone?: string;
  city?: string;
  kvkkAccepted: boolean;
  marketingAccepted?: boolean;
}

export const register = (payload: RegisterPayload) =>
  jsonFetch<{ pending: true; email: string; username: string; message: string }>(`${API_URL}/auth/register`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const verifyOtp = (identifier: string, code: string) =>
  jsonFetch<SessionData>(`${API_URL}/auth/verify-otp`, {
    method: 'POST',
    body: JSON.stringify({ identifier, code }),
  });

export const resendOtp = (identifier: string) =>
  jsonFetch<{ ok: boolean; cooldown: number }>(`${API_URL}/auth/resend-otp`, {
    method: 'POST',
    body: JSON.stringify({ identifier }),
  });

export const forgotPassword = (identifier: string, captcha?: CaptchaPayload) =>
  jsonFetch<{ ok: boolean; cooldown: number; message: string }>(`${API_URL}/auth/forgot-password`, {
    method: 'POST',
    body: JSON.stringify({ identifier, ...(captcha || {}) }),
  });

export const resetPassword = (identifier: string, code: string, password: string) =>
  jsonFetch<{ ok: boolean; message: string }>(`${API_URL}/auth/reset-password`, {
    method: 'POST',
    body: JSON.stringify({ identifier, code, password }),
  });

export const submitContact = (payload: { name: string; email: string; message: string; kvkk: boolean; marketing: boolean } & CaptchaPayload) =>
  jsonFetch<{ ok: boolean; message: string }>(`${API_URL}/contact`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const logout = () => jsonFetch<{ success: boolean }>(`${API_URL}/auth/logout`, { method: 'POST' });

export const me = async (): Promise<SessionData | null> => {
  try {
    return await jsonFetch<SessionData>(`${API_URL}/auth/me`);
  } catch {
    return null;
  }
};

export const changePassword = (newPassword: string, currentPassword?: string) =>
  jsonFetch<{ ok: boolean; mustChangePassword: boolean }>(`${API_URL}/auth/change-password`, {
    method: 'POST',
    body: JSON.stringify({ newPassword, ...(currentPassword ? { currentPassword } : {}) }),
  });

export const impersonationStart = (userId: number) =>
  jsonFetch<{ ok: boolean; impersonation: { adminEmail: string; targetEmail: string; userName: string } }>(
    `${API_URL}/impersonation/start`,
    { method: 'POST', body: JSON.stringify({ userId }) }
  );

export const impersonationStop = () =>
  jsonFetch<{ ok: boolean; redirect: string }>(`${API_URL}/impersonation/stop`, { method: 'POST', body: JSON.stringify({}) });

/* --------------------------- public site --------------------------- */

export const getSiteSettings = () => jsonFetch<SiteSettings>(`${API_URL}/site-settings`);
export const getPlans = () => jsonFetch<PlanDef[]>(`${API_URL}/plans`);

export interface PublicBoard {
  property: { name: string; code: string; city?: string };
  announcements: { id: string; title: string; content: string; date: string }[];
  menu: { dayName: string; soup: string; mainCourse: string; sideDish: string; dessertOrFruit: string }[];
}

export const getPublicBoard = (code: string) =>
  jsonFetch<PublicBoard>(`${API_URL}/public/board/${encodeURIComponent(code)}`);

/* --------------------------- tenant data --------------------------- */

const RESOURCES = [
  'students',
  'rooms',
  'beds',
  'student-logs',
  'meal-menu',
  'meal-logs',
  'payments',
  'issues',
  'expenses',
  'contracts',
  'assets',
  'maintenance-requests',
  'leave-requests',
  'announcements',
] as const;

export const fetchAllData = async () => {
  const results = await Promise.all(
    RESOURCES.map((r) => fetch(`${API_URL}/${r}`, { credentials: 'same-origin' }).then((x) => safeJson(x, [])))
  );
  const [students, rooms, beds, studentLogs, mealMenu, mealLogs, payments, issues, expenses, contracts, assets, maintenance, leaves, announcements] = results;
  const [settings, team] = await Promise.all([
    fetch(`${API_URL}/settings`, { credentials: 'same-origin' }).then((x) => safeJson(x, {})),
    fetch(`${API_URL}/team`, { credentials: 'same-origin' }).then((x) => safeJson(x, [])),
  ]);
  return {
    students,
    rooms,
    beds,
    studentLogs,
    mealMenu,
    mealLogs,
    payments,
    issues,
    expenses,
    contracts,
    assets,
    maintenance,
    leaves,
    announcements,
    settings,
    users: team,
  };
};

export const createItem = (endpoint: string, data: any) =>
  jsonFetch(`${API_URL}/${endpoint}`, { method: 'POST', body: JSON.stringify(data) });

export const updateItem = (endpoint: string, id: string, data: any) =>
  jsonFetch(`${API_URL}/${endpoint}/${id}`, { method: 'PUT', body: JSON.stringify(data) });

export const deleteItem = (endpoint: string, id: string) =>
  jsonFetch(`${API_URL}/${endpoint}/${id}`, { method: 'DELETE' });

export const saveSetting = (keyName: string, value: any) =>
  jsonFetch(`${API_URL}/settings`, { method: 'POST', body: JSON.stringify({ keyName, value }) });

/* --------------------------- account & plans --------------------------- */

export const fetchPlanRequests = () => jsonFetch<PlanRequest[]>(`${API_URL}/plan-requests`);
export const createPlanRequest = (plan: string, note?: string) =>
  jsonFetch<{ success: boolean; request_type: 'upgrade' | 'downgrade' }>(`${API_URL}/plan-requests`, {
    method: 'POST',
    body: JSON.stringify({ plan, note }),
  });
export const cancelPlanRequest = () => jsonFetch<{ success: boolean }>(`${API_URL}/plan-requests`, { method: 'DELETE' });
export const deleteAccount = () =>
  jsonFetch<{ success: boolean }>(`${API_URL}/account`, { method: 'DELETE', body: JSON.stringify({ confirm: true }) });

/* ------------------------------- team ------------------------------- */

export const fetchTeam = () => jsonFetch<TeamUser[]>(`${API_URL}/team`);
export const createTeamMember = (data: any) => jsonFetch<TeamUser>(`${API_URL}/team`, { method: 'POST', body: JSON.stringify(data) });
export const updateTeamMember = (id: number, data: any) => jsonFetch<TeamUser>(`${API_URL}/team/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const deleteTeamMember = (id: number) => jsonFetch(`${API_URL}/team/${id}`, { method: 'DELETE' });

/* ---------------------------- super admin ---------------------------- */

export const superProperties = () => jsonFetch<SuperProperty[]>(`${API_URL}/super/properties`);
export const superCreateProperty = (data: any) => jsonFetch(`${API_URL}/super/properties`, { method: 'POST', body: JSON.stringify(data) });
export const superUpdateProperty = (id: number, data: any) => jsonFetch(`${API_URL}/super/properties/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const superSetStatus = (id: number, status: 'active' | 'suspended') =>
  jsonFetch(`${API_URL}/super/properties/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) });
export const superExtendLicense = (id: number, plan: string, days?: number, note?: string) =>
  jsonFetch(`${API_URL}/super/properties/${id}/license`, { method: 'POST', body: JSON.stringify({ plan, days, note }) });
export const superGrantTempAccess = (id: number, data: { hours?: number; minutes?: number; note?: string }) =>
  jsonFetch<{ success: boolean; license: LicenseSummary }>(`${API_URL}/super/properties/${id}/temp-access`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
export const superRevokeTempAccess = (id: number, note?: string) =>
  jsonFetch<{ success: boolean; license: LicenseSummary }>(`${API_URL}/super/properties/${id}/temp-access`, {
    method: 'DELETE',
    body: JSON.stringify({ note }),
  });
export const superSiteSettings = () => jsonFetch<SiteSettings>(`${API_URL}/super/site-settings`);
export const superSaveSiteSettings = (data: Partial<SiteSettings>) =>
  jsonFetch(`${API_URL}/super/site-settings`, { method: 'PUT', body: JSON.stringify(data) });
export const superPropertyUsers = (id: number) => jsonFetch<TeamUser[]>(`${API_URL}/super/properties/${id}/users`);
export const superPlanRequests = () => jsonFetch<PlanRequest[]>(`${API_URL}/super/plan-requests`);
export const superUpdatePlanRequest = (id: number, data: { status?: string; apply?: boolean; admin_note?: string }) =>
  jsonFetch<{ success: boolean; applied?: string }>(`${API_URL}/super/plan-requests/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
export const superDeleteProperty = (id: number) =>
  jsonFetch<{ success: boolean }>(`${API_URL}/super/properties/${id}`, { method: 'DELETE' });

export interface ResetPasswordPayload {
  password?: string;
  mustChangePassword?: boolean;
  sendEmail?: boolean;
  note?: string;
}
export interface ResetPasswordResult {
  ok: boolean;
  password: string;
  emailSent?: boolean;
  emailError?: string | null;
  mustChangePassword?: boolean;
}
export const superResetPassword = (userId: number, payload: ResetPasswordPayload) =>
  jsonFetch<ResetPasswordResult>(`${API_URL}/super/users/${userId}/reset-password`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });

/* ------------------------------- pdf ------------------------------- */

export const contractPdfUrl = (id: string) => `${API_URL}/contracts/${id}/pdf`;
export const receiptPdfUrl = (id: string) => `${API_URL}/payments/${id}/receipt`;

export async function downloadPdf(url: string, filename: string) {
  const res = await fetch(url, { credentials: 'same-origin' });
  if (!res.ok) throw new Error('PDF oluşturulamadı');
  const blob = await res.blob();
  const a = document.createElement('a');
  const obj = URL.createObjectURL(blob);
  a.href = obj;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(obj);
}
