import { Suspense, lazy } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { AlertTriangle, RefreshCw } from "lucide-react";
import ActionBoard from "../components/ActionBoard";
import EmailInbox from "../components/EmailInbox";
import { DashboardSkeleton } from "../components/Skeletons";
import StatsCards from "../components/StatsCards";
import { useAuth } from "../context/AuthContext";

const DashboardCharts = lazy(() => import("../components/DashboardCharts"));

export default function DashboardPage() {
  const navigate = useNavigate();
  const { enterDemoMode } = useAuth();
  const {
    emails,
    tickets,
    counts,
    nowMs,
    slaTargets,
    searchQuery,
    isLoading,
    error,
    refetchAll,
    onInspectEmail,
    onCreateTicket,
    onUpdateTicket,
  } = useOutletContext();

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-rose-200 bg-white p-8 text-center dark:border-rose-900/60 dark:bg-slate-900"
      >
        <AlertTriangle className="mx-auto h-8 w-8 text-rose-600" aria-hidden="true" />
        <h2 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
          Unable to load live triage data
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {error.message}. Start FastAPI with <code>npm run backend</code> or explore Demo
          Mode.
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <button
            type="button"
            onClick={refetchAll}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
          <button
            type="button"
            onClick={enterDemoMode}
            className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
          >
            Switch to Demo Mode
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <StatsCards
        totalEmails={counts.totalEmails}
        unreadEmails={counts.unreadEmails}
        criticalOpen={counts.criticalOpen}
        slaBreached={counts.slaBreached}
        avgResponseMinutes={counts.avgResponseMinutes}
        onCardClick={(targetRoute) => navigate(targetRoute)}
      />

      <Suspense
        fallback={
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              />
            ))}
          </div>
        }
      >
        <DashboardCharts emails={emails} tickets={tickets} />
      </Suspense>

      <EmailInbox
        emails={emails}
        searchQuery={searchQuery}
        onInspectEmail={onInspectEmail}
        onCreateTicket={onCreateTicket}
        compact
        onViewAll={() => navigate("/inbox")}
      />

      <ActionBoard
        tickets={tickets}
        emails={emails}
        nowMs={nowMs}
        slaTargets={slaTargets}
        searchQuery={searchQuery}
        onStatusChange={(ticketId, status) => onUpdateTicket(ticketId, { status })}
        onAssigneeChange={(ticketId, assignee) => onUpdateTicket(ticketId, { assignee })}
        onInspectEmail={onInspectEmail}
        compact
        onViewAll={() => navigate("/board")}
      />
    </div>
  );
}
