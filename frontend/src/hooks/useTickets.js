import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ticketsApi } from "../api/tickets";
import { useAuth } from "../context/AuthContext";
import { useSettings } from "../context/SettingsContext";
import { useToast } from "../context/ToastContext";
import { createDemoTickets } from "../utils/demoData";

export function useTickets() {
  const { isAuthenticated, isDemoMode } = useAuth();

  return useQuery({
    queryKey: ["tickets"],
    queryFn: () => (isDemoMode ? createDemoTickets() : ticketsApi.list()),
    enabled: isAuthenticated,
    staleTime: isDemoMode ? Infinity : 15_000,
    refetchOnWindowFocus: !isDemoMode,
  });
}

export function useCreateTicketFromEmail() {
  const { isDemoMode } = useAuth();
  const { slaTargets } = useSettings();
  const { addToast } = useToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (email) => {
      if (isDemoMode) {
        const slaMins = slaTargets?.[email.priority] ?? 120;
        return {
          id: `TKT-${2050 + Math.floor(Math.random() * 400)}`,
          emailId: email.id,
          title: email.subject,
          customer: email.company,
          classification: email.classification,
          priority: email.priority,
          status: "Pending",
          assignee: "Unassigned",
          slaLabel:
            slaMins < 60 ? `Due in ${slaMins}m` : `Due in ${Math.round(slaMins / 60)}h`,
          slaDueAt: new Date(Date.now() + slaMins * 60_000).toISOString(),
          isOverdue: false,
          snoozedUntil: null,
          updatedAt: "Just now",
          createdAt: new Date().toISOString(),
          resolvedAt: null,
        };
      }
      return ticketsApi.createFromEmail(email.id);
    },
    onSuccess: (ticket, email) => {
      queryClient.setQueryData(["tickets"], (old = []) => {
        if (old.some((t) => t.id === ticket.id)) return old;
        return [ticket, ...old];
      });
      queryClient.setQueryData(["emails"], (old = []) =>
        old.map((item) =>
          item.id === email.id
            ? { ...item, triaged: true, ticketId: ticket.id, unread: false }
            : item
        )
      );
      addToast({
        title: `Ticket ${ticket.id} created`,
        message: `${ticket.customer} added to Action Board`,
        tone: "success",
      });
    },
    onError: (err) => {
      addToast({
        title: "Could not create ticket",
        message: err.message,
        tone: "critical",
      });
    },
  });
}

/**
 * Optimistically updates ticket status/assignee (e.g. Kanban drag-and-drop) with rollback on error.
 */
export function useUpdateTicket() {
  const { isDemoMode } = useAuth();
  const { addToast } = useToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ ticketId, updates }) => {
      if (isDemoMode) {
        return { id: ticketId, ...updates };
      }
      return ticketsApi.update(ticketId, updates);
    },
    onMutate: async ({ ticketId, updates }) => {
      await queryClient.cancelQueries({ queryKey: ["tickets"] });
      const previous = queryClient.getQueryData(["tickets"]);

      queryClient.setQueryData(["tickets"], (old = []) =>
        old.map((ticket) => {
          if (ticket.id !== ticketId) return ticket;
          const isResolved = updates.status === "Resolved";
          return {
            ...ticket,
            ...updates,
            updatedAt: "Just now",
            isOverdue: isResolved ? false : ticket.isOverdue,
            slaLabel: isResolved ? "Completed" : ticket.slaLabel,
            resolvedAt:
              updates.status !== undefined
                ? isResolved
                  ? new Date().toISOString()
                  : null
                : ticket.resolvedAt,
          };
        })
      );

      return { previous };
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.previous) {
        queryClient.setQueryData(["tickets"], ctx.previous);
      }
      addToast({
        title: "Ticket update failed",
        message: err.message || "Reverted card to previous column.",
        tone: "critical",
      });
    },
    onSuccess: (updated) => {
      if (!isDemoMode && updated?.id) {
        queryClient.setQueryData(["tickets"], (old = []) =>
          old.map((t) => (t.id === updated.id ? updated : t))
        );
      }
    },
  });
}
