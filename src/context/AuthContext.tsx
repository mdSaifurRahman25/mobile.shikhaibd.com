import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  api,
  clearAuthToken,
  getAuthToken,
  saveAuthToken,
} from "../services/api";
import type {
  AuthUser,
  LoginPayload,
  RegisterPayload,
} from "../types/auth.types";

interface MobileAuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  login: (payload: LoginPayload) => Promise<AuthUser>;
  register: (payload: RegisterPayload) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<AuthUser | null>;
}

const MobileAuthContext = createContext<MobileAuthContextValue | undefined>(
  undefined
);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async (): Promise<AuthUser | null> => {
    try {
      const token = await getAuthToken();
      if (!token) {
        setUser(null);
        return null;
      }
      const res = await api.get<{ user: AuthUser }>("/auth/me");
      const currentUser = res.data.data?.user ?? null;
      setUser(currentUser);
      return currentUser;
    } catch {
      await clearAuthToken();
      setUser(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (payload: LoginPayload): Promise<AuthUser> => {
    const res = await api.post<{ user: AuthUser; token: string }>(
      "/auth/login",
      payload
    );
    const authData = res.data.data;
    if (!authData?.user || !authData?.token) {
      throw new Error("Invalid login response");
    }
    await saveAuthToken(authData.token);
    setUser(authData.user);
    return authData.user;
  }, []);

  const register = useCallback(
    async (payload: RegisterPayload): Promise<AuthUser> => {
      const res = await api.post<{ user: AuthUser; token: string }>(
        "/auth/register",
        payload
      );
      const authData = res.data.data;
      if (!authData?.user || !authData?.token) {
        throw new Error("Invalid registration response");
      }
      await saveAuthToken(authData.token);
      setUser(authData.user);
      return authData.user;
    },
    []
  );

  const logout = useCallback(async (): Promise<void> => {
    try {
      await api.post("/auth/logout");
    } finally {
      await clearAuthToken();
      setUser(null);
    }
  }, []);

  const value = useMemo<MobileAuthContextValue>(
    () => ({ user, isLoading, login, register, logout, refreshUser }),
    [user, isLoading, login, register, logout, refreshUser]
  );

  return (
    <MobileAuthContext.Provider value={value}>
      {children}
    </MobileAuthContext.Provider>
  );
}

export const useAuth = (): MobileAuthContextValue => {
  const ctx = useContext(MobileAuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return ctx;
};
