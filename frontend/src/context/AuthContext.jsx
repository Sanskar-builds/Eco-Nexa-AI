import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../lib/api.js';
import {
  getRoleConfig,
  inferDemoRoleFromEmail,
  isAdminRole,
  normalizeRole,
} from '../lib/roles.js';

const AuthContext = createContext(null);

// Keep local development convenient while using the deployed API by default in production.
const AUTH_MODE =
  import.meta.env.VITE_AUTH_MODE || (import.meta.env.DEV ? 'demo' : 'api');
export const IS_DEMO_AUTH = AUTH_MODE !== 'api';

const STORAGE_USER_KEY = 'ecocampus_user';
const STORAGE_TOKEN_KEY = 'ecocampus_token';

function readStoredUser() {
  try {
    const saved = localStorage.getItem(STORAGE_USER_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);
  const [token, setToken] = useState(() => localStorage.getItem(STORAGE_TOKEN_KEY));
  const [loading, setLoading] = useState(false);

  // Hydrate backend JWT token for existing demo sessions that lack a token
  useEffect(() => {
    if (!IS_DEMO_AUTH || !user?.isDemo || token) return;
    const roleCfg = getRoleConfig(user.role);
    api
      .login({ email: roleCfg.demoEmail, password: 'password123' })
      .then((res) => {
        if (res?.token) {
          localStorage.setItem(STORAGE_TOKEN_KEY, res.token);
          setToken(res.token);
        }
      })
      .catch(() => {
        // ignore if backend offline
      });
  }, [user?.isDemo, user?.role, token]);

  // Only verify token against the real backend when running in API auth mode
  useEffect(() => {
    if (IS_DEMO_AUTH || !token) return;
    api
      .me()
      .then((res) => {
        if (res?.user && isAdminRole(res.user.role)) {
          const normalized = {
            ...res.user,
            role: normalizeRole(res.user.role),
            isDemo: false,
          };
          setUser(normalized);
          localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(normalized));
        } else {
          localStorage.removeItem(STORAGE_TOKEN_KEY);
          localStorage.removeItem(STORAGE_USER_KEY);
          setToken(null);
          setUser(null);
        }
      })
      .catch(() => {
        localStorage.removeItem(STORAGE_TOKEN_KEY);
        localStorage.removeItem(STORAGE_USER_KEY);
        setToken(null);
        setUser(null);
      });
  }, [token]);

  const persistSession = useCallback((nextUser, nextToken = null) => {
    localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(nextUser));
    setUser(nextUser);
    if (nextToken) {
      localStorage.setItem(STORAGE_TOKEN_KEY, nextToken);
      setToken(nextToken);
    } else {
      localStorage.removeItem(STORAGE_TOKEN_KEY);
      setToken(null);
    }
  }, []);

  /**
   * Standard sign-in handler:
   * - In demo mode (default), validates non-empty credentials client-side and
   *   creates a clearly labelled local demo session (no real passwords stored).
   * - In API mode (VITE_AUTH_MODE=api), calls POST /api/auth/login.
   */
  const login = useCallback(
    async ({ email, password, selectedRole }) => {
      setLoading(true);
      try {
        if (IS_DEMO_AUTH) {
          // Brief delay so loading states are clearly visible
          await new Promise((resolve) => setTimeout(resolve, 650));

          const trimmedEmail = String(email || '').trim().toLowerCase();
          if (!trimmedEmail || !password) {
            throw new Error('Please enter both your email address and password.');
          }
          if (trimmedEmail.includes('invalid')) {
            throw new Error('Demo sign-in failed: unrecognized email address.');
          }

          const roleId = selectedRole || inferDemoRoleFromEmail(trimmedEmail);
          const roleCfg = getRoleConfig(roleId);

          const demoUser = {
            id: `demo-${roleCfg.id}`,
            name: roleCfg.demoName,
            email: trimmedEmail,
            role: roleCfg.id,
            roleLabel: roleCfg.label,
            department_id: roleCfg.departmentId || 1,
            isDemo: true,
          };
          let demoToken = null;
          try {
            const authRes = await api.login({ email: roleCfg.demoEmail, password: 'password123' });
            if (authRes?.token) demoToken = authRes.token;
          } catch {
            // fallback without token if backend offline
          }
          persistSession(demoUser, demoToken);
          return demoUser;
        }

        const res = await api.login({ email, password });
        if (!isAdminRole(res?.user?.role)) {
          throw new Error('This account does not have administrator access. Contact your campus administrator.');
        }
        const normalized = {
          ...res.user,
          role: normalizeRole(res.user.role),
          roleLabel: getRoleConfig(res.user.role).label,
          isDemo: false,
        };
        persistSession(normalized, res.token);
        return normalized;
      } finally {
        setLoading(false);
      }
    },
    [persistSession]
  );

  /**
   * Instant role switcher for clearly labelled demo exploration (no password stored).
   */
  const demoLoginAsRole = useCallback(
    async (roleId) => {
      setLoading(true);
      try {
        await new Promise((resolve) => setTimeout(resolve, 450));
        const roleCfg = getRoleConfig(roleId);
        const demoUser = {
          id: `demo-${roleCfg.id}`,
          name: roleCfg.demoName,
          email: roleCfg.demoEmail,
          role: roleCfg.id,
          roleLabel: roleCfg.label,
          department_id: roleCfg.departmentId || 1,
          isDemo: true,
        };
        let demoToken = null;
        try {
          const authRes = await api.login({ email: roleCfg.demoEmail, password: 'password123' });
          if (authRes?.token) demoToken = authRes.token;
        } catch {
          // fallback without token if backend offline
        }
        persistSession(demoUser, demoToken);
        return demoUser;
      } finally {
        setLoading(false);
      }
    },
    [persistSession]
  );

  const register = useCallback(
    async (payload) => {
      setLoading(true);
      try {
        if (IS_DEMO_AUTH) {
          await new Promise((resolve) => setTimeout(resolve, 650));
          const roleCfg = getRoleConfig(payload.role);
          const demoUser = {
            id: `demo-${Date.now()}`,
            name: payload.name,
            email: payload.email,
            role: roleCfg.id,
            roleLabel: roleCfg.label,
            isDemo: true,
          };
          persistSession(demoUser, null);
          return demoUser;
        }

        const res = await api.register(payload);
        const normalized = {
          ...res.user,
          role: normalizeRole(res.user.role),
          roleLabel: getRoleConfig(res.user.role).label,
          isDemo: false,
        };
        persistSession(normalized, res.token);
        return normalized;
      } finally {
        setLoading(false);
      }
    },
    [persistSession]
  );

  const loginWithGoogle = useCallback(
    async (payload) => {
      setLoading(true);
      try {
        const res = await api.googleLogin(payload);
        const normalized = {
          ...res.user,
          role: normalizeRole(res.user.role),
          roleLabel: getRoleConfig(res.user.role).label,
          isDemo: false,
        };
        persistSession(normalized, res.token);
        return normalized;
      } finally {
        setLoading(false);
      }
    },
    [persistSession]
  );

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_TOKEN_KEY);
    localStorage.removeItem(STORAGE_USER_KEY);
    setToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isDemoAuth: IS_DEMO_AUTH,
        login,
        loginWithGoogle,
        demoLoginAsRole,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
