import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import StatsCards from "../components/StatsCards";
import { SlaTimerBadge } from "../components/Badges";

describe("StatsCards & SlaTimerBadge", () => {
  it("renders all four KPI cards and handles navigation click", async () => {
    const user = userEvent.setup();
    const onCardClick = vi.fn();

    render(
      <StatsCards
        totalEmails={12}
        unreadEmails={4}
        criticalOpen={3}
        slaBreached={2}
        avgResponseMinutes={26}
        onCardClick={onCardClick}
      />
    );

    expect(screen.getByText("Total Emails")).toBeInTheDocument();
    expect(screen.getByText("12")).toBeInTheDocument();
    expect(screen.getByText("Critical Open")).toBeInTheDocument();
    expect(screen.getByText("SLA Breached")).toBeInTheDocument();
    expect(screen.getByText("Avg Response Time")).toBeInTheDocument();
    expect(screen.getByText("26m")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Critical Open/i }));
    expect(onCardClick).toHaveBeenCalledWith("/inbox?priority=Critical", "critical");
  });

  it("renders breached SLA badge with red styling and label", () => {
    const now = Date.now();
    render(
      <SlaTimerBadge
        ticket={{
          id: "TKT-1",
          status: "Pending",
          priority: "Critical",
          slaDueAt: new Date(now - 125_000).toISOString(),
        }}
        nowMs={now}
      />
    );

    const badge = screen.getByLabelText(/SLA status: Breached 2m 05s/i);
    expect(badge).toBeInTheDocument();
    expect(badge.className).toContain("rose");
  });
});
