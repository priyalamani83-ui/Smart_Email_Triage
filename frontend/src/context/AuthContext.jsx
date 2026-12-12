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
import {
  DEMO_MODE_KEY,
  USER_STORAGE_KEYS,
  purgeLegacyToken,
} from "../api/client";
import { createDemoEmails, createDemoTickets, DEMO_SETTINGS } from "../utils/demoData";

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
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    const bytes = Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
    const json = JSON.parse(new TextDecoder().decode(bytes));
    if (json.exp && json.exp * 1000 < Date.now()) return null;
    return {
      id: json.sub || "usr-1",
      name: json.name || "Triage Operator",
      email: json.email || "admin@triageops.io",
      role: json.role || "Triage Analyst",
      avatar: json.avatar || "TO",
      isAdmin: Boolean(json.is_admin),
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
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(() => {
    if (localStorage.getItem(DEMO_MODE_KEY) === "true") return DEMO_USER;
    // Legacy builds stored the JWT in localStorage; migrate any surviving
    // token into state once (it is not read again afterwards).
    const stored = localStorage.getItem("triage_jwt_token");
    return stored ? decodeJwtUser(stored) : null;
  });
  const [isVerifying, setIsVerifying] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(() => {
    if (localStorage.getItem(DEMO_MODE_KEY) === "true") return false;
    // A surviving legacy token means we already have a user from decode;
    // no cookie to verify until the next real sign-in.
    return !localStorage.getItem("triage_jwt_token");
  });

  // The httpOnly session cookie is the source of truth after first paint:
  // verify it against /me, and only then mark the user authenticated.
  useEffect(() => {
    if (isDemoMode) return undefined;
    let active = true;
    authApi
      .me()
      .then((res) => {
        if (active && res?.user) {
          setUser(res.user);
          setToken("cookie-session");
        }
      })
      .catch((err) => {
        if (active && err?.status === 401) {
          purgeLegacyToken();
          setToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setIsCheckingSession(false);
      });
    return () => {
      active = false;
    };
  }, [isDemoMode]);

  const login = useCallback(
    async ({ email, password }) => {
      setIsVerifying(true);
      try {
        // The backend sets an httpOnly cookie; the token itself is never
        // persisted in JS-readable storage any more.
        const res = await authApi.login({ email, password });
        purgeLegacyToken();
        localStorage.removeItem(DEMO_MODE_KEY);
        setIsDemoMode(false);
        setToken("cookie-session");
        setUser(res.user);
        setIsCheckingSession(false);
        queryClient.clear();
        return res.user;
      } finally {
        setIsVerifying(false);
      }
    },
    [queryClient]
  );

  const enterDemoMode = useCallback(() => {
    purgeLegacyToken();
    localStorage.setItem(DEMO_MODE_KEY, "true");
    setToken(null);
    setIsDemoMode(true);
    setUser(DEMO_USER);
    queryClient.setQueryData(["emails"], createDemoEmails());
    queryClient.setQueryData(["tickets"], createDemoTickets());
    queryClient.setQueryData(["settings"], DEMO_SETTINGS);
  }, [queryClient]);

  const logout = useCallback(() => {
    // Drop per-user browser state so the next operator on this machine does
    // not inherit saved filters / demo settings / theme.
    USER_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
    purgeLegacyToken();
    setToken(null);
    setIsDemoMode(false);
    setUser(null);
    queryClient.clear();
    // Best effort: clear the httpOnly cookie server-side too.
    if (!isDemoMode) {
      authApi.logout().catch(() => {});
    }
  }, [queryClient, isDemoMode]);

  const value = useMemo(
    () => ({
      user,
      token,
      isDemoMode,
      isVerifying,
      isCheckingSession,
      isAuthenticated: Boolean(user && (token || isDemoMode)),
      login,
      enterDemoMode,
      logout,
    }),
    [
      user,
      token,
      isDemoMode,
      isVerifying,
      isCheckingSession,
      login,
      enterDemoMode,
      logout,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
