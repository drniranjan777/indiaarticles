'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { API_BASE, TOKEN_KEYS } from './api';

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  roles: string[];
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  authFetch: (path: string, init?: RequestInit) => Promise<Response>;
  hasRole: (...roles: string[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readToken(key: string): string | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeToken(key: string, value: string | null): void {
  try {
    if (typeof window === 'undefined') return;
    if (value) window.localStorage.setItem(key, value);
    else window.localStorage.removeItem(key);
  } catch {
    /* storage unavailable (private mode) — tokens stay session-only */
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const tryRefresh = useCallback(async (): Promise<boolean> => {
    const refreshToken = readToken(TOKEN_KEYS.refresh);
    if (!refreshToken) return false;
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
      if (!res.ok) return false;
      const data = await res.json();
      writeToken(TOKEN_KEYS.access, data.accessToken);
      writeToken(TOKEN_KEYS.refresh, data.refreshToken);
      return true;
    } catch {
      return false;
    }
  }, []);

  const loadMe = useCallback(async () => {
    let token = readToken(TOKEN_KEYS.access);
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    const fetchMe = (t: string) =>
      fetch(`${API_BASE}/auth/me`, { headers: { Authorization: `Bearer ${t}` } });
    try {
      let res = await fetchMe(token);
      if (res.status === 401 && (await tryRefresh())) {
        token = readToken(TOKEN_KEYS.access) ?? '';
        res = await fetchMe(token);
      }
      setUser(res.ok ? await res.json() : null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [tryRefresh]);

  useEffect(() => {
    void loadMe();
  }, [loadMe]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Login failed' }));
      throw new Error(err.message || 'Login failed');
    }
    const data = await res.json();
    writeToken(TOKEN_KEYS.access, data.accessToken);
    writeToken(TOKEN_KEYS.refresh, data.refreshToken);
    const me = await fetch(`${API_BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${data.accessToken}` },
    });
    setUser(me.ok ? await me.json() : null);
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = readToken(TOKEN_KEYS.refresh);
    const accessToken = readToken(TOKEN_KEYS.access);
    try {
      if (refreshToken) {
        await fetch(`${API_BASE}/auth/logout`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
          },
          body: JSON.stringify({ refreshToken }),
        });
      }
    } catch {
      /* best-effort */
    }
    writeToken(TOKEN_KEYS.access, null);
    writeToken(TOKEN_KEYS.refresh, null);
    setUser(null);
  }, []);

  const authFetch = useCallback(
    async (path: string, init: RequestInit = {}) => {
      const run = (token: string | null) => {
        const headers: Record<string, string> = { ...((init.headers as Record<string, string>) ?? {}) };
        if (token) headers.Authorization = `Bearer ${token}`;
        // Let the browser set the multipart boundary for FormData uploads;
        // only default to JSON for other bodies.
        if (init.body && !(init.body instanceof FormData) && !headers['Content-Type']) {
          headers['Content-Type'] = 'application/json';
        }
        return fetch(`${API_BASE}${path}`, { ...init, headers });
      };
      let res = await run(readToken(TOKEN_KEYS.access));
      if (res.status === 401 && (await tryRefresh())) {
        res = await run(readToken(TOKEN_KEYS.access));
      }
      return res;
    },
    [tryRefresh],
  );

  const hasRole = useCallback(
    (...roles: string[]) => !!user && roles.some((r) => user.roles.includes(r)),
    [user],
  );

  const value = useMemo(
    () => ({ user, loading, login, logout, authFetch, hasRole }),
    [user, loading, login, logout, authFetch, hasRole],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
