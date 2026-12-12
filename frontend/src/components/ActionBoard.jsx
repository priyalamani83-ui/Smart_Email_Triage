import { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  GripVertical,
  Kanban,
  Table as TableIcon,
} from "lucide-react";
import {
  ASSIGNEES,
  KANBAN_COLUMNS,
  PRIORITIES,
  STATUS_LABEL_MAP,
} from "../utils/constants";
import { getSlaState } from "../utils/sla";
import { ClassificationBadge, PriorityBadge, SlaTimerBadge } from "./Badges";

const PRIORITY_RANK = { Critical: 0, High: 1, Medium: 2, Low: 3 };
const PAGE_SIZE = 6;

export default function ActionBoard({
  tickets = [],
  emails = [],
  nowMs,
  slaTargets,
  searchQuery = "",
  onStatusChange,
  onAssigneeChange,
  onInspectEmail,
  initialOverdueOnly = false,
  compact = false,
  onViewAll,
}) {
  const [viewMode, setViewMode] = useState("kanban");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [onlyOverdue, setOnlyOverdue] = useState(initialOverdueOnly);
  const [sortBy, setSortBy] = useState("sla");
  const [page, setPage] = useState(1);
  const [draggedTicketId, setDraggedTicketId] = useState(null);
  const [dropColumnId, setDropColumnId] = useState(null);

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = tickets.filter((ticket) => {
      const matchesSearch =
        !q ||
        ticket.id.toLowerCase().includes(q) ||
        ticket.title.toLowerCase().includes(q) ||
        ticket.customer.toLowerCase().includes(q) ||
        ticket.assignee.toLowerCase().includes(q);
      const matchesPriority =
        priorityFilter === "All" || ticket.priority === priorityFilter;
      const sla = getSlaState(ticket, nowMs, slaTargets);
      const matchesOverdue = !onlyOverdue || sla.state === "breached";
      return matchesSearch && matchesPriority && matchesOverdue;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "priority") {
        return (PRIORITY_RANK[a.priority] ?? 9) - (PRIORITY_RANK[b.priority] ?? 9);
      }
      if (sortBy === "customer") {
        return a.customer.localeCompare(b.customer);
      }
      const slaA = getSlaState(a, nowMs, slaTargets).remainingSeconds;
      const slaB = getSlaState(b, nowMs, slaTargets).remainingSeconds;
      return slaA - slaB;
    });
  }, [tickets, searchQuery, priorityFilter, onlyOverdue, sortBy, nowMs, slaTargets]);

  const totalPages = Math.max(1, Math.ceil(filteredTickets.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedTableTickets = filteredTickets.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const columnsToShow = compact ? KANBAN_COLUMNS.slice(0, 2) : KANBAN_COLUMNS;

  const findLinkedEmail = (ticket) =>
    emails.find((e) => e.id === ticket.emailId || e.ticketId === ticket.id) || null;

  const handleDropOnColumn = (targetStatus) => {
    if (!draggedTicketId) return;
    const ticket = tickets.find((t) => t.id === draggedTicketId);
    if (ticket && ticket.status !== targetStatus) {
      onStatusChange(ticket.id, targetStatus);
    }
    setDraggedTicketId(null);
    setDropColumnId(null);
  };

  return (
    <section
      aria-label="Ticket Action Board"
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            Ticket Action Board
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {filteredTickets.length}
            </span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Drag cards across New, In Progress, Waiting, and Resolved or switch to table view
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!compact && (
            <div
              role="group"
              aria-label="Board view toggle"
              className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800"
            >
              <button
                type="button"
                onClick={() => setViewMode("kanban")}
                aria-pressed={viewMode === "kanban"}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  viewMode === "kanban"
                    ? "bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                <Kanban className="h-3.5 w-3.5" aria-hidden="true" />
                Kanban
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                aria-pressed={viewMode === "table"}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  viewMode === "table"
                    ? "bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                <TableIcon className="h-3.5 w-3.5" aria-hidden="true" />
                Table
              </button>
            </div>
          )}

          <select
            aria-label="Filter tickets by priority"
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

          <label className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300">
            <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
            <select
              aria-label="Sort tickets"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="sla">Sort: SLA Urgency</option>
              <option value="priority">Sort: Priority</option>
              <option value="customer">Sort: Customer</option>
            </select>
          </label>

          <button
            type="button"
            onClick={() => {
              setOnlyOverdue((prev) => !prev);
              setPage(1);
            }}
            aria-pressed={onlyOverdue}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              onlyOverdue
                ? "border-rose-600 bg-rose-600 text-white"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            }`}
          >
            <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Breached Only
          </button>

          {compact && onViewAll && (
            <button
              type="button"
              onClick={onViewAll}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              Full Board →
            </button>
          )}
        </div>
      </div>

      {viewMode === "kanban" || compact ? (
        <div
          className={`grid gap-4 bg-slate-50/70 p-4 dark:bg-slate-950/40 ${
            compact
              ? "grid-cols-1 md:grid-cols-2"
              : "grid-cols-1 md:grid-cols-2 xl:grid-cols-4"
          }`}
        >
          {columnsToShow.map((column) => {
            const columnTickets = filteredTickets.filter(
              (t) => t.status === column.id
            );
            const isOver = dropColumnId === column.id;

            return (
              <div
                key={column.id}
                data-testid={`kanban-col-${column.label.toLowerCase().replace(/\s+/g, "-")}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dropColumnId !== column.id) setDropColumnId(column.id);
                }}
                onDragLeave={() => {
                  if (dropColumnId === column.id) setDropColumnId(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDropOnColumn(column.id);
                }}
                className={`flex min-h-[300px] flex-col gap-3 rounded-xl border p-3 transition ${
                  isOver
                    ? "border-teal-500 bg-teal-50/50 ring-2 ring-teal-500/30 dark:bg-teal-950/30"
                    : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                }`}
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 dark:border-slate-800">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {column.label}
                    </h3>
                    <p className="text-[11px] text-slate-400">{column.description}</p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {columnTickets.length}
                  </span>
                </div>

                {columnTickets.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400 dark:border-slate-800">
                    Drop a ticket here or none in {column.label}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {columnTickets.map((ticket) => {
                      const sla = getSlaState(ticket, nowMs, slaTargets);
                      const linkedEmail = findLinkedEmail(ticket);
                      const isDragging = draggedTicketId === ticket.id;

                      return (
                        <article
                          key={ticket.id}
                          draggable
                          onDragStart={(e) => {
                            setDraggedTicketId(ticket.id);
                            e.dataTransfer?.setData("text/plain", ticket.id);
                          }}
                          onDragEnd={() => {
                            setDraggedTicketId(null);
                            setDropColumnId(null);
                          }}
                          className={`group rounded-xl border bg-white p-3.5 shadow-xs transition hover:shadow-md dark:bg-slate-950/70 ${
                            sla.state === "breached"
                              ? "border-l-4 border-rose-500 border-t-slate-200 border-r-slate-200 border-b-slate-200 dark:border-t-slate-800 dark:border-r-slate-800 dark:border-b-slate-800"
                              : "border-slate-200 dark:border-slate-800"
                          } ${isDragging ? "opacity-50" : "opacity-100"}`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-teal-700 dark:text-teal-400">
                              <GripVertical
                                className="h-3.5 w-3.5 cursor-grab text-slate-400"
                                aria-hidden="true"
                              />
                              {ticket.id}
                            </span>
                            <SlaTimerBadge
                              ticket={ticket}
                              nowMs={nowMs}
                              slaTargets={slaTargets}
                            />
                          </div>

                          <button
                            type="button"
                            onClick={() => linkedEmail && onInspectEmail?.(linkedEmail)}
                            disabled={!linkedEmail}
                            className="mt-2 block text-left text-sm font-semibold leading-snug text-slate-900 hover:text-teal-700 disabled:cursor-default disabled:hover:text-slate-900 dark:text-white dark:hover:text-teal-400 dark:disabled:hover:text-white"
                          >
                            {ticket.title}
                          </button>

                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {ticket.customer}
                          </p>

                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            <PriorityBadge priority={ticket.priority} />
                            <ClassificationBadge label={ticket.classification} />
                          </div>

                          <div className="mt-3 flex items-center justify-between gap-2 border-t border-dashed border-slate-200 pt-2.5 dark:border-slate-800">
                            <select
                              aria-label={`Assign owner for ${ticket.id}`}
                              value={ticket.assignee}
                              onChange={(e) =>
                                onAssigneeChange?.(ticket.id, e.target.value)
                              }
                              className="max-w-[115px] truncate rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                            >
                              {ASSIGNEES.map((person) => (
                                <option key={person} value={person}>
                                  {person}
                                </option>
                              ))}
                            </select>

                            <select
                              aria-label={`Change status for ${ticket.id}`}
                              value={ticket.status}
                              onChange={(e) =>
                                onStatusChange(ticket.id, e.target.value)
                              }
                              className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                            >
                              {KANBAN_COLUMNS.map((col) => (
                                <option key={col.id} value={col.id}>
                                  {col.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Ticket</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">SLA Countdown</th>
                  <th className="px-4 py-3">Assignee</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {pagedTableTickets.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-10 text-center text-sm text-slate-500"
                    >
                      No tickets match the current filters.
                    </td>
                  </tr>
                ) : (
                  pagedTableTickets.map((ticket) => {
                    const linkedEmail = findLinkedEmail(ticket);
                    return (
                      <tr
                        key={ticket.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      >
                        <td className="px-4 py-3">
                          <div className="font-mono text-xs font-bold text-teal-700 dark:text-teal-400">
                            {ticket.id}
                          </div>
                          <button
                            type="button"
                            onClick={() => linkedEmail && onInspectEmail?.(linkedEmail)}
                            disabled={!linkedEmail}
                            className="text-left text-sm font-semibold text-slate-900 hover:text-teal-700 disabled:cursor-default dark:text-white dark:hover:text-teal-400"
                          >
                            {ticket.title}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                          {ticket.customer}
                        </td>
                        <td className="px-4 py-3">
                          <PriorityBadge priority={ticket.priority} />
                        </td>
                        <td className="px-4 py-3">
                          <ClassificationBadge label={ticket.classification} />
                        </td>
                        <td className="px-4 py-3">
                          <select
                            aria-label={`Status for ${ticket.id}`}
                            value={ticket.status}
                            onChange={(e) =>
                              onStatusChange(ticket.id, e.target.value)
                            }
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          >
                            {KANBAN_COLUMNS.map((col) => (
                              <option key={col.id} value={col.id}>
                                {STATUS_LABEL_MAP[col.id]}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          <SlaTimerBadge
                            ticket={ticket}
                            nowMs={nowMs}
                            slaTargets={slaTargets}
                          />
                        </td>
                        <td className="px-4 py-3">
                          <select
                            aria-label={`Assignee for ${ticket.id}`}
                            value={ticket.assignee}
                            onChange={(e) =>
                              onAssigneeChange?.(ticket.id, e.target.value)
                            }
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          >
                            {ASSIGNEES.map((person) => (
                              <option key={person} value={person}>
                                {person}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <span>
              Page {safePage} of {totalPages} ({filteredTickets.length} tickets)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label="Previous page"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                aria-label="Next page"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
