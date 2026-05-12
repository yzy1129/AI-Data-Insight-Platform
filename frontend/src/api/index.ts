import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 120000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;

export interface StreamCallbacks {
  onChunk: (content: string) => void;
  onDone: (data: any) => void;
  onError: (err: Error) => void;
}

function getToken(): string {
  return localStorage.getItem('token') || '';
}

export async function streamReport(
  data: { dataset_id: number; title?: string; report_type?: string; question?: string },
  callbacks: StreamCallbacks,
): Promise<void> {
  const response = await fetch('/api/ai/reports/stream', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({ detail: '请求失败' }));
    callbacks.onError(new Error(err.detail || '请求失败'));
    return;
  }

  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        try {
          const payload = JSON.parse(line.slice(6));
          if (payload.type === 'chunk') {
            callbacks.onChunk(payload.content);
          } else if (payload.type === 'done') {
            callbacks.onDone(payload);
          }
        } catch {}
      }
    }
  } catch (err: any) {
    callbacks.onError(err);
  }
}

export async function streamChat(
  data: { dataset_id: number; message: string; history?: Array<{ role: string; content: string }> },
  callbacks: StreamCallbacks,
): Promise<void> {
  const response = await fetch('/api/ai/chat/stream', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({ detail: '请求失败' }));
    callbacks.onError(new Error(err.detail || '请求失败'));
    return;
  }

  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        try {
          const payload = JSON.parse(line.slice(6));
          if (payload.type === 'chunk') {
            callbacks.onChunk(payload.content);
          } else if (payload.type === 'done') {
            callbacks.onDone(payload);
          }
        } catch {}
      }
    }
  } catch (err: any) {
    callbacks.onError(err);
  }
}

export const authAPI = {
  register: (data: { username: string; email: string; password: string }) =>
    api.post('/auth/register', data),
  login: (data: { username: string; password: string }) =>
    api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  forgotPassword: (email: string) =>
    api.post('/auth/forgot-password', { email }),
  resetPassword: (token: string, new_password: string) =>
    api.post('/auth/reset-password', { token, new_password }),
  changePassword: (old_password: string, new_password: string) =>
    api.post('/auth/change-password', { old_password, new_password }),
};

export const dataAPI = {
  upload: (formData: FormData) =>
    api.post('/data/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  listDatasets: () => api.get('/data/datasets'),
  getDataset: (id: number) => api.get(`/data/datasets/${id}`),
  previewDataset: (id: number, rows = 50) =>
    api.get(`/data/datasets/${id}/preview?rows=${rows}`),
  deleteDataset: (id: number) => api.delete(`/data/datasets/${id}`),
  listVersions: (id: number) => api.get(`/data/datasets/${id}/versions`),
  uploadNewVersion: (id: number, formData: FormData) =>
    api.post(`/data/datasets/${id}/new-version`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  compareDatasets: (id1: number, id2: number) =>
    api.post(`/data/compare?dataset_id_1=${id1}&dataset_id_2=${id2}`),
  sqlQuery: (datasetId: number, query: string) =>
    api.post(`/data/query?dataset_id=${datasetId}&query=${encodeURIComponent(query)}`),
};

export const analysisAPI = {
  getStats: (id: number) => api.get(`/analysis/datasets/${id}/stats`),
  getChartData: (data: {
    dataset_id: number;
    chart_type: string;
    x_column?: string;
    y_column?: string;
    group_column?: string;
  }) => api.post('/analysis/chart', data),
  getAutoCharts: (id: number) => api.get(`/analysis/datasets/${id}/auto-charts`),
  getColumns: (id: number) => api.get(`/analysis/datasets/${id}/columns`),
  getCorrelation: (data: { dataset_id: number; method?: string; columns?: string[] }) =>
    api.post('/analysis/correlation', data),
  getDataQuality: (id: number) => api.get(`/analysis/datasets/${id}/quality`),
};

export const aiAPI = {
  createReport: (data: {
    dataset_id: number;
    title?: string;
    report_type?: string;
    question?: string;
  }) => api.post('/ai/reports', data),
  listReports: () => api.get('/ai/reports'),
  getReport: (id: number) => api.get(`/ai/reports/${id}`),
  deleteReport: (id: number) => api.delete(`/ai/reports/${id}`),
  chat: (data: {
    dataset_id: number;
    message: string;
    history?: Array<{ role: string; content: string }>;
  }) => api.post('/ai/chat', data),
};

export const cleaningAPI = {
  getMissingSummary: (id: number) => api.get(`/cleaning/datasets/${id}/missing-summary`),
  fillMissing: (data: { dataset_id: number; strategy: string; columns?: string[]; fill_value?: any }) =>
    api.post('/cleaning/fill-missing', data),
  removeDuplicates: (data: { dataset_id: number; columns?: string[]; keep?: string }) =>
    api.post('/cleaning/remove-duplicates', data),
  convertTypes: (data: { dataset_id: number; conversions: Record<string, string> }) =>
    api.post('/cleaning/convert-types', data),
  removeOutliers: (data: { dataset_id: number; columns?: string[]; method?: string; factor?: number }) =>
    api.post('/cleaning/remove-outliers', data),
  renameColumns: (data: { dataset_id: number; mapping: Record<string, string> }) =>
    api.post('/cleaning/rename-columns', data),
  dropColumns: (data: { dataset_id: number; columns: string[] }) =>
    api.post('/cleaning/drop-columns', data),
  filterRows: (data: { dataset_id: number; column: string; operator: string; value: any }) =>
    api.post('/cleaning/filter-rows', data),
};

export const mlAPI = {
  getColumns: (id: number) => api.get(`/ml/datasets/${id}/columns`),
  clustering: (data: { dataset_id: number; features: string[]; n_clusters?: number; algorithm?: string }) =>
    api.post('/ml/clustering', data),
  regression: (data: { dataset_id: number; feature_cols: string[]; target_col: string; model_type?: string }) =>
    api.post('/ml/regression', data),
  classification: (data: { dataset_id: number; feature_cols: string[]; target_col: string }) =>
    api.post('/ml/classification', data),
  pca: (data: { dataset_id: number; features: string[]; n_components?: number }) =>
    api.post('/ml/pca', data),
};

export const exportAPI = {
  exportReport: (reportId: number, format: string) =>
    api.post('/export/report', { report_id: reportId, format }, { responseType: 'blob' }),
  exportData: (datasetId: number, format: string) =>
    api.post('/export/data', { dataset_id: datasetId, format }, { responseType: 'blob' }),
};

export const chartsAPI = {
  saveChart: (data: { title: string; chart_type: string; chart_config: any; dataset_id: number }) =>
    api.post('/charts', data),
  listCharts: () => api.get('/charts'),
  toggleFavorite: (id: number) => api.put(`/charts/${id}/favorite`),
  deleteChart: (id: number) => api.delete(`/charts/${id}`),
};

export const sharingAPI = {
  createShareLink: (datasetId: number) => api.post(`/sharing/datasets/${datasetId}/share`),
  revokeShareLink: (datasetId: number) => api.delete(`/sharing/datasets/${datasetId}/share`),
  getSharedDataset: (token: string) => api.get(`/sharing/shared/dataset/${token}`),
};

export const pivotAPI = {
  createPivot: (data: { dataset_id: number; index_col: string; columns_col?: string; values_col: string; aggfunc?: string }) =>
    api.post('/pivot/table', data),
  aggregate: (data: { dataset_id: number; group_by: string[]; aggregations: Record<string, string> }) =>
    api.post('/pivot/aggregate', data),
};

export const adminAPI = {
  getDashboard: () => api.get('/admin/dashboard'),
  listUsers: () => api.get('/admin/users'),
  toggleUserActive: (userId: number) => api.put(`/admin/users/${userId}/toggle-active`),
  getAuditLogs: (limit?: number, offset?: number) =>
    api.get(`/admin/audit-logs?limit=${limit || 100}&offset=${offset || 0}`),
};

export const scheduleAPI = {
  createSchedule: (data: { dataset_id: number; task_type?: string; name?: string; interval_hours?: number }) =>
    api.post('/schedule', data),
  listSchedules: () => api.get('/schedule'),
  toggleSchedule: (id: number) => api.put(`/schedule/${id}/toggle`),
  deleteSchedule: (id: number) => api.delete(`/schedule/${id}`),
  runNow: (id: number) => api.post(`/schedule/${id}/run`),
};

export const notificationAPI = {
  list: () => api.get('/notifications'),
  unreadCount: () => api.get('/notifications/unread-count'),
  markRead: (id: number) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put('/notifications/read-all'),
};

export const profileAPI = {
  getProfile: () => api.get('/profile/me'),
  uploadAvatar: (formData: FormData) =>
    api.post('/profile/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  updateEmail: (new_email: string, password: string) =>
    api.put('/profile/email', { new_email, password }),
  updatePassword: (old_password: string, new_password: string) =>
    api.put('/profile/password', { old_password, new_password }),
};
