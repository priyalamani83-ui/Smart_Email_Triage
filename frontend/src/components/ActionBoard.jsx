import React, { useState, useMemo } from "react";
import { AlertCircle, Clock, CheckCircle2 } from "lucide-react";
import { TICKET_STATUSES, PRIORITIES } from "../services/sampleData";
import { ClassificationBadge, PriorityBadge } from "./Badges";

export default function ActionBoard({
  tickets,
  searchQuery,
  onStatusChange,
  compact = false,
  onViewAll,
}) {
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [onlyOverdue, setOnlyOverdue] = useState(false);

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tickets.filter((ticket) => {
      const matchesSearch =
        !q ||
        ticket.id.toLowerCase().includes(q) ||
        ticket.title.toLowerCase().includes(q) ||
        ticket.customer.toLowerCase().includes(q) ||
        ticket.assignee.toLowerCase().includes(q);
      const matchesPriority =
        priorityFilter === "All" || ticket.priority === priorityFilter;
      const matchesOverdue = !onlyOverdue || ticket.isOverdue;
      return matchesSearch && matchesPriority && matchesOverdue;
    });
  }, [tickets, searchQuery, priorityFilter, onlyOverdue]);

  const columnsToShow = compact
    ? ["Pending", "In Progress"]
    : TICKET_STATUSES;

  return (
    <div className="panel-card">
      <div className="panel-header">
        <div className="panel-title-group">
          <h2 className="panel-title">
            Ticket Action Board
            <span className="column-count">{filteredTickets.length}</span>
          </h2>
          <p className="panel-subtitle">
            Track triaged customer issues from intake to resolution with SLA
            alerts
          </p>
        </div>

        <div className="filter-bar">
          <select
            className="filter-select"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label="Filter tickets by priority"
          >
            <option value="All">All Priorities</option>
            {PRIORITIES.map((pri) => (
              <option key={pri} value={pri}>
                {pri}
              </option>
            ))}
          </select>

          <button
            type="button"
            className={`btn btn-sm ${
              onlyOverdue ? "btn-primary" : "btn-outline"
            }`}
            onClick={() => setOnlyOverdue((prev) => !prev)}
          >
            <AlertCircle size={14} />
            Overdue Only
          </button>

          {compact && onViewAll && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={onViewAll}
            >
              Full Action Board
            </button>
          )}
        </div>
      </div>

      <div className={`board-columns ${compact ? "compact" : ""}`}>
        {columnsToShow.map((status) => {
          const columnTickets = filteredTickets.filter(
            (t) => t.status === status
          );

          return (
            <div key={status} className="board-column">
              <div className="board-column-header">
                <span className="column-title">{status}</span>
                <span className="column-count">{columnTickets.length}</span>
              </div>

              {columnTickets.length === 0 ? (
                <div className="empty-state" style={{ padding: "20px 8px" }}>
                  No tickets in {status}
                </div>
              ) : (
                columnTickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className={`ticket-card ${
                      ticket.isOverdue && ticket.status !== "Resolved"
                        ? "overdue"
                        : ""
                    }`}
                  >
                    <div className="ticket-top">
                      <span className="ticket-id">{ticket.id}</span>
                      <span
                        className={`sla-pill ${
                          ticket.isOverdue && ticket.status !== "Resolved"
                            ? "overdue"
                            : "ok"
                        }`}
                      >
                        {ticket.status === "Resolved" ? (
                          <CheckCircle2 size={11} />
                        ) : (
                          <Clock size={11} />
                        )}
                        {ticket.status === "Resolved"
                          ? "Completed"
                          : ticket.slaLabel}
                      </span>
                    </div>

                    <div className="ticket-title">{ticket.title}</div>
                    <div className="ticket-customer">{ticket.customer}</div>

                    <div className="email-badges">
                      <PriorityBadge priority={ticket.priority} />
                      <ClassificationBadge label={ticket.classification} />
                    </div>

                    <div className="ticket-footer">
                      <span className="assignee-chip">{ticket.assignee}</span>
                      <select
                        className="status-select"
                        value={ticket.status}
                        onChange={(e) =>
                          onStatusChange(ticket.id, e.target.value)
                        }
                        aria-label={`Change status for ${ticket.id}`}
                      >
                        {TICKET_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
