import { useMemo, useState } from "react";
import {
  ArrowUpDown,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  PlusCircle,
  Trash2,
} from "lucide-react";
import { useSettings } from "../context/SettingsContext";
import { CLASSIFICATIONS, PRIORITIES } from "../utils/constants";
import { getInitials } from "../utils/formatters";
import { ClassificationBadge, PriorityBadge, SentimentBadge } from "./Badges";

const PRIORITY_RANK = { Critical: 0, High: 1, Medium: 2, Low: 3 };
const PAGE_SIZE = 6;

export default function EmailInbox({
  emails = [],
  searchQuery = "",
  initialPriority = "All",
  onInspectEmail,
  onCreateTicket,
  compact = false,
  onViewAll,
}) {
  const { savedFilters, saveFilter, deleteSavedFilter } = useSettings();

  const [priorityFilter, setPriorityFilter] = useState(initialPriority);
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [sortBy, setSortBy] = useState("newest");
  const [page, setPage] = useState(1);
  const [filterName, setFilterName] = useState("");
  const [showSaveForm, setShowSaveForm] = useState(false);

  const filteredEmails = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = emails.filter((email) => {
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
      const matchesUnread = !unreadOnly || email.unread;
      return matchesSearch && matchesPriority && matchesCategory && matchesUnread;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "priority") {
        return (PRIORITY_RANK[a.priority] ?? 9) - (PRIORITY_RANK[b.priority] ?? 9);
      }
      if (sortBy === "confidence") {
        return (b.confidence || 0) - (a.confidence || 0);
      }
      if (sortBy === "sender") {
        return a.senderName.localeCompare(b.senderName);
      }
      return Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0);
    });
  }, [emails, searchQuery, priorityFilter, categoryFilter, unreadOnly, sortBy]);

  const totalPages = compact ? 1 : Math.max(1, Math.ceil(filteredEmails.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleEmails = compact
    ? filteredEmails.slice(0, 4)
    : filteredEmails.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const applySavedFilter = (preset) => {
    setPriorityFilter(preset.priority || "All");
    setCategoryFilter(preset.category || "All");
    setUnreadOnly(Boolean(preset.unreadOnly));
    setPage(1);
  };

  const handleSaveCurrentFilter = (e) => {
    e.preventDefault();
    if (!filterName.trim()) return;
    saveFilter({
      name: filterName,
      priority: priorityFilter,
      category: categoryFilter,
      unreadOnly,
    });
    setFilterName("");
    setShowSaveForm(false);
  };

  return (
    <section
      aria-label="Customer Email Inbox"
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            Customer Email Inbox
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {filteredEmails.length}
            </span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Click any email to open the AI triage &amp; reply drawer
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="All">All Categories</option>
            {CLASSIFICATIONS.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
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
            onClick={() => {
              setUnreadOnly((prev) => !prev);
              setPage(1);
            }}
            aria-pressed={unreadOnly}
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              unreadOnly
                ? "border-teal-600 bg-teal-600 text-white"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            }`}
          >
            Unread Only
          </button>

          {!compact && (
            <label className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300">
              <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
              <select
                aria-label="Sort emails"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <option value="newest">Sort: Newest</option>
                <option value="priority">Sort: Priority</option>
                <option value="confidence">Sort: AI Confidence</option>
                <option value="sender">Sort: Sender</option>
              </select>
            </label>
          )}

          {compact && onViewAll && (
            <button
              type="button"
              onClick={onViewAll}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              Open Full Inbox →
            </button>
          )}
        </div>
      </div>

      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-5 py-2.5 dark:border-slate-800 dark:bg-slate-950/40">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 uppercase dark:text-slate-400">
              <Bookmark className="h-3 w-3" aria-hidden="true" />
              Saved Filters:
            </span>
            {savedFilters.map((preset) => (
              <div
                key={preset.id}
                className="inline-flex items-center rounded-full border border-slate-200 bg-white text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                <button
                  type="button"
                  onClick={() => applySavedFilter(preset)}
                  className="px-2.5 py-1 font-medium text-slate-700 hover:text-teal-700 dark:text-slate-200 dark:hover:text-teal-300"
                >
                  {preset.name}
                </button>
                <button
                  type="button"
                  onClick={() => deleteSavedFilter(preset.id)}
                  aria-label={`Delete saved filter ${preset.name}`}
                  className="pr-2 text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>

          {showSaveForm ? (
            <form onSubmit={handleSaveCurrentFilter} className="flex items-center gap-1.5">
              <input
                type="text"
                placeholder="Filter preset name..."
                value={filterName}
                onChange={(e) => setFilterName(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <button
                type="submit"
                className="rounded-lg bg-teal-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-teal-700"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setShowSaveForm(false)}
                className="text-xs text-slate-500"
              >
                Cancel
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setShowSaveForm(true)}
              className="text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
            >
              + Save current filter
            </button>
          )}
        </div>
      )}

      {visibleEmails.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
            No emails match your current search or filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setPriorityFilter("All");
              setCategoryFilter("All");
              setUnreadOnly(false);
            }}
            className="mt-3 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <ul className="divide-y divide-slate-200 dark:divide-slate-800">
          {visibleEmails.map((email) => (
            <li
              key={email.id}
              className="flex flex-col justify-between gap-3 px-5 py-4 transition hover:bg-slate-50/80 sm:flex-row sm:items-center dark:hover:bg-slate-800/40"
            >
              <button
                type="button"
                onClick={() => onInspectEmail?.(email)}
                className="min-w-0 flex-1 text-left"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-900 text-[11px] font-bold text-white dark:bg-teal-600">
                    {getInitials(email.senderName)}
                  </span>
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    {email.senderName}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {email.company} · {email.receivedAt}
                  </span>
                  {email.unread && (
                    <span
                      className="h-2 w-2 rounded-full bg-teal-500"
                      title="Unread"
                    />
                  )}
                </div>

                <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {email.subject}
                </p>
                <p className="mt-0.5 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                  {email.aiSummary || email.preview}
                </p>

                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <PriorityBadge priority={email.priority} />
                  <ClassificationBadge label={email.classification} />
                  <SentimentBadge sentiment={email.sentiment} />
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {email.confidence}% conf.
                  </span>
                </div>
              </button>

              <div className="flex shrink-0 items-center gap-2">
                {email.ticketId ? (
                  <span className="inline-flex items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1.5 text-xs font-semibold text-teal-800 dark:border-teal-900 dark:bg-teal-950/60 dark:text-teal-300">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {email.ticketId}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onCreateTicket?.(email)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-700"
                  >
                    <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    Create Ticket
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {!compact && totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <span>
            Page {safePage} of {totalPages} ({filteredEmails.length} emails)
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Previous email page"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              aria-label="Next email page"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
