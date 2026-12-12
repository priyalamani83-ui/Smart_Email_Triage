import React, { useEffect, useState, useMemo } from "react";
import { Menu, Search, Plus, RotateCcw } from "lucide-react";
import Sidebar from "./components/Sidebar";
import EmailInbox from "./components/EmailInbox";
import ActionBoard from "./components/ActionBoard";
import OverviewPage from "./pages/OverviewPage";
import InsightsPage from "./pages/InsightsPage";
import { INITIAL_EMAILS, INITIAL_TICKETS } from "./services/sampleData";
import { api } from "./services/api";

const TAB_TITLES = {
  overview: {
    title: "Operations Command Center",
    subtitle: "Real-time customer email triage, priority scoring & action board",
  },
  inbox: {
    title: "Customer Email Inbox",
    subtitle: "Inspect classified customer emails and convert issues to tickets",
  },
  board: {
    title: "Ticket Action Board",
    subtitle: "Coordinate resolution across Pending, In Progress, and Resolved",
  },
  insights: {
    title: "SLA & Triage Insights",
    subtitle: "Category distribution, priority breakdown, and overdue alerts",
  },
};

const SIMULATED_EMAIL = {
  senderName: "Nikhil Verma",
  senderEmail: "nikhil@zencloud.ai",
  company: "ZenCloud AI",
  subject: "Critical: Webhook signature verification failing after key rotation",
  preview:
    "All incoming triage webhooks started returning 401 Invalid Signature in production...",
  body: `Hi Team,\n\nAll incoming webhook deliveries are failing signature verification (HTTP 401) in our production cluster after the scheduled key rotation.\n\nPlease help regenerate or verify the signing secret immediately.\n\nThanks,\nNikhil Verma\nStaff Engineer, ZenCloud AI`,
  receivedAt: "Just now",
  classification: "Security",
  priority: "Critical",
  confidence: 97,
  suggestedAction: "Verify HMAC signing secret sync and notify customer",
  triaged: false,
  ticketId: null,
  unread: true,
};

export default function App() {
  const [activeTab, setActiveTab] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [emails, setEmails] = useState(INITIAL_EMAILS);
  const [tickets, setTickets] = useState(INITIAL_TICKETS);
  const [searchQuery, setSearchQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [simCount, setSimCount] = useState(0);
  const [apiError, setApiError] = useState("");

  useEffect(() => {
    const loadWorkspace = async () => {
      try {
        const [emailData, ticketData] = await Promise.all([
          api.getEmails(),
          api.getTickets(),
        ]);
        setEmails(emailData);
        setTickets(ticketData);
        setApiError("");
      } catch (error) {
        setApiError(error.message);
      }
    };
    loadWorkspace();
  }, []);

  const counts = useMemo(() => {
    const totalEmails = emails.length;
    const unreadEmails = emails.filter((e) => e.unread).length;
    const criticalEmails = emails.filter((e) => e.priority === "Critical").length;
    const pendingTickets = tickets.filter((t) => t.status === "Pending").length;
    const inProgressTickets = tickets.filter(
      (t) => t.status === "In Progress"
    ).length;
    const overdueTickets = tickets.filter(
      (t) => t.isOverdue && t.status !== "Resolved"
    ).length;

    return {
      totalEmails,
      unreadEmails,
      criticalEmails,
      pendingTickets,
      inProgressTickets,
      overdueTickets,
    };
  }, [emails, tickets]);

  const handleCreateTicket = async (email) => {
    try {
      const newTicket = await api.createTicket(email.id);
      setTickets((prev) => [newTicket, ...prev]);
      setEmails((prev) =>
        prev.map((e) =>
          e.id === email.id
            ? { ...e, triaged: true, ticketId: newTicket.id, unread: false }
            : e
        )
      );
      setApiError("");
    } catch (error) {
      setApiError(error.message);
    }
  };

  const handleUpdateEmailMeta = async (emailId, updates) => {
    try {
      const updatedEmail = await api.updateEmail(emailId, updates);
      setEmails((prev) =>
        prev.map((e) => (e.id === emailId ? updatedEmail : e))
      );
      setApiError("");
    } catch (error) {
      setApiError(error.message);
    }
  };

  const handleMarkRead = async (emailId) => {
    try {
      const updatedEmail = await api.updateEmail(emailId, { unread: false });
      setEmails((prev) =>
        prev.map((e) => (e.id === emailId ? updatedEmail : e))
      );
    } catch (error) {
      setApiError(error.message);
    }
  };

  const handleTicketStatusChange = async (ticketId, newStatus) => {
    try {
      const updatedTicket = await api.updateTicket(ticketId, { status: newStatus });
      setTickets((prev) =>
        prev.map((t) => (t.id === ticketId ? updatedTicket : t))
      );
      setApiError("");
    } catch (error) {
      setApiError(error.message);
    }
  };

  const handleSimulateEmail = async () => {
    try {
      const nextIdx = simCount + 1;
      const newEmail = await api.createEmail({
        senderName: SIMULATED_EMAIL.senderName,
        senderEmail: SIMULATED_EMAIL.senderEmail,
        company: SIMULATED_EMAIL.company,
        subject:
          nextIdx === 1
            ? SIMULATED_EMAIL.subject
            : `${SIMULATED_EMAIL.subject} (#${nextIdx})`,
        preview: SIMULATED_EMAIL.preview,
        body: SIMULATED_EMAIL.body,
      });
      setSimCount(nextIdx);
      setEmails((prev) => [newEmail, ...prev]);
      setApiError("");
    } catch (error) {
      setApiError(error.message);
    }
  };

  const handleResetDemo = async () => {
    try {
      await api.reset();
      const [emailData, ticketData] = await Promise.all([
        api.getEmails(),
        api.getTickets(),
      ]);
      setEmails(emailData);
      setTickets(ticketData);
      setSearchQuery("");
      setPriorityFilter("All");
      setCategoryFilter("All");
      setSimCount(0);
      setApiError("");
    } catch (error) {
      setApiError(error.message);
    }
  };

  const handleKpiClick = (targetTab, cardId) => {
    setActiveTab(targetTab);
    if (cardId === "critical") {
      setPriorityFilter("Critical");
    } else if (cardId === "total") {
      setPriorityFilter("All");
      setCategoryFilter("All");
    }
  };

  const pageHeader = TAB_TITLES[activeTab] || TAB_TITLES.overview;

  return (
    <div className="app-shell">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        counts={counts}
      />

      <div className="main-wrapper">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={20} />
            </button>
            <div>
              <h1 className="page-title">{pageHeader.title}</h1>
              <p className="page-subtitle">{pageHeader.subtitle}</p>
            </div>
          </div>

          <div className="topbar-actions">
            <div className="search-box">
              <Search size={15} />
              <input
                type="text"
                className="search-input"
                placeholder="Search emails, tickets, accounts..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <button
              type="button"
              className="btn btn-primary"
              onClick={handleSimulateEmail}
              title="Simulate a new incoming customer email"
            >
              <Plus size={15} />
              Simulate Email
            </button>

            <button
              type="button"
              className="btn btn-outline"
              onClick={handleResetDemo}
              title="Reset sample data"
              aria-label="Reset sample data"
            >
              <RotateCcw size={15} />
            </button>
          </div>
        </header>

        {apiError && (
          <div
            role="alert"
            style={{
              margin: "12px 20px 0",
              padding: "10px 12px",
              borderRadius: 8,
              background: "#fff1f2",
              color: "#be123c",
              border: "1px solid #fecdd3",
              fontSize: "0.82rem",
            }}
          >
            Backend unavailable: {apiError}. Start it with{" "}
            <code>npm run backend</code>.
          </div>
        )}

        <main className="content-area">
          {activeTab === "overview" && (
            <OverviewPage
              counts={counts}
              emails={emails}
              tickets={tickets}
              searchQuery={searchQuery}
              priorityFilter={priorityFilter}
              onPriorityFilterChange={setPriorityFilter}
              categoryFilter={categoryFilter}
              onCategoryFilterChange={setCategoryFilter}
              onCreateTicket={handleCreateTicket}
              onUpdateEmailMeta={handleUpdateEmailMeta}
              onMarkRead={handleMarkRead}
              onStatusChange={handleTicketStatusChange}
              onNavigate={setActiveTab}
              onKpiClick={handleKpiClick}
            />
          )}

          {activeTab === "inbox" && (
            <EmailInbox
              emails={emails}
              searchQuery={searchQuery}
              priorityFilter={priorityFilter}
              onPriorityFilterChange={setPriorityFilter}
              categoryFilter={categoryFilter}
              onCategoryFilterChange={setCategoryFilter}
              onCreateTicket={handleCreateTicket}
              onUpdateEmailMeta={handleUpdateEmailMeta}
              onMarkRead={handleMarkRead}
            />
          )}

          {activeTab === "board" && (
            <ActionBoard
              tickets={tickets}
              searchQuery={searchQuery}
              onStatusChange={handleTicketStatusChange}
            />
          )}

          {activeTab === "insights" && (
            <InsightsPage
              emails={emails}
              tickets={tickets}
              onNavigate={setActiveTab}
            />
          )}
        </main>
      </div>
    </div>
  );
}
