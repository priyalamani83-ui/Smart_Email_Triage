import { CLASSIFICATIONS, PRIORITIES } from "./constants";

export function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "??";
  return parts
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

export function formatResponseMinutes(minutes) {
  if (!Number.isFinite(minutes) || minutes <= 0) return "—";
  if (minutes < 60) return `${Math.round(minutes)}m`;
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function formatShortDate(iso) {
  if (!iso) return "Just now";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function buildVolumeSeries(emails = [], tickets = []) {
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const baseline = [11, 14, 9, 17, 15, 21];
  const now = new Date();
  const buckets = [];

  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    buckets.push({
      key,
      day: i === 0 ? "Today" : dayNames[d.getDay()],
      emails: i === 0 ? 0 : (baseline[6 - i - 1] ?? 10),
      resolved: i === 0 ? 0 : Math.max(4, Math.round((baseline[6 - i - 1] ?? 10) * 0.72)),
    });
  }

  emails.forEach((email) => {
    const dayKey = email.createdAt ? String(email.createdAt).slice(0, 10) : null;
    const match = buckets.find((b) => b.key === dayKey) || buckets[buckets.length - 1];
    if (match) {
      match.emails += 1;
    }
  });

  tickets.forEach((ticket) => {
    if (ticket.status !== "Resolved") return;
    const dayKey = ticket.resolvedAt
      ? String(ticket.resolvedAt).slice(0, 10)
      : ticket.createdAt
        ? String(ticket.createdAt).slice(0, 10)
        : null;
    const match = buckets.find((b) => b.key === dayKey) || buckets[buckets.length - 1];
    if (match) {
      match.resolved += 1;
    }
  });

  return buckets;
}

export function buildCategorySplit(emails = []) {
  return CLASSIFICATIONS.map((category) => ({
    name: category,
    shortName: category
      .replace("Technical Issue", "Technical")
      .replace("Account Access", "Access"),
    count: emails.filter((e) => e.classification === category).length,
  }));
}

export function buildPrioritySplit(emails = []) {
  const colors = {
    Critical: "#ef4444",
    High: "#f59e0b",
    Medium: "#14b8a6",
    Low: "#64748b",
  };
  return PRIORITIES.map((priority) => ({
    name: priority,
    value: emails.filter((e) => e.priority === priority).length,
    color: colors[priority],
  }));
}
