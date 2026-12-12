import { CheckCircle2, Clock, AlertTriangle, Radio } from "lucide-react";
import { getSlaState } from "../utils/sla";

const PRIORITY_STYLES = {
  Critical:
    "bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70",
  High: "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70",
  Medium:
    "bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800/70",
  Low: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
};

const PRIORITY_DOTS = {
  Critical: "bg-rose-500",
  High: "bg-amber-500",
  Medium: "bg-teal-500",
  Low: "bg-slate-400",
};

const CATEGORY_STYLES = {
  "Technical Issue":
    "bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/70",
  Billing:
    "bg-violet-50 text-violet-800 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800/70",
  Security:
    "bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70",
  "Account Access":
    "bg-cyan-50 text-cyan-800 border-cyan-200 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-800/70",
  "Refund / SLA":
    "bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800/70",
  "Feature Request":
    "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70",
};

const SENTIMENT_STYLES = {
  Urgent:
    "bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800",
  Negative:
    "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
  Neutral:
    "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
  Positive:
    "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
};

export function PriorityBadge({ priority }) {
  const cls = PRIORITY_STYLES[priority] || PRIORITY_STYLES.Low;
  const dot = PRIORITY_DOTS[priority] || PRIORITY_DOTS.Low;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${cls}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden="true" />
      {priority}
    </span>
  );
}

export function ClassificationBadge({ label }) {
  const cls = CATEGORY_STYLES[label] || CATEGORY_STYLES["Technical Issue"];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${cls}`}
    >
      {label}
    </span>
  );
}

export function SentimentBadge({ sentiment = "Neutral" }) {
  const cls = SENTIMENT_STYLES[sentiment] || SENTIMENT_STYLES.Neutral;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${cls}`}
    >
      {sentiment}
    </span>
  );
}

export function SlaTimerBadge({ ticket, nowMs, slaTargets }) {
  const sla = getSlaState(ticket, nowMs, slaTargets);

  const toneMap = {
    on_track:
      "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70",
    at_risk:
      "bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-700",
    breached:
      "bg-rose-50 text-rose-800 border-rose-300 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-700",
    resolved:
      "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
  };

  const Icon =
    sla.state === "resolved"
      ? CheckCircle2
      : sla.state === "breached"
        ? AlertTriangle
        : Clock;

  return (
    <span
      aria-label={`SLA status: ${sla.text}`}
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tabular-nums whitespace-nowrap ${toneMap[sla.state]}`}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{sla.text}</span>
    </span>
  );
}

export function ConnectionIndicator({ status }) {
  const config = {
    live: {
      label: "Live",
      cls: "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
      dot: "bg-emerald-500 animate-live-dot",
    },
    demo: {
      label: "Demo Live",
      cls: "bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800",
      dot: "bg-teal-500 animate-live-dot",
    },
    connecting: {
      label: "Connecting",
      cls: "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
      dot: "bg-amber-500",
    },
    reconnecting: {
      label: "Reconnecting",
      cls: "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
      dot: "bg-amber-500",
    },
    offline: {
      label: "Offline",
      cls: "bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800",
      dot: "bg-rose-500",
    },
  }[status] || {
    label: "Connecting",
    cls: "bg-slate-100 text-slate-700 border-slate-200",
    dot: "bg-slate-400",
  };

  return (
    <span
      role="status"
      aria-live="polite"
      title={`Stream connection: ${config.label}`}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${config.cls}`}
    >
      <span className={`h-2 w-2 rounded-full ${config.dot}`} aria-hidden="true" />
      <Radio className="h-3 w-3" aria-hidden="true" />
      <span>{config.label}</span>
    </span>
  );
}
