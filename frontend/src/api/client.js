import axios from 'axios';

// All requests go to /api. In development Vite proxies this to the Express backend (see vite.config.js).
const api = axios.create({ baseURL: '/api' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('ns_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    // Expired / invalid token while logged in -> back to login
    if (err.response?.status === 401 && localStorage.getItem('ns_token')) {
      localStorage.removeItem('ns_token');
      if (window.location.pathname !== '/login') window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

/** Turn any axios error into a readable message. */
export const errMsg = (e) =>
  e.response?.data?.message || (e.request ? 'Cannot reach the server. Is the backend running?' : e.message);

/** Field-level errors from the backend validator ({ field: 'message' }). */
export const fieldErrors = (e) => e.response?.data?.errors || {};

export default api;
