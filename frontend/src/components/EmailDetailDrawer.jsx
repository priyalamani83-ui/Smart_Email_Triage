import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Copy,
  Flag,
  RefreshCw,
  Send,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";
import { ASSIGNEES, CLASSIFICATIONS, PRIORITIES } from "../utils/constants";
import { getInitials } from "../utils/formatters";
import {
  ClassificationBadge,
  PriorityBadge,
  SentimentBadge,
  SlaTimerBadge,
} from "./Badges";

function DrawerInner({
  email,
  linkedTicket,
  nowMs,
  slaTargets,
  onClose,
  onCreateTicket,
  onUpdateEmail,
  onAssignTicket,
  onResolveTicket,
  onSnoozeEmail,
  onRetriageEmail,
  onSaveReply,
  onSubmitFeedback,
  isMutating,
}) {
  const closeBtnRef = useRef(null);
  const [editedDraft, setEditedDraft] = useState(null);
  const [copied, setCopied] = useState(false);
  const [snoozeMinutes, setSnoozeMinutes] = useState(60);
  const [selectedAssignee, setSelectedAssignee] = useState(
    linkedTicket?.assignee || "Devika R."
  );
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackCategory, setFeedbackCategory] = useState(email.classification);
  const [feedbackPriority, setFeedbackPriority] = useState(email.priority);
  const [feedbackReason, setFeedbackReason] = useState("");

  useEffect(() => {
    closeBtnRef.current?.focus();
  }, []);

  const replyDraftValue = editedDraft ?? email.replyDraft ?? "";

  const handleCopyDraft = async () => {
    try {
      await navigator.clipboard?.writeText(replyDraftValue);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    await onSubmitFeedback({
      emailId: email.id,
      payload: {
        expectedClassification: feedbackCategory,
        expectedPriority: feedbackPriority,
        reason: feedbackReason,
        applyCorrection: true,
      },
    });
    setFeedbackOpen(false);
    setFeedbackReason("");
  };

  return (
    <div className="flex h-full flex-col bg-white dark:bg-slate-900">
      <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-semibold text-teal-700 dark:text-teal-400">
              {email.id}
            </span>
            <PriorityBadge priority={email.priority} />
            <ClassificationBadge label={email.classification} />
            <SentimentBadge sentiment={email.sentiment} />
            {linkedTicket && (
              <SlaTimerBadge
                ticket={linkedTicket}
                nowMs={nowMs}
                slaTargets={slaTargets}
              />
            )}
          </div>
          <h2
            id="drawer-email-subject"
            className="mt-2 text-lg font-bold text-slate-900 dark:text-white"
          >
            {email.subject}
          </h2>
        </div>

        <button
          ref={closeBtnRef}
          type="button"
          onClick={onClose}
          aria-label="Close email detail drawer"
          className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white dark:bg-teal-600">
              {getInitials(email.senderName)}
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {email.senderName}{" "}
                <span className="font-normal text-slate-500 dark:text-slate-400">
                  &lt;{email.senderEmail}&gt;
                </span>
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {email.company} · Received {email.receivedAt}
              </p>
            </div>
          </div>
          {linkedTicket ? (
            <span className="rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white dark:bg-slate-700">
              {linkedTicket.id} · {linkedTicket.status}
            </span>
          ) : (
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
              Untriaged
            </span>
          )}
        </div>

        <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-4 dark:border-teal-900/70 dark:bg-teal-950/30">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-teal-800 uppercase dark:text-teal-300">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              AI Summary &amp; Triage
            </span>
            <span className="text-xs font-semibold text-teal-800 tabular-nums dark:text-teal-300">
              Confidence: {email.confidence}%
            </span>
          </div>

          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-teal-100 dark:bg-teal-950">
            <div
              className="h-full rounded-full bg-teal-600 transition-all dark:bg-teal-400"
              style={{ width: `${Math.min(100, Math.max(0, email.confidence))}%` }}
            />
          </div>

          <p className="mt-3 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
            {email.aiSummary || email.preview}
          </p>

          <div className="mt-3 rounded-lg border border-teal-200/80 bg-white/80 px-3 py-2 text-xs text-slate-700 dark:border-teal-900/60 dark:bg-slate-900/70 dark:text-slate-300">
            <span className="font-semibold text-teal-800 dark:text-teal-300">
              Suggested Action:{" "}
            </span>
            {email.suggestedAction}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
            Classification
            <select
              value={email.classification}
              onChange={(e) =>
                onUpdateEmail({
                  emailId: email.id,
                  updates: { classification: e.target.value },
                })
              }
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {CLASSIFICATIONS.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
            Priority
            <select
              value={email.priority}
              onChange={(e) =>
                onUpdateEmail({
                  emailId: email.id,
                  updates: { priority: e.target.value },
                })
              }
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {PRIORITIES.map((pri) => (
                <option key={pri} value={pri}>
                  {pri}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div>
          <h3 className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
            Full Email Body
          </h3>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm whitespace-pre-line leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300">
            {email.body}
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <label
              htmlFor="ai-reply-draft"
              className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400"
            >
              Editable AI Reply Draft
            </label>
            <button
              type="button"
              onClick={handleCopyDraft}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              {copied ? "Copied!" : "Copy"}
            </button>
          </div>
          <textarea
            id="ai-reply-draft"
            rows={5}
            value={replyDraftValue}
            onChange={(e) => setEditedDraft(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-800 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isMutating}
              onClick={() =>
                onSaveReply({
                  emailId: email.id,
                  replyDraft: replyDraftValue,
                  send: false,
                })
              }
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Save Draft
            </button>
            <button
              type="button"
              disabled={isMutating}
              onClick={() =>
                onSaveReply({
                  emailId: email.id,
                  replyDraft: replyDraftValue,
                  send: true,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-teal-700 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              Send Reply
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/40">
          <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
            Triage Actions
          </h3>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <select
                aria-label="Select assignee"
                value={selectedAssignee}
                onChange={(e) => setSelectedAssignee(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                {ASSIGNEES.map((person) => (
                  <option key={person} value={person}>
                    {person}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={isMutating}
                onClick={() => onAssignTicket(email, linkedTicket, selectedAssignee)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
              >
                <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Assign
              </button>
            </div>

            <button
              type="button"
              disabled={isMutating}
              onClick={() => onResolveTicket(email, linkedTicket)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              {linkedTicket?.status === "Resolved" ? "Resolved" : "Resolve"}
            </button>

            <div className="flex items-center gap-1.5">
              <select
                aria-label="Snooze duration"
                value={snoozeMinutes}
                onChange={(e) => setSnoozeMinutes(Number(e.target.value))}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <option value={30}>30m</option>
                <option value={60}>1h</option>
                <option value={240}>4h</option>
              </select>
              <button
                type="button"
                disabled={isMutating}
                onClick={() =>
                  onSnoozeEmail({ emailId: email.id, minutes: snoozeMinutes })
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
              >
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                Snooze
              </button>
            </div>

            <button
              type="button"
              disabled={isMutating}
              onClick={() => {
                setEditedDraft(null);
                onRetriageEmail(email);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Re-triage
            </button>

            <button
              type="button"
              onClick={() => setFeedbackOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
            >
              <Flag className="h-3.5 w-3.5" aria-hidden="true" />
              Wrong label?
            </button>

            {!linkedTicket && (
              <button
                type="button"
                disabled={isMutating}
                onClick={() => onCreateTicket(email)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-700"
              >
                Create Ticket
              </button>
            )}
          </div>

          {email.snoozedUntil && (
            <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">
              Snoozed until {new Date(email.snoozedUntil).toLocaleTimeString()}
            </p>
          )}
          {email.feedbackNote && (
            <p className="mt-2 text-xs text-teal-700 dark:text-teal-300">
              Feedback logged: {email.feedbackNote}
            </p>
          )}

          {feedbackOpen && (
            <form
              onSubmit={handleFeedbackSubmit}
              className="mt-3 space-y-2.5 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900"
            >
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Correct AI triage label
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <select
                  aria-label="Expected category"
                  value={feedbackCategory}
                  onChange={(e) => setFeedbackCategory(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {CLASSIFICATIONS.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Expected priority"
                  value={feedbackPriority}
                  onChange={(e) => setFeedbackPriority(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {PRIORITIES.map((pri) => (
                    <option key={pri} value={pri}>
                      {pri}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                placeholder="Optional note for triage model..."
                value={feedbackReason}
                onChange={(e) => setFeedbackReason(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setFeedbackOpen(false)}
                  className="rounded-lg px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-teal-600 px-3 py-1 text-xs font-semibold text-white hover:bg-teal-700"
                >
                  Submit &amp; Apply
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function EmailDetailDrawer(props) {
  const { email, onClose } = props;
  if (!email) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-email-subject"
      onClick={onClose}
    >
      <div
        className="animate-drawer-in h-full w-full max-w-2xl border-l border-slate-200 shadow-2xl dark:border-slate-800"
        onClick={(e) => e.stopPropagation()}
      >
        <DrawerInner key={email.id} {...props} />
      </div>
    </div>
  );
}
