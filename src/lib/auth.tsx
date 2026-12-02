import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  createdAt: string;
}

export interface SignupInput {
  fullName: string;
  email: string;
  phone?: string;
  password: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  signup: (input: SignupInput) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  // Kept strictly in React memory as an iframe fallback alongside the HttpOnly cookie
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const buildHeaders = useCallback(
    (authToken?: string | null): Record<string, string> => {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      };
      const effectiveToken = authToken ?? token;
      if (effectiveToken) {
        headers.Authorization = `Bearer ${effectiveToken}`;
      }
      return headers;
    },
    [token]
  );

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', {
        method: 'GET',
        credentials: 'include',
        headers: buildHeaders(),
      });
      if (!res.ok) {
        setUser(null);
        return;
      }
      const data = (await res.json()) as {
        authenticated?: boolean;
        user?: AuthUser | null;
      };
      if (data.authenticated && data.user) {
        setUser(data.user);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [buildHeaders]);

  useEffect(() => {
    void refresh();
    // Run once on mount to restore HttpOnly session cookie if present
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = useCallback(
    async (email: string, password: string): Promise<AuthUser> => {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: buildHeaders(null),
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as {
        user?: AuthUser;
        token?: string;
        error?: string;
      };
      if (!res.ok || !data.user) {
        throw new Error(data.error || 'Unable to sign in with those credentials.');
      }
      setUser(data.user);
      setToken(data.token ?? null);
      return data.user;
    },
    [buildHeaders]
  );

  const signup = useCallback(
    async (input: SignupInput): Promise<AuthUser> => {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        credentials: 'include',
        headers: buildHeaders(null),
        body: JSON.stringify(input),
      });
      const data = (await res.json()) as {
        user?: AuthUser;
        token?: string;
        error?: string;
      };
      if (!res.ok || !data.user) {
        throw new Error(data.error || 'Unable to create your account right now.');
      }
      setUser(data.user);
      setToken(data.token ?? null);
      return data.user;
    },
    [buildHeaders]
  );

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
        headers: buildHeaders(),
      });
    } finally {
      setUser(null);
      setToken(null);
    }
  }, [buildHeaders]);

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
