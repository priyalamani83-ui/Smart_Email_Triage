import React from "react";
import StatsCards from "../components/StatsCards";
import EmailInbox from "../components/EmailInbox";
import ActionBoard from "../components/ActionBoard";

export default function OverviewPage({
  counts,
  emails,
  tickets,
  searchQuery,
  priorityFilter,
  onPriorityFilterChange,
  categoryFilter,
  onCategoryFilterChange,
  onCreateTicket,
  onUpdateEmailMeta,
  onMarkRead,
  onStatusChange,
  onNavigate,
  onKpiClick,
}) {
  return (
    <>
      <StatsCards counts={counts} onCardClick={onKpiClick} />

      <EmailInbox
        emails={emails}
        searchQuery={searchQuery}
        priorityFilter={priorityFilter}
        onPriorityFilterChange={onPriorityFilterChange}
        categoryFilter={categoryFilter}
        onCategoryFilterChange={onCategoryFilterChange}
        onCreateTicket={onCreateTicket}
        onUpdateEmailMeta={onUpdateEmailMeta}
        onMarkRead={onMarkRead}
        compact
        onViewAll={() => onNavigate("inbox")}
      />

      <ActionBoard
        tickets={tickets}
        searchQuery={searchQuery}
        onStatusChange={onStatusChange}
        onViewAll={() => onNavigate("board")}
      />
    </>
  );
}
