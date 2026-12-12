import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { emailsApi } from "../api/emails";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { createDemoEmails, createDemoTickets } from "../utils/demoData";
import { SIMULATED_EMAIL_TEMPLATES } from "../utils/constants";

export function useEmails() {
  const { isAuthenticated, isDemoMode } = useAuth();

  return useQuery({
    queryKey: ["emails"],
    queryFn: () => (isDemoMode ? createDemoEmails() : emailsApi.list()),
    enabled: isAuthenticated,
    staleTime: isDemoMode ? Infinity : 15_000,
    refetchOnWindowFocus: !isDemoMode,
  });
}

export function useUpdateEmail() {
  const { isDemoMode } = useAuth();
  const { addToast } = useToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ emailId, updates }) => {
      if (isDemoMode) {
        return { id: emailId, ...updates };
      }
      return emailsApi.update(emailId, updates);
    },
    onMutate: async ({ emailId, updates }) => {
      await queryClient.cancelQueries({ queryKey: ["emails"] });
      const previous = queryClient.getQueryData(["emails"]);
      queryClient.setQueryData(["emails"], (old = []) =>
        old.map((email) =>
          email.id === emailId ? { ...email, ...updates } : email
        )
      );
      return { previous };
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.previous) {
        queryClient.setQueryData(["emails"], ctx.previous);
      }
      addToast({
        title: "Email update failed",
        message: err.message || "Changes were rolled back.",
        tone: "critical",
      });
    },
    onSuccess: (updated) => {
      if (!isDemoMode && updated?.id) {
        queryClient.setQueryData(["emails"], (old = []) =>
          old.map((email) => (email.id === updated.id ? updated : email))
        );
      }
    },
  });
}

export function useCreateSimulatedEmail(onInspectEmail) {
  const { isDemoMode } = useAuth();
  const { addToast } = useToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (index = 0) => {
      const tpl =
        SIMULATED_EMAIL_TEMPLATES[index % SIMULATED_EMAIL_TEMPLATES.length];
      const suffix = index >= SIMULATED_EMAIL_TEMPLATES.length ? ` (#${index + 1})` : "";
      const payload = {
        senderName: tpl.senderName,
        senderEmail: tpl.senderEmail,
        company: tpl.company,
        subject: `${tpl.subject}${suffix}`,
        preview: tpl.preview,
        body: tpl.body,
      };

      if (isDemoMode) {
        return {
          id: `EML-${200 + index + Math.floor(Math.random() * 50)}`,
          ...payload,
          receivedAt: "Just now",
          classification: tpl.classification,
          priority: tpl.priority,
          sentiment: tpl.sentiment,
          confidence: tpl.confidence,
          suggestedAction: tpl.suggestedAction,
          aiSummary: `${tpl.company} reported a ${tpl.priority.toLowerCase()}-priority ${tpl.classification.toLowerCase()} issue: ${payload.subject}.`,
          replyDraft: `Hi ${tpl.senderName.split(" ")[0]},\n\nThank you for flagging "${payload.subject}". Our on-call team has prioritized this under ${tpl.classification} (${tpl.priority}) and is investigating immediately.\n\nBest regards,\nSupport Operations`,
          snoozedUntil: null,
          feedbackNote: null,
          triaged: false,
          ticketId: null,
          unread: true,
          createdAt: new Date().toISOString(),
        };
      }
      return emailsApi.create(payload);
    },
    onSuccess: (created) => {
      queryClient.setQueryData(["emails"], (old = []) => {
        if (old.some((item) => item.id === created.id)) return old;
        return [created, ...old];
      });
      if (created.priority === "Critical") {
        addToast({
          title: `Critical Email: ${created.company}`,
          message: created.subject,
          tone: "critical",
          dedupeKey: `critical-${created.id}`,
          actionLabel: onInspectEmail ? "Inspect" : undefined,
          onAction: onInspectEmail ? () => onInspectEmail(created) : undefined,
        });
      } else {
        addToast({
          title: "New email ingested",
          message: `${created.senderName} · ${created.classification} (${created.priority})`,
          tone: "info",
          dedupeKey: `ingested-${created.id}`,
        });
      }
    },
    onError: (err) => {
      addToast({
        title: "Simulation failed",
        message: err.message || "Could not ingest simulated email.",
        tone: "critical",
      });
    },
  });
}

export function useRetriageEmail() {
  const { isDemoMode } = useAuth();
  const { addToast } = useToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (email) => {
      if (isDemoMode) {
        const boostedConfidence = Math.min(99, (email.confidence || 88) + 2);
        return {
          ...email,
          confidence: boostedConfidence,
          aiSummary: `[Re-analyzed] ${email.company}: ${email.subject}. Recommended immediate ${email.classification.toLowerCase()} workflow.`,
        };
      }
      return emailsApi.retriage(email.id);
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(["emails"], (old = []) =>
        old.map((item) => (item.id === updated.id ? updated : item))
      );
      addToast({
        title: "Re-triage complete",
        message: `${updated.classification} · ${updated.priority} (${updated.confidence}% confidence)`,
        tone: "success",
      });
    },
    onError: (err) => {
      addToast({
        title: "Re-triage failed",
        message: err.message,
        tone: "critical",
      });
    },
  });
}

export function useEmailFeedback() {
  const { isDemoMode } = useAuth();
  const { addToast } = useToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ emailId, payload }) => {
      if (isDemoMode) {
        return { id: emailId, payload };
      }
      return emailsApi.submitFeedback(emailId, payload);
    },
    onSuccess: (result, { emailId, payload }) => {
      queryClient.setQueryData(["emails"], (old = []) =>
        old.map((item) => {
          if (item.id !== emailId) return item;
          if (!isDemoMode && result?.id) return result;
          return {
            ...item,
            classification:
              payload.applyCorrection && payload.expectedClassification
                ? payload.expectedClassification
                : item.classification,
            priority:
              payload.applyCorrection && payload.expectedPriority
                ? payload.expectedPriority
                : item.priority,
            feedbackNote:
              payload.reason ||
              `Flagged for ${payload.expectedClassification || item.classification}`,
          };
        })
      );
      addToast({
        title: "Label feedback recorded",
        message: "Thank you — model calibration notes updated.",
        tone: "success",
      });
    },
    onError: (err) => {
      addToast({
        title: "Feedback error",
        message: err.message,
        tone: "critical",
      });
    },
  });
}

export function useSaveEmailReply() {
  const { isDemoMode } = useAuth();
  const { addToast } = useToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ emailId, replyDraft, send }) => {
      if (isDemoMode) {
        return { id: emailId, replyDraft, send };
      }
      return emailsApi.saveReply(emailId, { replyDraft, send });
    },
    onSuccess: (result, { emailId, replyDraft, send }) => {
      queryClient.setQueryData(["emails"], (old = []) =>
        old.map((item) => {
          if (item.id !== emailId) return item;
          if (!isDemoMode && result?.id) return result;
          return {
            ...item,
            replyDraft,
            unread: send ? false : item.unread,
            triaged: send ? true : item.triaged,
          };
        })
      );
      addToast({
        title: send ? "Reply dispatched" : "Draft saved",
        message: send
          ? "Customer reply queued and email marked reviewed."
          : "AI reply draft updated.",
        tone: "success",
      });
    },
    onError: (err) => {
      addToast({
        title: "Reply action failed",
        message: err.message,
        tone: "critical",
      });
    },
  });
}

export function useSnoozeEmail() {
  const { isDemoMode } = useAuth();
  const { addToast } = useToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ emailId, minutes = 60 }) => {
      if (isDemoMode) {
        return {
          id: emailId,
          snoozedUntil: new Date(Date.now() + minutes * 60_000).toISOString(),
        };
      }
      return emailsApi.snooze(emailId, minutes);
    },
    onSuccess: (result, { emailId, minutes }) => {
      queryClient.setQueryData(["emails"], (old = []) =>
        old.map((item) => {
          if (item.id !== emailId) return item;
          if (!isDemoMode && result?.id) return result;
          return {
            ...item,
            snoozedUntil: result.snoozedUntil,
            unread: false,
          };
        })
      );
      addToast({
        title: "Snoozed",
        message: `Email snoozed for ${minutes} minutes.`,
        tone: "info",
      });
    },
    onError: (err) => {
      addToast({
        title: "Snooze failed",
        message: err.message,
        tone: "critical",
      });
    },
  });
}

export function useResetWorkspace() {
  const { isDemoMode } = useAuth();
  const { addToast } = useToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      if (isDemoMode) {
        return { status: "ok" };
      }
      return emailsApi.resetWorkspace();
    },
    onSuccess: async () => {
      if (isDemoMode) {
        queryClient.setQueryData(["emails"], createDemoEmails());
        queryClient.setQueryData(["tickets"], createDemoTickets());
      } else {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ["emails"] }),
          queryClient.invalidateQueries({ queryKey: ["tickets"] }),
        ]);
      }
      addToast({
        title: "Workspace reset",
        message: "Sample emails and tickets restored.",
        tone: "info",
      });
    },
    onError: (err) => {
      addToast({
        title: "Reset failed",
        message: err.message,
        tone: "critical",
      });
    },
  });
}
