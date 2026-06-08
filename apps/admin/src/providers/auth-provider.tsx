import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { authStore, isAdminRole, type AdminUser } from '@/lib/auth-store';
import { login as apiLogin, logout as apiLogout, restoreSession } from '@/lib/api';

interface AuthContextValue {
  user: AdminUser | null;
  isAdmin: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function subscribe(callback: () => void) {
  return authStore.subscribe(callback);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const user = useSyncExternalStore(subscribe, () => authStore.getUser(), () => null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!authStore.getToken()) {
        await restoreSession();
      }
      if (!cancelled) setIsLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const value: AuthContextValue = {
    user,
    isAdmin: isAdminRole(user?.role),
    isLoading,
    login: async (email, password) => {
      const { user: u } = await apiLogin(email, password);
      if (!isAdminRole(u.role)) {
        authStore.clear();
        throw new Error('Admin access required for this panel.');
      }
    },
    logout: async () => {
      await apiLogout();
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
