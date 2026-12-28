import axios from 'axios';

// All requests go to /api/* — the "proxy" field in package.json forwards to backend
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '/api',
  timeout:15000,
  headers: { 'Content-Type': 'application/json' },
});

// Response interceptor: handle 401 globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !/\/auth\/(login|register)$/.test(error.config?.url || '')) {
      localStorage.removeItem('collabx_token');
      delete api.defaults.headers.common['Authorization'];
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;