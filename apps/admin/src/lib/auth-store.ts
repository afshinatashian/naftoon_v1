export interface AdminUser {
  id: number;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  role: 'USER' | 'ADMIN' | 'SUPER_ADMIN' | string;
}

const USER_KEY = 'admin_user';

function loadFromStorage(): AdminUser | null {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AdminUser;
  } catch {
    localStorage.removeItem(USER_KEY);
    return null;
  }
}

let accessToken: string | null = null;
let cachedUser: AdminUser | null = loadFromStorage();
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((fn) => fn());
}

export const authStore = {
  getToken() {
    return accessToken;
  },
  setToken(token: string | null) {
    accessToken = token;
    notify();
  },
  getUser(): AdminUser | null {
    return cachedUser;
  },
  setUser(user: AdminUser | null) {
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
    else localStorage.removeItem(USER_KEY);
    cachedUser = user;
    notify();
  },
  clear() {
    accessToken = null;
    cachedUser = null;
    localStorage.removeItem(USER_KEY);
    notify();
  },
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};

export function isAdminRole(role?: string | null) {
  return role === 'ADMIN' || role === 'SUPER_ADMIN';
}
