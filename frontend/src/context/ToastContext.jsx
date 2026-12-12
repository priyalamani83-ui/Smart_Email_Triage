import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const recentKeysRef = useRef(new Set());

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const addToast = useCallback(
    ({ title, message, tone = "info", actionLabel, onAction, duration, dedupeKey }) => {
      if (dedupeKey && recentKeysRef.current.has(dedupeKey)) {
        return null;
      }
      if (dedupeKey) {
        recentKeysRef.current.add(dedupeKey);
        window.setTimeout(() => recentKeysRef.current.delete(dedupeKey), 15_000);
      }

      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const timeoutMs = duration ?? (tone === "critical" ? 9000 : 4500);

      setToasts((prev) => [
        { id, title, message, tone, actionLabel, onAction },
        ...prev.slice(0, 4),
      ]);

      if (timeoutMs > 0) {
        window.setTimeout(() => {
          setToasts((prev) => prev.filter((item) => item.id !== id));
        }, timeoutMs);
      }

      return id;
    },
    []
  );

  const value = useMemo(
    () => ({ toasts, addToast, dismissToast }),
    [toasts, addToast, dismissToast]
  );

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx;
}
