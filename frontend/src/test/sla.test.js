import { describe, expect, it } from "vitest";
import { formatDuration, getSlaState } from "../utils/sla";

describe("SLA utility calculations", () => {
  it("formats durations clearly across minutes, hours, and days", () => {
    expect(formatDuration(125)).toBe("2m 05s");
    expect(formatDuration(3725)).toBe("1h 02m 05s");
    expect(formatDuration(90060)).toBe("1d 1h 01m");
  });

  it("returns green on_track, amber at_risk, and red breached states", () => {
    const now = Date.parse("2026-12-12T10:00:00Z");

    const onTrack = getSlaState(
      {
        status: "Pending",
        priority: "Medium",
        slaDueAt: new Date(now + 90 * 60_000).toISOString(),
      },
      now
    );
    expect(onTrack.state).toBe("on_track");
    expect(onTrack.text).toContain("left");

    const atRisk = getSlaState(
      {
        status: "In Progress",
        priority: "Critical",
        slaDueAt: new Date(now + 5 * 60_000).toISOString(),
      },
      now
    );
    expect(atRisk.state).toBe("at_risk");

    const breached = getSlaState(
      {
        status: "Pending",
        priority: "Critical",
        slaDueAt: new Date(now - 10 * 60_000).toISOString(),
      },
      now
    );
    expect(breached.state).toBe("breached");
    expect(breached.text).toContain("Breached");

    const resolved = getSlaState(
      {
        status: "Resolved",
        priority: "Critical",
        slaDueAt: new Date(now - 10 * 60_000).toISOString(),
      },
      now
    );
    expect(resolved.state).toBe("resolved");
    expect(resolved.text).toBe("Completed");
  });
});
