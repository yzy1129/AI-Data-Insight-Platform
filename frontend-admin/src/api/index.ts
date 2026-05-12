import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 120000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('admin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('admin_token');
      localStorage.removeItem('admin_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;

export const authAPI = {
  login: (data: { username: string; password: string }) =>
    api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
};

export const adminAPI = {
  getDashboard: () => api.get('/admin/dashboard'),
  listUsers: () => api.get('/admin/users'),
  toggleUserActive: (userId: number) => api.put(`/admin/users/${userId}/toggle-active`),
  getAuditLogs: (limit?: number, offset?: number) =>
    api.get(`/admin/audit-logs?limit=${limit || 50}&offset=${offset || 0}`),
  listAllDatasets: (limit?: number, offset?: number) =>
    api.get(`/admin/datasets?limit=${limit || 50}&offset=${offset || 0}`),
  listAllReports: (limit?: number, offset?: number) =>
    api.get(`/admin/reports?limit=${limit || 50}&offset=${offset || 0}`),
  deleteUser: (userId: number) => api.delete(`/admin/users/${userId}`),
  updateUserRole: (userId: number, is_admin: boolean) =>
    api.put(`/admin/users/${userId}/role`, { is_admin }),
  getSystemInfo: () => api.get('/admin/system-info'),
};
