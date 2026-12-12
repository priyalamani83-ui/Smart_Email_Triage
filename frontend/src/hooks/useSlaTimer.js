import { useEffect, useState } from "react";

/**
 * Returns the current timestamp in ms, ticking once per second for live SLA countdowns.
 */
export function useSlaTimer(intervalMs = 1000) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);

  return nowMs;
}
