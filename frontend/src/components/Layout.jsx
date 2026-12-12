import { useCallback, useMemo, useRef, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Keyboard,
  Menu,
  Moon,
  Plus,
  RotateCcw,
  Search,
  Sun,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useSettings } from "../context/SettingsContext";
import { useTheme } from "../context/ThemeContext";
import {
  useCreateSimulatedEmail,
  useEmailFeedback,
  useEmails,
  useResetWorkspace,
  useRetriageEmail,
  useSaveEmailReply,
  useSnoozeEmail,
  useUpdateEmail,
} from "../hooks/useEmails";
import { useEventStream } from "../hooks/useEventStream";
import { useKeyboardShortcuts } from "../hooks/useKeyboardShortcuts";
import { useSlaTimer } from "../hooks/useSlaTimer";
import {
  useCreateTicketFromEmail,
  useTickets,
  useUpdateTicket,
} from "../hooks/useTickets";
import { getSlaState } from "../utils/sla";
import { ConnectionIndicator } from "./Badges";
import EmailDetailDrawer from "./EmailDetailDrawer";
import ShortcutsModal from "./ShortcutsModal";
import Sidebar from "./Sidebar";
import ToastContainer from "./ToastContainer";

const ROUTE_META = {
  "/": {
    title: "Operations Command Center",
    subtitle: "Real-time AI email triage, SLA monitoring & analytics",
  },
  "/inbox": {
    title: "Customer Email Inbox",
    subtitle: "Filter, search, inspect AI summaries & reply drafts",
  },
  "/board": {
    title: "Ticket Action Board",
    subtitle: "Drag-and-drop Kanban & table view with live 1s SLA timers",
  },
  "/settings": {
    title: "Workspace Settings",
    subtitle: "Gmail integration, SLA targets & appearance",
  },
};

export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const searchInputRef = useRef(null);

  const { isDemoMode, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { slaTargets } = useSettings();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [drawerEmailId, setDrawerEmailId] = useState(null);
  const [simIndex, setSimIndex] = useState(0);

  const emailsQuery = useEmails();
  const ticketsQuery = useTickets();
  const nowMs = useSlaTimer(1000);

  const emails = useMemo(() => emailsQuery.data ?? [], [emailsQuery.data]);
  const tickets = useMemo(() => ticketsQuery.data ?? [], [ticketsQuery.data]);

  const openEmailDrawer = useCallback((emailOrId) => {
    const id = typeof emailOrId === "string" ? emailOrId : emailOrId?.id;
    if (id) setDrawerEmailId(id);
  }, []);

  const { connectionStatus } = useEventStream(openEmailDrawer);

  const createSimulated = useCreateSimulatedEmail(openEmailDrawer);
  const updateEmail = useUpdateEmail();
  const retriageEmail = useRetriageEmail();
  const submitFeedback = useEmailFeedback();
  const saveReply = useSaveEmailReply();
  const snoozeEmail = useSnoozeEmail();
  const resetWorkspace = useResetWorkspace();
  const createTicket = useCreateTicketFromEmail();
  const updateTicket = useUpdateTicket();

  useKeyboardShortcuts({
    onFocusSearch: () => searchInputRef.current?.focus(),
    onToggleTheme: toggleTheme,
    onOpenShortcuts: () => setShortcutsOpen((prev) => !prev),
    onEscape: () => {
      if (shortcutsOpen) setShortcutsOpen(false);
      else if (drawerEmailId) setDrawerEmailId(null);
    },
    onNavigate: (path) => navigate(path),
  });

  const counts = useMemo(() => {
    const totalEmails = emails.length;
    const unreadEmails = emails.filter((e) => e.unread).length;
    const criticalOpen =
      emails.filter((e) => e.priority === "Critical" && !e.triaged).length +
      tickets.filter(
        (t) => t.priority === "Critical" && t.status !== "Resolved"
      ).length;
    const openTickets = tickets.filter((t) => t.status !== "Resolved").length;
    const slaBreached = tickets.filter(
      (t) => getSlaState(t, nowMs, slaTargets).state === "breached"
    ).length;

    const resolvedDurations = tickets
      .filter((t) => t.resolvedAt && t.createdAt)
      .map((t) =>
        Math.max(1, Math.round((Date.parse(t.resolvedAt) - Date.parse(t.createdAt)) / 60000))
      );
    const avgResponseMinutes =
      resolvedDurations.length > 0
        ? Math.round(
            resolvedDurations.reduce((acc, v) => acc + v, 0) /
              resolvedDurations.length
          )
        : 24;

    return {
      totalEmails,
      unreadEmails,
      criticalOpen,
      openTickets,
      slaBreached,
      avgResponseMinutes,
    };
  }, [emails, tickets, nowMs, slaTargets]);

  const drawerEmail = useMemo(
    () => emails.find((e) => e.id === drawerEmailId) || null,
    [emails, drawerEmailId]
  );

  const drawerTicket = useMemo(() => {
    if (!drawerEmail) return null;
    return (
      tickets.find(
        (t) => t.id === drawerEmail.ticketId || t.emailId === drawerEmail.id
      ) || null
    );
  }, [drawerEmail, tickets]);

  const handleAssignTicket = async (email, linkedTicket, assignee) => {
    if (linkedTicket) {
      await updateTicket.mutateAsync({
        ticketId: linkedTicket.id,
        updates: { assignee },
      });
    } else {
      const created = await createTicket.mutateAsync(email);
      if (created?.id) {
        await updateTicket.mutateAsync({
          ticketId: created.id,
          updates: { assignee },
        });
      }
    }
  };

  const handleResolveTicket = async (email, linkedTicket) => {
    if (linkedTicket) {
      await updateTicket.mutateAsync({
        ticketId: linkedTicket.id,
        updates: { status: "Resolved" },
      });
    } else {
      const created = await createTicket.mutateAsync(email);
      if (created?.id) {
        await updateTicket.mutateAsync({
          ticketId: created.id,
          updates: { status: "Resolved" },
        });
      }
    }
  };

  const handleInspectEmail = useCallback(
    (email) => {
      openEmailDrawer(email);
      if (email.unread) {
        updateEmail.mutate({ emailId: email.id, updates: { unread: false } });
      }
    },
    [openEmailDrawer, updateEmail]
  );

  const headerMeta = ROUTE_META[location.pathname] || ROUTE_META["/"];

  const outletContext = {
    emails,
    tickets,
    counts,
    nowMs,
    slaTargets,
    searchQuery,
    setSearchQuery,
    isLoading: emailsQuery.isLoading || ticketsQuery.isLoading,
    error: emailsQuery.error || ticketsQuery.error,
    refetchAll: () => {
      emailsQuery.refetch();
      ticketsQuery.refetch();
    },
    onInspectEmail: handleInspectEmail,
    onCreateTicket: (email) => createTicket.mutate(email),
    onUpdateTicket: (ticketId, updates) =>
      updateTicket.mutate({ ticketId, updates }),
    onUpdateEmail: (emailId, updates) =>
      updateEmail.mutate({ emailId, updates }),
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        counts={counts}
      />

      <div className="flex min-h-screen flex-col lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 px-4 py-3.5 backdrop-blur md:px-7 dark:border-slate-800 dark:bg-slate-900/90">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open navigation menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 lg:hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Menu className="h-5 w-5" />
              </button>

              <div>
                <div className="flex items-center gap-2.5">
                  <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg dark:text-white">
                    {headerMeta.title}
                  </h1>
                  <ConnectionIndicator status={connectionStatus} />
                </div>
                <p className="hidden text-xs text-slate-500 sm:block dark:text-slate-400">
                  {headerMeta.subtitle}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:flex-initial">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search emails, tickets... (/)"
                  aria-label="Global search"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none sm:w-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-900"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  createSimulated.mutate(simIndex);
                  setSimIndex((prev) => prev + 1);
                }}
                disabled={createSimulated.isPending}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-teal-700 disabled:opacity-50"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Simulate Email</span>
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
                title="Toggle theme (T)"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={() => setShortcutsOpen(true)}
                aria-label="Keyboard shortcuts"
                title="Keyboard shortcuts (?)"
                className="hidden h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 sm:inline-flex dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Keyboard className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => resetWorkspace.mutate()}
                disabled={resetWorkspace.isPending}
                aria-label="Reset sample data"
                title="Reset sample data"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        {isDemoMode && (
          <div className="border-b border-teal-200 bg-teal-50/80 px-4 py-2 text-xs text-teal-900 md:px-7 dark:border-teal-900/60 dark:bg-teal-950/40 dark:text-teal-200">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>
                <strong>Demo Mode:</strong> Exploring with interactive sample data. Changes stay in your browser session.
              </span>
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate("/login");
                }}
                className="font-semibold underline hover:no-underline"
              >
                Sign in to live backend →
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 p-4 md:p-7">
          <Outlet context={outletContext} />
        </main>
      </div>

      <EmailDetailDrawer
        email={drawerEmail}
        linkedTicket={drawerTicket}
        nowMs={nowMs}
        slaTargets={slaTargets}
        onClose={() => setDrawerEmailId(null)}
        onCreateTicket={(email) => createTicket.mutate(email)}
        onUpdateEmail={(payload) => updateEmail.mutate(payload)}
        onAssignTicket={handleAssignTicket}
        onResolveTicket={handleResolveTicket}
        onSnoozeEmail={(payload) => snoozeEmail.mutate(payload)}
        onRetriageEmail={(email) => retriageEmail.mutate(email)}
        onSaveReply={(payload) => saveReply.mutate(payload)}
        onSubmitFeedback={(payload) => submitFeedback.mutateAsync(payload)}
        isMutating={
          updateEmail.isPending ||
          retriageEmail.isPending ||
          saveReply.isPending ||
          snoozeEmail.isPending ||
          createTicket.isPending ||
          updateTicket.isPending
        }
      />

      <ShortcutsModal
        isOpen={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
      />
      <ToastContainer />
    </div>
  );
}
