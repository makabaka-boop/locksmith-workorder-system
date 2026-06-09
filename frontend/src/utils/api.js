import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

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

export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  getProfile: () => api.get('/auth/profile'),
};

export const keyBlanksAPI = {
  getAll: (params) => api.get('/key-blanks', { params }),
  get: (id) => api.get(`/key-blanks/${id}`),
  create: (data) => api.post('/key-blanks', data),
  update: (id, data) => api.put(`/key-blanks/${id}`, data),
  delete: (id) => api.delete(`/key-blanks/${id}`),
};

export const lockBrandsAPI = {
  getAll: () => api.get('/lock-brands'),
  get: (id) => api.get(`/lock-brands/${id}`),
  create: (data) => api.post('/lock-brands', data),
  update: (id, data) => api.put(`/lock-brands/${id}`, data),
  delete: (id) => api.delete(`/lock-brands/${id}`),
};

export const suppliesAPI = {
  getAll: (params) => api.get('/supplies', { params }),
  getCategories: () => api.get('/supplies/categories'),
  get: (id) => api.get(`/supplies/${id}`),
  create: (data) => api.post('/supplies', data),
  update: (id, data) => api.put(`/supplies/${id}`, data),
  delete: (id) => api.delete(`/supplies/${id}`),
};

export const customersAPI = {
  getAll: (params) => api.get('/customers', { params }),
  get: (id) => api.get(`/customers/${id}`),
  create: (data) => api.post('/customers', data),
  update: (id, data) => api.put(`/customers/${id}`, data),
  delete: (id) => api.delete(`/customers/${id}`),
};

export const mastersAPI = {
  getAll: () => api.get('/masters'),
  get: (id) => api.get(`/masters/${id}`),
  getSchedule: (id, params) => api.get(`/masters/${id}/schedule`, { params }),
  create: (data) => api.post('/masters', data),
  update: (id, data) => api.put(`/masters/${id}`, data),
  delete: (id) => api.delete(`/masters/${id}`),
};

export const workOrdersAPI = {
  getAll: (params) => api.get('/work-orders', { params }),
  get: (id) => api.get(`/work-orders/${id}`),
  create: (data) => api.post('/work-orders', data),
  update: (id, data) => api.put(`/work-orders/${id}`, data),
  updateStatus: (id, status) => api.patch(`/work-orders/${id}/status`, { status }),
  delete: (id) => api.delete(`/work-orders/${id}`),
  checkConflict: (data) => api.post('/work-orders/check-conflict', data),
};

export const dashboardAPI = {
  getStats: () => api.get('/dashboard/stats'),
};

export default api;
