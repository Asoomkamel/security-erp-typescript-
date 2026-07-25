import axios, { AxiosHeaders } from 'axios';
import { useAuthStore } from '../stores/auth-store';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '/api/v1',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});


const readCookie = (name: string): string | undefined => {
  const prefix = `${encodeURIComponent(name)}=`;
  return document.cookie
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix))
    ?.slice(prefix.length);
};

api.interceptors.request.use((config) => {
  const method = config.method?.toUpperCase() ?? 'GET';
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrf = useAuthStore.getState().csrfToken ?? readCookie('csrf_token');
    if (csrf) {
      const headers = AxiosHeaders.from(config.headers);
      headers.set('X-CSRF-Token', decodeURIComponent(csrf));
      config.headers = headers;
    }
  }
  return config;
});

let refreshing: Promise<void> | null = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original?._retry && !String(original?.url).includes('/auth/')) {
      original._retry = true;
      refreshing ??= api.post('/auth/refresh').then((response) => {
        const auth = useAuthStore.getState();
        auth.setUser(response.data.user);
        auth.setCsrfToken(response.data.csrfToken ?? null);
      }).finally(() => {
        refreshing = null;
      });
      try {
        await refreshing;
        return api(original);
      } catch {
        const auth = useAuthStore.getState();
        auth.setUser(null);
        auth.setCsrfToken(null);
      }
    }
    return Promise.reject(error);
  },
);
