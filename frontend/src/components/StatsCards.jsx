import { Mail, AlertOctagon, AlertTriangle, Timer } from "lucide-react";
import { formatResponseMinutes } from "../utils/formatters";

export default function StatsCards({
  totalEmails,
  unreadEmails,
  criticalOpen,
  slaBreached,
  avgResponseMinutes,
  onCardClick,
}) {
  const cards = [
    {
      id: "total",
      label: "Total Emails",
      value: totalEmails,
      footerLeft: `${unreadEmails} unread in queue`,
      footerRight: "View Inbox",
      icon: Mail,
      iconTone: "bg-teal-50 text-teal-700 dark:bg-teal-950/70 dark:text-teal-300",
      accentTone: "text-teal-700 dark:text-teal-400",
      targetRoute: "/inbox",
    },
    {
      id: "critical",
      label: "Critical Open",
      value: criticalOpen,
      footerLeft: "Requires immediate triage",
      footerRight: "Inspect Critical",
      icon: AlertOctagon,
      iconTone: "bg-rose-50 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300",
      accentTone:
        criticalOpen > 0
          ? "text-rose-700 dark:text-rose-400"
          : "text-teal-700 dark:text-teal-400",
      targetRoute: "/inbox?priority=Critical",
    },
    {
      id: "breached",
      label: "SLA Breached",
      value: slaBreached,
      footerLeft: "Active breached tickets",
      footerRight: "Open Board",
      icon: AlertTriangle,
      iconTone: "bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300",
      accentTone:
        slaBreached > 0
          ? "text-rose-700 dark:text-rose-400"
          : "text-emerald-700 dark:text-emerald-400",
      targetRoute: "/board?overdue=true",
    },
    {
      id: "avg_response",
      label: "Avg Response Time",
      value: formatResponseMinutes(avgResponseMinutes),
      footerLeft: "Across resolved tickets",
      footerRight: "SLA Settings",
      icon: Timer,
      iconTone: "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300",
      accentTone: "text-indigo-700 dark:text-indigo-400",
      targetRoute: "/settings",
    },
  ];

  return (
    <section
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      aria-label="Key Triage Metrics"
    >
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <button
            key={card.id}
            type="button"
            onClick={() => onCardClick?.(card.targetRoute, card.id)}
            className="group flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wide text-slate-600 uppercase dark:text-slate-400">
                {card.label}
              </span>
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.iconTone}`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
            </div>

            <div className="text-3xl font-extrabold tracking-tight text-slate-900 tabular-nums dark:text-white">
              {card.value}
            </div>

            <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="truncate">{card.footerLeft}</span>
              <span
                className={`shrink-0 whitespace-nowrap font-semibold group-hover:underline ${card.accentTone}`}
              >
                {card.footerRight} →
              </span>
            </div>
          </button>
        );
      })}
    </section>
  );
}
