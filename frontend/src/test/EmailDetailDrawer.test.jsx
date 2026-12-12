import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import EmailDetailDrawer from "../components/EmailDetailDrawer";

const EMAIL = {
  id: "EML-101",
  senderName: "Ananya Sharma",
  senderEmail: "ananya@finscale.io",
  company: "FinScale Technologies",
  subject: "Production 503 Outage",
  body: "Webhook pipeline returning 503 errors.",
  receivedAt: "5 mins ago",
  classification: "Technical Issue",
  priority: "Critical",
  sentiment: "Urgent",
  confidence: 98,
  suggestedAction: "Escalate to SRE On-Call",
  aiSummary: "FinScale reports production 503 failures.",
  replyDraft: "Hi Ananya, we are investigating.",
  triaged: true,
  ticketId: "TKT-2041",
};

describe("EmailDetailDrawer", () => {
  it("displays AI summary, reply draft, and triggers re-triage and wrong-label feedback", async () => {
    const user = userEvent.setup();
    const onRetriageEmail = vi.fn();
    const onSubmitFeedback = vi.fn().mockResolvedValue({});
    const onSaveReply = vi.fn();

    render(
      <EmailDetailDrawer
        email={EMAIL}
        linkedTicket={{
          id: "TKT-2041",
          status: "In Progress",
          priority: "Critical",
          assignee: "Devika R.",
          slaDueAt: new Date(Date.now() + 600_000).toISOString(),
        }}
        nowMs={Date.now()}
        onClose={vi.fn()}
        onCreateTicket={vi.fn()}
        onUpdateEmail={vi.fn()}
        onAssignTicket={vi.fn()}
        onResolveTicket={vi.fn()}
        onSnoozeEmail={vi.fn()}
        onRetriageEmail={onRetriageEmail}
        onSaveReply={onSaveReply}
        onSubmitFeedback={onSubmitFeedback}
        isMutating={false}
      />
    );

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(
      screen.getByText(/FinScale reports production 503 failures/i)
    ).toBeInTheDocument();

    const textarea = screen.getByLabelText(/Editable AI Reply Draft/i);
    await user.clear(textarea);
    await user.type(textarea, "Updated reply");
    await user.click(screen.getByRole("button", { name: /Send Reply/i }));
    expect(onSaveReply).toHaveBeenCalledWith({
      emailId: "EML-101",
      replyDraft: "Updated reply",
      send: true,
    });

    await user.click(screen.getByRole("button", { name: /Re-triage/i }));
    expect(onRetriageEmail).toHaveBeenCalledWith(EMAIL);

    await user.click(screen.getByRole("button", { name: /Wrong label\?/i }));
    await user.type(
      screen.getByPlaceholderText(/Optional note for triage model/i),
      "Actually Security"
    );
    await user.click(screen.getByRole("button", { name: /Submit & Apply/i }));
    expect(onSubmitFeedback).toHaveBeenCalled();
  });
});
