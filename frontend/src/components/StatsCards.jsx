import React from "react";
import { Mail, AlertOctagon, Clock, AlertTriangle } from "lucide-react";

export default function StatsCards({ counts, onCardClick }) {
  const cards = [
    {
      id: "total",
      label: "Total Emails",
      value: counts.totalEmails,
      footerLeft: `${counts.unreadEmails} unread in queue`,
      footerRight: "View Inbox →",
      tone: "teal",
      icon: Mail,
      targetTab: "inbox",
    },
    {
      id: "critical",
      label: "Critical Emails",
      value: counts.criticalEmails,
      footerLeft: "Immediate SLA attention",
      footerRight: "Inspect Critical →",
      tone: "red",
      icon: AlertOctagon,
      targetTab: "inbox",
      highlightDanger: counts.criticalEmails > 0,
    },
    {
      id: "pending",
      label: "Pending Tickets",
      value: counts.pendingTickets,
      footerLeft: `${counts.inProgressTickets} currently in progress`,
      footerRight: "Open Board →",
      tone: "amber",
      icon: Clock,
      targetTab: "board",
    },
    {
      id: "overdue",
      label: "Overdue Tickets",
      value: counts.overdueTickets,
      footerLeft: "SLA response breached",
      footerRight: "Resolve Now →",
      tone: "rose",
      icon: AlertTriangle,
      targetTab: "board",
      highlightDanger: counts.overdueTickets > 0,
    },
  ];

  return (
    <section className="kpi-grid" aria-label="Key Triage Metrics">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <button
            key={card.id}
            type="button"
            className="kpi-card"
            onClick={() => onCardClick(card.targetTab, card.id)}
          >
            <div className="kpi-header">
              <span className="kpi-label">{card.label}</span>
              <div className={`kpi-icon-wrap ${card.tone}`}>
                <Icon size={20} />
              </div>
            </div>
            <div className="kpi-value">{card.value}</div>
            <div className="kpi-footer">
              <span>{card.footerLeft}</span>
              <span
                className={`kpi-highlight ${
                  card.highlightDanger ? "danger" : ""
                }`}
              >
                {card.footerRight}
              </span>
            </div>
          </button>
        );
      })}
    </section>
  );
}
