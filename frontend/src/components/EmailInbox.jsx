import React, { useState, useMemo } from "react";
import { Sparkles, CheckCircle2, PlusCircle, MailOpen } from "lucide-react";
import { CLASSIFICATIONS, PRIORITIES } from "../services/sampleData";
import { ClassificationBadge, PriorityBadge } from "./Badges";

function getInitials(name) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export default function EmailInbox({
  emails,
  searchQuery,
  priorityFilter,
  onPriorityFilterChange,
  categoryFilter,
  onCategoryFilterChange,
  onCreateTicket,
  onUpdateEmailMeta,
  onMarkRead,
  compact = false,
  onViewAll,
}) {
  const filteredEmails = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return emails.filter((email) => {
      const matchesSearch =
        !q ||
        email.subject.toLowerCase().includes(q) ||
        email.senderName.toLowerCase().includes(q) ||
        email.company.toLowerCase().includes(q) ||
        email.classification.toLowerCase().includes(q);
      const matchesPriority =
        priorityFilter === "All" || email.priority === priorityFilter;
      const matchesCategory =
        categoryFilter === "All" || email.classification === categoryFilter;
      return matchesSearch && matchesPriority && matchesCategory;
    });
  }, [emails, searchQuery, priorityFilter, categoryFilter]);

  const [selectedId, setSelectedId] = useState(emails[0]?.id || null);

  const selectedEmail =
    filteredEmails.find((e) => e.id === selectedId) || filteredEmails[0] || null;

  const visibleList = compact ? filteredEmails.slice(0, 5) : filteredEmails;

  return (
    <div className="panel-card">
      <div className="panel-header">
        <div className="panel-title-group">
          <h2 className="panel-title">
            Customer Email Inbox
            <span className="column-count">{filteredEmails.length}</span>
          </h2>
          <p className="panel-subtitle">
            Auto-classified customer emails with priority scoring and instant
            ticket conversion
          </p>
        </div>

        <div className="filter-bar">
          <select
            className="filter-select"
            value={categoryFilter}
            onChange={(e) => onCategoryFilterChange(e.target.value)}
            aria-label="Filter by classification"
          >
            <option value="All">All Classifications</option>
            {CLASSIFICATIONS.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            className="filter-select"
            value={priorityFilter}
            onChange={(e) => onPriorityFilterChange(e.target.value)}
            aria-label="Filter by priority"
          >
            <option value="All">All Priorities</option>
            {PRIORITIES.map((pri) => (
              <option key={pri} value={pri}>
                {pri} Priority
              </option>
            ))}
          </select>

          {compact && onViewAll && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={onViewAll}
            >
              Open Full Inbox
            </button>
          )}
        </div>
      </div>

      {filteredEmails.length === 0 ? (
        <div className="empty-state">
          No emails match your current search or filters.
        </div>
      ) : (
        <div className="inbox-layout">
          <div className="inbox-list">
            {visibleList.map((email) => {
              const isSelected = selectedEmail?.id === email.id;
              return (
                <div
                  key={email.id}
                  role="button"
                  tabIndex={0}
                  className={`email-row ${isSelected ? "selected" : ""}`}
                  onClick={() => {
                    setSelectedId(email.id);
                    if (email.unread) onMarkRead(email.id);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      setSelectedId(email.id);
                      if (email.unread) onMarkRead(email.id);
                    }
                  }}
                >
                  <div className="email-row-top">
                    <div className="sender-block">
                      <div className="sender-avatar">
                        {getInitials(email.senderName)}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div className="sender-name">{email.senderName}</div>
                        <div className="sender-company">{email.company}</div>
                      </div>
                    </div>
                    <span className="email-time">{email.receivedAt}</span>
                  </div>

                  <div className="email-subject">
                    {email.unread && <span className="unread-dot" />}
                    <span>{email.subject}</span>
                  </div>

                  <p className="email-preview">{email.preview}</p>

                  <div className="email-badges">
                    <PriorityBadge priority={email.priority} />
                    <ClassificationBadge label={email.classification} />
                    {email.ticketId && (
                      <span className="ticket-linked-pill">
                        {email.ticketId}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {selectedEmail && (
            <div className="email-detail">
              <div className="email-detail-header">
                <div className="email-badges">
                  <PriorityBadge priority={selectedEmail.priority} />
                  <ClassificationBadge label={selectedEmail.classification} />
                  {selectedEmail.ticketId ? (
                    <span className="ticket-linked-pill">
                      Linked: {selectedEmail.ticketId}
                    </span>
                  ) : (
                    <span className="badge priority-low">Needs Action</span>
                  )}
                </div>

                <h3 className="detail-subject">{selectedEmail.subject}</h3>

                <div className="detail-meta">
                  <span>
                    <strong>From:</strong> {selectedEmail.senderName} (
                    {selectedEmail.senderEmail})
                  </span>
                  <span>
                    <strong>Account:</strong> {selectedEmail.company}
                  </span>
                  <span>
                    <strong>Received:</strong> {selectedEmail.receivedAt}
                  </span>
                </div>
              </div>

              <div className="ai-triage-box">
                <div className="ai-triage-title">
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <Sparkles size={14} /> Smart Triage Suggestion
                  </span>
                  <span>{selectedEmail.confidence}% confidence</span>
                </div>
                <p className="ai-triage-text">
                  {selectedEmail.suggestedAction}
                </p>
              </div>

              <div className="email-body-box">{selectedEmail.body}</div>

              <div className="detail-controls">
                <div className="filter-bar">
                  <select
                    className="filter-select"
                    value={selectedEmail.classification}
                    onChange={(e) =>
                      onUpdateEmailMeta(selectedEmail.id, {
                        classification: e.target.value,
                      })
                    }
                    aria-label="Change email classification"
                  >
                    {CLASSIFICATIONS.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>

                  <select
                    className="filter-select"
                    value={selectedEmail.priority}
                    onChange={(e) =>
                      onUpdateEmailMeta(selectedEmail.id, {
                        priority: e.target.value,
                      })
                    }
                    aria-label="Change email priority"
                  >
                    {PRIORITIES.map((pri) => (
                      <option key={pri} value={pri}>
                        {pri}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedEmail.ticketId ? (
                  <span
                    className="btn btn-outline btn-sm"
                    style={{ color: "#0f766e", borderColor: "#99f6e4" }}
                  >
                    <CheckCircle2 size={15} />
                    Converted to {selectedEmail.ticketId}
                  </span>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => onCreateTicket(selectedEmail)}
                  >
                    <PlusCircle size={15} />
                    Create Action Ticket
                  </button>
                )}
              </div>

              {!selectedEmail.unread && (
                <div
                  style={{
                    fontSize: "0.74rem",
                    color: "#64748b",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <MailOpen size={13} /> Marked as reviewed in demo workspace
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
