import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// Si una petición con sesión recibe 401 (token vencido, cuenta desactivada o
// clave del servidor cambiada), se cierra la sesión local y se vuelve al login.
// Las rutas de /auth (login con contraseña mala, etc.) no cuentan.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const llevabaSesion = Boolean(error.config?.headers?.Authorization);
    const esAuth = (error.config?.url || '').startsWith('/auth/');
    if (error.response?.status === 401 && llevabaSesion && !esAuth) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (window.location.pathname !== '/login') {
        window.location.assign('/login');
      }
    }
    return Promise.reject(error);
  }
);

export default api;
