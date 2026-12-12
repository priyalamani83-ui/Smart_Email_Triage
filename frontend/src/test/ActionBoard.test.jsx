import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import ActionBoard from "../components/ActionBoard";

const SAMPLE_TICKETS = [
  {
    id: "TKT-101",
    emailId: "EML-1",
    title: "Outage in Mumbai webhook cluster",
    customer: "FinScale",
    classification: "Technical Issue",
    priority: "Critical",
    status: "Pending",
    assignee: "Devika R.",
    slaDueAt: new Date(Date.now() + 3_600_000).toISOString(),
    isOverdue: false,
  },
  {
    id: "TKT-102",
    emailId: "EML-2",
    title: "Invoice double charge reversal",
    customer: "BrightCart",
    classification: "Billing",
    priority: "High",
    status: "In Progress",
    assignee: "Neha P.",
    slaDueAt: new Date(Date.now() - 120_000).toISOString(),
    isOverdue: true,
  },
];

describe("ActionBoard", () => {
  it("renders New, In Progress, Waiting, and Resolved columns and toggles to Table view", async () => {
    const user = userEvent.setup();
    const onStatusChange = vi.fn();

    render(
      <ActionBoard
        tickets={SAMPLE_TICKETS}
        emails={[]}
        nowMs={Date.now()}
        onStatusChange={onStatusChange}
        onAssigneeChange={vi.fn()}
      />
    );

    expect(screen.getByTestId("kanban-col-new")).toBeInTheDocument();
    expect(screen.getByTestId("kanban-col-in-progress")).toBeInTheDocument();
    expect(screen.getByTestId("kanban-col-waiting")).toBeInTheDocument();
    expect(screen.getByTestId("kanban-col-resolved")).toBeInTheDocument();
    expect(screen.getByText("Outage in Mumbai webhook cluster")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Table/i }));
    expect(screen.getByRole("table")).toBeInTheDocument();
  });

  it("supports drag-and-drop status changes across columns", () => {
    const onStatusChange = vi.fn();
    render(
      <ActionBoard
        tickets={SAMPLE_TICKETS}
        emails={[]}
        nowMs={Date.now()}
        onStatusChange={onStatusChange}
        onAssigneeChange={vi.fn()}
      />
    );

    const cardTitle = screen.getByText("Outage in Mumbai webhook cluster");
    const card = cardTitle.closest("article");
    const resolvedCol = screen.getByTestId("kanban-col-resolved");

    fireEvent.dragStart(card);
    fireEvent.dragOver(resolvedCol);
    fireEvent.drop(resolvedCol);

    expect(onStatusChange).toHaveBeenCalledWith("TKT-101", "Resolved");
  });
});
