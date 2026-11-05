import axios, { AxiosError, type AxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/stores/authStore';
import { activeMessages } from '@/i18n/runtime';
import type { ApiProblem, AuthResponse } from '@/types/api';

/** Single HTTP client. Same-origin `/api` (nginx proxies to the backend in production, Vite in dev). */
export const http = axios.create({ baseURL: '/api', withCredentials: true, timeout: 30_000 });

http.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshInFlight: Promise<string | null> | null = null;

/** Exchanges the HttpOnly refresh cookie for a new access token. Concurrent callers share one request. */
export function refreshSession(): Promise<string | null> {
  refreshInFlight ??= axios
    .post<AuthResponse>('/api/auth/refresh', null, { withCredentials: true })
    .then(({ data }) => {
      useAuthStore.getState().setSession(data.accessToken, data.user);
      return data.accessToken;
    })
    .catch(() => {
      useAuthStore.getState().clear();
      return null;
    })
    .finally(() => {
      refreshInFlight = null;
    });
  return refreshInFlight;
}

http.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as (AxiosRequestConfig & { _retried?: boolean }) | undefined;
    const isAuthCall = original?.url?.startsWith('/auth/');
    if (error.response?.status === 401 && original && !original._retried && !isAuthCall) {
      original._retried = true;
      const token = await refreshSession();
      if (token) {
        original.headers = { ...original.headers, Authorization: `Bearer ${token}` };
        return http(original);
      }
    }
    return Promise.reject(error);
  },
);

/**
 * Normalises any thrown value into the backend's problem shape for display. Known error codes are shown in
 * the visitor's language; anything unrecognised falls back to the server's (English) message.
 */
export function toProblem(error: unknown): ApiProblem {
  const translations: Record<string, string> = activeMessages().errors;
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as Partial<ApiProblem> | undefined;
    if (data?.detail) {
      const code = data.code ?? 'ERROR';
      return { status: error.response?.status ?? 0, code, detail: translations[code] ?? data.detail, errors: data.errors };
    }
    if (!error.response) {
      return { status: 0, code: 'NETWORK', detail: translations.NETWORK };
    }
  }
  return { status: 0, code: 'UNKNOWN', detail: translations.UNKNOWN };
}

export function errorMessage(error: unknown): string {
  return toProblem(error).detail;
}
