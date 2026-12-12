import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { authApi } from "../api/auth";
import { AUTH_TOKEN_KEY, DEMO_MODE_KEY } from "../api/client";
import {
  createDemoEmails,
  createDemoTickets,
  DEMO_SETTINGS,
} from "../utils/demoData";

const AuthContext = createContext(null);

const DEMO_USER = {
  id: "demo-visitor",
  name: "Priya Lamani (Demo)",
  email: "demo@triageops.io",
  role: "Demo Triage Lead",
  avatar: "PL",
};

function decodeJwtUser(token) {
  try {
    const [, payload] = token.split(".");
    if (!payload) return null;
    const json = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
    if (json.exp && json.exp * 1000 < Date.now()) return null;
    return {
      id: json.sub || "usr-1",
      name: json.name || "Triage Operator",
      email: json.email || "admin@triageops.io",
      role: json.role || "Triage Analyst",
      avatar: json.avatar || "TO",
    };
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();

  const [isDemoMode, setIsDemoMode] = useState(
    () => localStorage.getItem(DEMO_MODE_KEY) === "true"
  );
  const [token, setToken] = useState(() => localStorage.getItem(AUTH_TOKEN_KEY));
  const [user, setUser] = useState(() => {
    if (localStorage.getItem(DEMO_MODE_KEY) === "true") return DEMO_USER;
    const stored = localStorage.getItem(AUTH_TOKEN_KEY);
    return stored ? decodeJwtUser(stored) : null;
  });
  const [isVerifying, setIsVerifying] = useState(false);

  useEffect(() => {
    if (!token || isDemoMode) return;
    let active = true;
    authApi
      .me()
      .then((res) => {
        if (active && res?.user) setUser(res.user);
      })
      .catch((err) => {
        if (active && err?.status === 401) {
          localStorage.removeItem(AUTH_TOKEN_KEY);
          setToken(null);
          setUser(null);
        }
      });
    return () => {
      active = false;
    };
  }, [token, isDemoMode]);

  const login = useCallback(
    async ({ email, password }) => {
      setIsVerifying(true);
      try {
        const res = await authApi.login({ email, password });
        localStorage.removeItem(DEMO_MODE_KEY);
        localStorage.setItem(AUTH_TOKEN_KEY, res.access_token);
        setIsDemoMode(false);
        setToken(res.access_token);
        setUser(res.user);
        queryClient.clear();
        return res.user;
      } finally {
        setIsVerifying(false);
      }
    },
    [queryClient]
  );

  const enterDemoMode = useCallback(() => {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.setItem(DEMO_MODE_KEY, "true");
    setToken(null);
    setIsDemoMode(true);
    setUser(DEMO_USER);
    queryClient.setQueryData(["emails"], createDemoEmails());
    queryClient.setQueryData(["tickets"], createDemoTickets());
    queryClient.setQueryData(["settings"], DEMO_SETTINGS);
  }, [queryClient]);

  const logout = useCallback(() => {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(DEMO_MODE_KEY);
    setToken(null);
    setIsDemoMode(false);
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  const value = useMemo(
    () => ({
      user,
      token,
      isDemoMode,
      isVerifying,
      isAuthenticated: Boolean(user && (token || isDemoMode)),
      login,
      enterDemoMode,
      logout,
    }),
    [user, token, isDemoMode, isVerifying, login, enterDemoMode, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
