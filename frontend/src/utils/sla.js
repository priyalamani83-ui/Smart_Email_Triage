import { DEFAULT_SLA_TARGETS } from "./constants";

export function formatDuration(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const days = Math.floor(safe / 86400);
  const hours = Math.floor((safe % 86400) / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;

  if (days > 0) {
    return `${days}d ${hours}h ${String(minutes).padStart(2, "0")}m`;
  }
  if (hours > 0) {
    return `${hours}h ${String(minutes).padStart(2, "0")}m ${String(seconds).padStart(2, "0")}s`;
  }
  return `${minutes}m ${String(seconds).padStart(2, "0")}s`;
}

/**
 * Computes live SLA state (green on_track, amber at_risk, red breached) using current timestamp.
 */
export function getSlaState(
  ticket,
  nowMs = Date.now(),
  slaTargets = DEFAULT_SLA_TARGETS
) {
  if (!ticket) {
    return {
      state: "on_track",
      text: "On track",
      remainingSeconds: 0,
    };
  }

  if (ticket.status === "Resolved") {
    return {
      state: "resolved",
      text: "Completed",
      remainingSeconds: 0,
    };
  }

  const targetMinutes = slaTargets?.[ticket.priority] ?? 120;
  const targetSeconds = targetMinutes * 60;

  let dueMs = null;
  if (ticket.slaDueAt) {
    const parsed = Date.parse(ticket.slaDueAt);
    if (!Number.isNaN(parsed)) {
      dueMs = parsed;
    }
  }

  if (dueMs === null && ticket.createdAt) {
    const createdParsed = Date.parse(ticket.createdAt);
    if (!Number.isNaN(createdParsed)) {
      dueMs = createdParsed + targetSeconds * 1000;
    }
  }

  if (dueMs === null) {
    return {
      state: ticket.isOverdue ? "breached" : "on_track",
      text: ticket.slaLabel || (ticket.isOverdue ? "Breached" : "On track"),
      remainingSeconds: ticket.isOverdue ? -600 : 1800,
    };
  }

  const remainingSeconds = Math.floor((dueMs - nowMs) / 1000);
  const atRiskThreshold = Math.min(Math.max(600, Math.round(targetSeconds * 0.3)), 1800);

  if (remainingSeconds <= 0) {
    return {
      state: "breached",
      text: `Breached ${formatDuration(Math.abs(remainingSeconds))}`,
      remainingSeconds,
    };
  }

  if (remainingSeconds <= atRiskThreshold) {
    return {
      state: "at_risk",
      text: `${formatDuration(remainingSeconds)} left`,
      remainingSeconds,
    };
  }

  return {
    state: "on_track",
    text: `${formatDuration(remainingSeconds)} left`,
    remainingSeconds,
  };
}
