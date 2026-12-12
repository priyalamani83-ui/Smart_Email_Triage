import React from "react";
import { CLASSIFICATIONS, PRIORITIES } from "../services/sampleData";
import { ClassificationBadge, PriorityBadge } from "../components/Badges";

export default function InsightsPage({ emails, tickets, onNavigate }) {
  const totalEmails = emails.length || 1;

  const categoryCounts = CLASSIFICATIONS.map((cat) => {
    const count = emails.filter((e) => e.classification === cat).length;
    return {
      label: cat,
      count,
      percent: Math.round((count / totalEmails) * 100),
    };
  });

  const priorityCounts = PRIORITIES.map((pri) => {
    const count = emails.filter((e) => e.priority === pri).length;
    return {
      label: pri,
      count,
      percent: Math.round((count / totalEmails) * 100),
    };
  });

  const overdueTickets = tickets.filter(
    (t) => t.isOverdue && t.status !== "Resolved"
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div className="insights-grid">
        <div className="panel-card">
          <div className="panel-header">
            <div className="panel-title-group">
              <h2 className="panel-title">Email Classification Distribution</h2>
              <p className="panel-subtitle">
                Breakdown of incoming messages by detected category
              </p>
            </div>
          </div>
          <div className="metric-bar-list">
            {categoryCounts.map((item) => (
              <div key={item.label} className="metric-bar-row">
                <div className="metric-bar-label">
                  <ClassificationBadge label={item.label} />
                  <span>
                    {item.count} ({item.percent}%)
                  </span>
                </div>
                <div className="metric-track">
                  <div
                    className="metric-fill"
                    style={{ width: `${item.percent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="panel-card">
          <div className="panel-header">
            <div className="panel-title-group">
              <h2 className="panel-title">Priority Severity Breakdown</h2>
              <p className="panel-subtitle">
                Volume of customer emails grouped by urgency level
              </p>
            </div>
          </div>
          <div className="metric-bar-list">
            {priorityCounts.map((item) => (
              <div key={item.label} className="metric-bar-row">
                <div className="metric-bar-label">
                  <PriorityBadge priority={item.label} />
                  <span>
                    {item.count} ({item.percent}%)
                  </span>
                </div>
                <div className="metric-track">
                  <div
                    className="metric-fill"
                    style={{
                      width: `${item.percent}%`,
                      backgroundColor:
                        item.label === "Critical"
                          ? "#dc2626"
                          : item.label === "High"
                          ? "#d97706"
                          : "#0d9488",
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="panel-card">
        <div className="panel-header">
          <div className="panel-title-group">
            <h2 className="panel-title">
              Overdue SLA Watchlist
              <span className="column-count">{overdueTickets.length}</span>
            </h2>
            <p className="panel-subtitle">
              Action board tickets requiring immediate escalation
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => onNavigate("board")}
          >
            Go to Action Board
          </button>
        </div>

        {overdueTickets.length === 0 ? (
          <div className="empty-state">
            All SLA targets are currently on track. Zero overdue tickets!
          </div>
        ) : (
          <div className="metric-bar-list">
            {overdueTickets.map((ticket) => (
              <div
                key={ticket.id}
                className="ticket-card overdue"
                style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}
              >
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span className="ticket-id">{ticket.id}</span>
                    <PriorityBadge priority={ticket.priority} />
                    <ClassificationBadge label={ticket.classification} />
                  </div>
                  <div className="ticket-title">{ticket.title}</div>
                  <div className="ticket-customer">
                    {ticket.customer} · Assignee: {ticket.assignee}
                  </div>
                </div>
                <span className="sla-pill overdue">{ticket.slaLabel}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
