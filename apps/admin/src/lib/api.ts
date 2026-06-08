import { authStore } from './auth-store';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1';

const CSRF_COOKIE = 'csrf_token';
const STATE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function readCsrfToken(): string {
  const match = document.cookie.match(/csrf_token=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : '';
}

export class ApiError extends Error {
  status: number;
  code?: string;
  details?: unknown;
  constructor(message: string, status: number, code?: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  query?: Record<string, string | number | boolean | null | undefined>;
  skipAuthRefresh?: boolean;
}

let refreshPromise: Promise<boolean> | null = null;

async function tryRefresh(): Promise<boolean> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_URL}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
      });
      if (!res.ok) return false;
      const json = await res.json();
      const data = json?.data;
      if (!data?.accessToken) return false;
      authStore.setToken(data.accessToken);
      if (data.user) authStore.setUser(data.user);
      return true;
    } catch {
      return false;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

async function doFetch<T>(path: string, opts: ApiRequestOptions): Promise<T> {
  const { body, query, headers: hdrs, skipAuthRefresh, ...rest } = opts;
  const method = (opts.method || 'GET').toUpperCase();

  const headers = new Headers(hdrs);
  if (!(body instanceof FormData) && body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const token = authStore.getToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (STATE_METHODS.has(method)) {
    headers.set('X-CSRF-Token', readCsrfToken());
  }

  let url = `${API_URL}${path.startsWith('/') ? path : `/${path}`}`;
  if (query && Object.keys(query).length) {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) {
      if (v === undefined || v === null || v === '') continue;
      params.set(k, String(v));
    }
    const qs = params.toString();
    if (qs) url += `?${qs}`;
  }

  const init: RequestInit = {
    ...rest,
    method,
    headers,
    credentials: 'include',
  };
  if (body !== undefined) {
    init.body = body instanceof FormData ? body : JSON.stringify(body);
  }

  const res = await fetch(url, init);

  if (res.status === 401 && !skipAuthRefresh && path !== '/auth/refresh' && path !== '/auth/login') {
    const refreshed = await tryRefresh();
    if (refreshed) {
      return doFetch<T>(path, { ...opts, skipAuthRefresh: true });
    }
    authStore.clear();
  }

  let payload: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = text;
    }
  }

  if (!res.ok) {
    const err = (payload as { error?: { message?: string; code?: string } })?.error;
    throw new ApiError(
      err?.message || `Request failed (${res.status})`,
      res.status,
      err?.code,
      payload,
    );
  }

  return payload as T;
}

export const api = {
  get: <T>(path: string, opts: Omit<ApiRequestOptions, 'method' | 'body'> = {}) =>
    doFetch<T>(path, { ...opts, method: 'GET' }),
  post: <T>(path: string, body?: unknown, opts: Omit<ApiRequestOptions, 'method' | 'body'> = {}) =>
    doFetch<T>(path, { ...opts, method: 'POST', body }),
  put: <T>(path: string, body?: unknown, opts: Omit<ApiRequestOptions, 'method' | 'body'> = {}) =>
    doFetch<T>(path, { ...opts, method: 'PUT', body }),
  patch: <T>(path: string, body?: unknown, opts: Omit<ApiRequestOptions, 'method' | 'body'> = {}) =>
    doFetch<T>(path, { ...opts, method: 'PATCH', body }),
  delete: <T>(path: string, opts: Omit<ApiRequestOptions, 'method' | 'body'> = {}) =>
    doFetch<T>(path, { ...opts, method: 'DELETE' }),
};

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  meta?: { page?: number; limit?: number; total?: number; totalPages?: number };
}

export async function login(email: string, password: string) {
  const json = await api.post<ApiEnvelope<{ user: import('./auth-store').AdminUser; accessToken: string }>>(
    '/auth/login',
    { email, password },
    { skipAuthRefresh: true },
  );
  authStore.setToken(json.data.accessToken);
  authStore.setUser(json.data.user);
  return json.data;
}

export async function logout() {
  try {
    await api.post('/auth/logout', undefined, { skipAuthRefresh: true });
  } catch {
    // ignore network errors on logout
  }
  authStore.clear();
}

export async function restoreSession(): Promise<boolean> {
  return tryRefresh();
}
