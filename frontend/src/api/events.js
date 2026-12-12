import { API_BASE_URL } from "./client";

const EVENT_TYPES = [
  "connected",
  "email_created",
  "email_updated",
  "ticket_created",
  "ticket_updated",
  "settings_updated",
  "workspace_reset",
];

/**
 * Subscribes to the backend Server-Sent Events (SSE) stream.
 */
export function subscribeToEventStream({ onEvent, onStatusChange }) {
  if (typeof EventSource === "undefined") {
    onStatusChange?.("offline");
    return () => {};
  }

  onStatusChange?.("connecting");
  // EventSource cannot set Authorization headers; the backend accepts the
  // httpOnly session cookie, so credentials must be included here.
  const source = new EventSource(`${API_BASE_URL}/events`, {
    withCredentials: true,
  });

  source.onopen = () => {
    onStatusChange?.("live");
  };

  source.onerror = () => {
    if (source.readyState === EventSource.CLOSED) {
      onStatusChange?.("offline");
    } else {
      onStatusChange?.("reconnecting");
    }
  };

  const listeners = EVENT_TYPES.map((type) => {
    const handler = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        onEvent?.(type, parsed);
      } catch {
        onEvent?.(type, null);
      }
    };
    source.addEventListener(type, handler);
    return { type, handler };
  });

  return () => {
    listeners.forEach(({ type, handler }) => source.removeEventListener(type, handler));
    source.close();
  };
}
