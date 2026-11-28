import { describe, expect, it } from "vitest";

import {
  demoPersonnel,
  demoReports,
  getSlaInfo,
  issueCategories,
  type IssueReport,
} from "@/lib/facilitycare";
import { getPersonnelMatches, matchingPresets, planBatchAutoMatches } from "@/lib/matching";
import { analyzeIssueDraft } from "@/lib/triage";

describe("Intelligent reporting triage", () => {
  it("classifies category, urgency, and duplicate open issues from draft text", () => {
    const analysis = analyzeIssueDraft(
      {
        title: "Electrical outlet sparks near desk",
        description: "The outlet beside the desk is loose and sparks when plugged in.",
        building: "Building A",
        location: "Room 204",
      },
      demoReports,
      demoPersonnel,
      [...issueCategories],
    );

    expect(analysis.suggestedCategory?.category).toBe("Electrical");
    expect(analysis.suggestedCategory?.confidence).toBeGreaterThan(60);
    expect(analysis.suggestedPriority?.priority).toBe("Urgent");
    expect(analysis.duplicates.length).toBeGreaterThan(0);
    expect(analysis.duplicates[0]?.report.id).toBe("FC-2026-008");
    expect(analysis.duplicates[0]?.sameLocation).toBe(true);
  });

  it("detects plumbing leaks and previews matching specialists", () => {
    const analysis = analyzeIssueDraft(
      {
        title: "Leaking toilet pipe",
        description: "Water is dripping continuously from the pipe behind the sink.",
        building: "Building B",
        location: "Comfort Room",
      },
      demoReports,
      demoPersonnel,
      [...issueCategories],
    );

    expect(analysis.suggestedCategory?.category).toBe("Plumbing");
    expect(analysis.specialistPreview.availableCount).toBeGreaterThanOrEqual(1);
    expect(analysis.specialistPreview.topMatchName).toBe("Ana Villanueva");
  });
});

describe("Multi-criteria personnel matching algorithm", () => {
  it("ranks eligible domain specialists first and flags unavailable staff", () => {
    const electricalUrgent = demoReports.find((r) => r.id === "FC-2026-008")!;
    const matches = getPersonnelMatches(electricalUrgent, demoPersonnel, demoReports);

    expect(matches[0]?.personnel.id).toBe("PER-001"); // Juan Dela Cruz: Electrician, Available, Building A
    expect(matches[0]?.eligible).toBe(true);
    expect(matches[0]?.reasons.length).toBeGreaterThan(0);

    const unavailableElectrician = matches.find((m) => m.personnel.id === "PER-003");
    expect(unavailableElectrician?.eligible).toBe(false);
    expect(unavailableElectrician?.warnings.some((w) => w.includes("Unavailable"))).toBe(true);
  });

  it("respects custom matching weight presets and plans batch auto-matches", () => {
    const plan = planBatchAutoMatches(demoReports, demoPersonnel, matchingPresets.balanced.weights);
    const pendingUnassigned = demoReports.filter((r) => r.status === "Pending" && !r.assignedPersonnelId);

    expect(plan.length).toBe(pendingUnassigned.length);
    for (const assignment of plan) {
      expect(assignment.score).toBeGreaterThan(0);
      expect(assignment.reasons.length).toBeGreaterThan(0);
    }
  });
});

describe("SLA and status tracking", () => {
  it("computes On Track, Due Soon, Overdue, and Met SLA states accurately", () => {
    const base: IssueReport = {
      ...demoReports[0]!,
      priority: "Urgent", // 24h SLA
      status: "Pending",
      submittedAt: "2026-11-26T00:00:00.000Z",
      resolvedAt: null,
    };

    expect(getSlaInfo(base, new Date("2026-11-26T06:00:00.000Z").getTime()).status).toBe("On Track");
    expect(getSlaInfo(base, new Date("2026-11-26T20:00:00.000Z").getTime()).status).toBe("Due Soon");
    expect(getSlaInfo(base, new Date("2026-11-27T04:00:00.000Z").getTime()).status).toBe("Overdue");

    const resolvedOnTime: IssueReport = {
      ...base,
      status: "Resolved",
      resolvedAt: "2026-11-26T12:00:00.000Z",
    };
    expect(getSlaInfo(resolvedOnTime).status).toBe("Met");

    const resolvedLate: IssueReport = {
      ...base,
      status: "Resolved",
      resolvedAt: "2026-11-28T12:00:00.000Z",
    };
    expect(getSlaInfo(resolvedLate).status).toBe("Closed Late");
  });
});
