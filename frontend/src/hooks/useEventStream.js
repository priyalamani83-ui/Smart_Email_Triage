import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { subscribeToEventStream } from "../api/events";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export function useEventStream(onInspectEmail) {
  const { isAuthenticated, isDemoMode } = useAuth();
  const { addToast } = useToast();
  const queryClient = useQueryClient();

  const [status, setStatus] = useState(() =>
    isDemoMode ? "demo" : "connecting"
  );
  const [lastEventAt, setLastEventAt] = useState(null);

  const seenCriticalRef = useRef(new Set());
  const inspectRef = useRef(onInspectEmail);

  useEffect(() => {
    inspectRef.current = onInspectEmail;
  }, [onInspectEmail]);

  useEffect(() => {
    if (!isAuthenticated) {
      return undefined;
    }

    if (isDemoMode) {
      return undefined;
    }

    const unsubscribe = subscribeToEventStream({
      onStatusChange: setStatus,
      onEvent: (eventType, envelope) => {
        const payload = envelope?.payload ?? envelope;
        setLastEventAt(new Date().toISOString());

        if (eventType === "connected") {
          setStatus("live");
          return;
        }

        if (eventType === "email_created" && payload?.id) {
          queryClient.setQueryData(["emails"], (old = []) => {
            if (old.some((item) => item.id === payload.id)) return old;
            return [payload, ...old];
          });

          if (
            payload.priority === "Critical" &&
            !seenCriticalRef.current.has(payload.id)
          ) {
            seenCriticalRef.current.add(payload.id);
            addToast({
              title: `Critical Email: ${payload.company}`,
              message: payload.subject,
              tone: "critical",
              dedupeKey: `critical-${payload.id}`,
              actionLabel: "Inspect",
              onAction: () => inspectRef.current?.(payload),
            });
          }
          return;
        }

        if (eventType === "email_updated" && payload?.id) {
          queryClient.setQueryData(["emails"], (old = []) =>
            old.map((item) => (item.id === payload.id ? payload : item))
          );
          return;
        }

        if (eventType === "ticket_created" && payload?.id) {
          queryClient.setQueryData(["tickets"], (old = []) => {
            if (old.some((item) => item.id === payload.id)) return old;
            return [payload, ...old];
          });
          if (payload.emailId) {
            queryClient.setQueryData(["emails"], (old = []) =>
              old.map((item) =>
                item.id === payload.emailId
                  ? { ...item, triaged: true, ticketId: payload.id, unread: false }
                  : item
              )
            );
          }
          return;
        }

        if (eventType === "ticket_updated" && payload?.id) {
          queryClient.setQueryData(["tickets"], (old = []) =>
            old.map((item) => (item.id === payload.id ? payload : item))
          );
          return;
        }

        if (eventType === "settings_updated" && payload) {
          queryClient.setQueryData(["settings"], payload);
          return;
        }

        if (eventType === "workspace_reset") {
          queryClient.invalidateQueries({ queryKey: ["emails"] });
          queryClient.invalidateQueries({ queryKey: ["tickets"] });
        }
      },
    });

    return unsubscribe;
  }, [isAuthenticated, isDemoMode, queryClient, addToast]);

  return {
    connectionStatus: isDemoMode ? "demo" : status,
    lastEventAt,
  };
}
