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
import type { AuthUser, LoginPayload } from "../types/auth.types";

const ALLOWED_MANAGER_ROLES = new Set([
  "instructor",
  "admin",
  "moderator",
  "support",
]);

interface MobileAuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  login: (payload: LoginPayload) => Promise<AuthUser>;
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
      if (!currentUser || !ALLOWED_MANAGER_ROLES.has(currentUser.role)) {
        await clearAuthToken();
        setUser(null);
        return null;
      }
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
      {
        email: payload.email.trim().toLowerCase(),
        password: payload.password,
        ...(payload.academySlug?.trim()
          ? { academySlug: payload.academySlug.trim().toLowerCase() }
          : {}),
      }
    );
    const authData = res.data.data;
    if (!authData?.user || !authData?.token) {
      throw new Error("Invalid login response");
    }

    // Strict isolation: Students must NOT log in to the ShikhaiBD Owner Manager App
    if (!ALLOWED_MANAGER_ROLES.has(authData.user.role)) {
      await clearAuthToken();
      throw new Error(
        "This app is exclusively for Academy Owners & Staff. Students should sign in via their academy's own web portal or Academy App."
      );
    }

    await saveAuthToken(authData.token);
    setUser(authData.user);
    return authData.user;
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    try {
      await api.post("/auth/logout");
    } catch {
      // Clear local session regardless
    } finally {
      await clearAuthToken();
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({ user, isLoading, login, logout, refreshUser }),
    [user, isLoading, login, logout, refreshUser]
  );

  return (
    <MobileAuthContext.Provider value={value}>
      {children}
    </MobileAuthContext.Provider>
  );
}

export function useAuth(): MobileAuthContextValue {
  const ctx = useContext(MobileAuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
