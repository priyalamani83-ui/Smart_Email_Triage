import React from "react";
import {
  LayoutDashboard,
  Inbox,
  Kanban,
  BarChart3,
  Zap,
  X,
} from "lucide-react";

const NAV_ITEMS = [
  { id: "overview", label: "Dashboard Overview", icon: LayoutDashboard },
  { id: "inbox", label: "Customer Inbox", icon: Inbox },
  { id: "board", label: "Ticket Action Board", icon: Kanban },
  { id: "insights", label: "SLA & Triage Insights", icon: BarChart3 },
];

export default function Sidebar({
  activeTab,
  onSelectTab,
  isOpen,
  onClose,
  counts,
}) {
  return (
    <>
      <div
        className={`sidebar-backdrop ${isOpen ? "open" : ""}`}
        onClick={onClose}
      />

      <aside className={`sidebar ${isOpen ? "open" : ""}`}>
        <div>
          <div className="sidebar-brand">
            <div className="brand-icon">
              <Zap size={20} />
            </div>
            <div style={{ flex: 1 }}>
              <div className="brand-title">Smart Email Triage</div>
              <div className="brand-subtitle">Action Board System</div>
            </div>
            <button
              type="button"
              className="sidebar-close-btn"
              onClick={onClose}
              aria-label="Close navigation menu"
            >
              <X size={20} />
            </button>
          </div>

          <div className="nav-section-label">Workspace</div>
          <nav className="nav-list">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;

              let badge = null;
              if (item.id === "inbox") {
                badge = (
                  <span className="nav-badge critical">
                    {counts.criticalEmails} Critical
                  </span>
                );
              } else if (item.id === "board") {
                badge = (
                  <span className="nav-badge teal">
                    {counts.pendingTickets} Open
                  </span>
                );
              }

              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-item ${isActive ? "active" : ""}`}
                  onClick={() => {
                    onSelectTab(item.id);
                    onClose();
                  }}
                >
                  <span className="nav-item-left">
                    <Icon size={18} className="nav-icon" />
                    <span>{item.label}</span>
                  </span>
                  {badge}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="demo-pill-card">
            <div className="demo-pill-header">
              <span className="status-dot-live" />
              <span>Hackathon Demo Mode</span>
            </div>
            <p className="demo-pill-desc">
              Running with curated sample customer emails &amp; live interactive
              triage state.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
