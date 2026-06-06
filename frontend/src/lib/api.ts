import axios, { AxiosError } from 'axios';
import Cookies from 'js-cookie';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = Cookies.get('accessToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as any;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refreshToken = Cookies.get('refreshToken');
      if (refreshToken) {
        try {
          const { data } = await axios.post(
            `${process.env.NEXT_PUBLIC_API_URL}/auth/refresh`,
            { refreshToken },
          );
          const { accessToken } = data.data;
          Cookies.set('accessToken', accessToken, { expires: 1 / 96 });
          original.headers.Authorization = `Bearer ${accessToken}`;
          return api(original);
        } catch {
          Cookies.remove('accessToken');
          Cookies.remove('refreshToken');
          if (typeof window !== 'undefined') window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  },
);

export default api;

export const authApi = {
  register: (data: any) => api.post('/auth/register', data),
  login: (data: any) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  forgotPassword: (email: string) => api.post('/auth/forgot-password', { email }),
  resetPassword: (data: any) => api.post('/auth/reset-password', data),
  getProfile: () => api.get('/auth/me'),
};

export const usersApi = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: (data: FormData) => api.put('/users/profile', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  changePassword: (data: any) => api.patch('/users/change-password', data),
};

export const loansApi = {
  getSummary: () => api.get('/loans/summary'),
  getAll: (params?: any) => api.get('/loans', { params }),
  getOne: (id: string) => api.get(`/loans/${id}`),
  create: (data: FormData) => api.post('/loans', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update: (id: string, data: FormData) => api.put(`/loans/${id}`, data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  delete: (id: string) => api.delete(`/loans/${id}`),
  deleteDocument: (loanId: string, filename: string) => api.delete(`/loans/${loanId}/documents/${filename}`),
};

export const emisApi = {
  getSchedule: (loanId: string, params?: any) => api.get(`/loans/${loanId}/emis`, { params }),
  updateEmi: (loanId: string, emiNumber: number, data: FormData) =>
    api.patch(`/loans/${loanId}/emis/${emiNumber}`, data, { headers: { 'Content-Type': 'multipart/form-data' } }),
};

export const notificationsApi = {
  getAll: (params?: any) => api.get('/notifications', { params }),
  markAsRead: (id: string) => api.patch(`/notifications/${id}/read`),
  markAllAsRead: () => api.patch('/notifications/read-all'),
  delete: (id: string) => api.delete(`/notifications/${id}`),
};

export const reportsApi = {
  exportLoanSummaryExcel: () => api.get('/reports/loan-summary/excel', { responseType: 'blob' }),
  exportEmiScheduleExcel: (loanId: string) => api.get(`/reports/emi-schedule/${loanId}/excel`, { responseType: 'blob' }),
  exportEmiScheduleCsv: (loanId: string) => api.get(`/reports/emi-schedule/${loanId}/csv`, { responseType: 'blob' }),
  getPaymentHistory: (params?: any) => api.get('/reports/payment-history', { params }),
};
