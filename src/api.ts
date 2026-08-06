export const API_URL = '/api';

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

export const fetchAllData = async (userId?: string) => {
  const query = userId ? `?userId=${encodeURIComponent(userId)}` : '';
  const [
    studentsRes,
    roomsRes,
    studentLogsRes,
    mealMenuRes,
    mealLogsRes,
    paymentsRes,
    issuesRes,
    expensesRes,
    usersRes,
    settingsRes
  ] = await Promise.all([
    fetch(`${API_URL}/students${query}`),
    fetch(`${API_URL}/rooms${query}`),
    fetch(`${API_URL}/student-logs${query}`),
    fetch(`${API_URL}/meal-menu${query}`),
    fetch(`${API_URL}/meal-logs${query}`),
    fetch(`${API_URL}/payments${query}`),
    fetch(`${API_URL}/issues${query}`),
    fetch(`${API_URL}/expenses${query}`),
    fetch(`${API_URL}/users`),
    fetch(`${API_URL}/settings`)
  ]);

  return {
    students: await safeJson(studentsRes, []),
    rooms: await safeJson(roomsRes, []),
    studentLogs: await safeJson(studentLogsRes, []),
    mealMenu: await safeJson(mealMenuRes, []),
    mealLogs: await safeJson(mealLogsRes, []),
    payments: await safeJson(paymentsRes, []),
    issues: await safeJson(issuesRes, []),
    expenses: await safeJson(expensesRes, []),
    users: await safeJson(usersRes, []),
    settings: await safeJson(settingsRes, {})
  };
};

export const createItem = async (endpoint: string, data: any, userId?: string) => {
  const payload = { ...data };
  if (userId && !payload.userId) {
    payload.userId = userId;
  }
  const res = await fetch(`${API_URL}/${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return res.json();
};

export const updateItem = async (endpoint: string, id: string, data: any) => {
  const res = await fetch(`${API_URL}/${endpoint}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return res.json();
};

export const deleteItem = async (endpoint: string, id: string) => {
  const res = await fetch(`${API_URL}/${endpoint}/${id}`, {
    method: 'DELETE'
  });
  return res.json();
};

export const fetchDatabaseStats = async () => {
  const res = await fetch(`${API_URL}/database-stats`);
  return res.json();
};

export const exportSqlBackup = async (userId?: string, role?: string): Promise<string> => {
  const params = new URLSearchParams();
  if (userId) params.append('userId', userId);
  if (role) params.append('role', role);
  const queryString = params.toString() ? `?${params.toString()}` : '';
  const res = await fetch(`${API_URL}/export-sql${queryString}`);
  if (!res.ok) {
    throw new Error('MSSQL yedeği oluşturulurken sunucu hatası gerçekleşti.');
  }
  return await res.text();
};

export const importSqlBackup = async (sqlScript: string) => {
  const res = await fetch(`${API_URL}/import-sql`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sqlScript })
  });
  const data = await res.json();
  if (!res.ok || data.error) {
    throw new Error(data.error || 'MSSQL yedeği yüklenemedi.');
  }
  return data;
};
