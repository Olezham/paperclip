import { describe, expect, it } from "vitest";
import { applyWebsiteQualityReviewPolicy } from "./website-quality-review.js";

const agents = [
  { id: "ceo", name: "CEO", role: "ceo", reportsTo: null, status: "idle" },
  { id: "cto", name: "CTO", role: "cto", reportsTo: "ceo", status: "idle" },
  { id: "qa", name: "QA", role: "qa", reportsTo: "cto", status: "idle" },
];

describe("website quality review policy", () => {
  it("adds a review stage and checklist for website work", () => {
    const policy = applyWebsiteQualityReviewPolicy({
      enabled: true,
      title: "Build the client website",
      assigneeAgentId: "cto",
      agents,
      humanApproverUserId: "user-1",
    });
    expect(policy?.stages[0]?.type).toBe("review");
    expect(policy?.stages[0]?.participants[0]?.agentId).toBe("qa");
    expect(policy?.stages[0]?.checklist?.length).toBeGreaterThan(3);
    expect(policy?.stages[1]?.type).toBe("approval");
    expect(policy?.maxReviewRounds).toBe(2);
  });

  it("leaves non-website work unchanged", () => {
    expect(applyWebsiteQualityReviewPolicy({
      enabled: true,
      title: "Write the weekly sales report",
      assigneeAgentId: "ceo",
      agents,
    })).toBeNull();
  });

  it("keeps authorization fields when it adds website review stages", () => {
    const policy = applyWebsiteQualityReviewPolicy({
      enabled: true,
      title: "Build the client website",
      assigneeAgentId: "cto",
      agents,
      existingPolicy: {
        mode: "normal",
        commentRequired: true,
        stages: [],
        authorizationPolicy: { trustPreset: "low_trust_review" } as never,
        reviewPreset: { kind: "low_trust" } as never,
      },
    });
    expect(policy?.authorizationPolicy).toEqual({ trustPreset: "low_trust_review" });
    expect(policy?.reviewPreset).toEqual({ kind: "low_trust" });
    expect(policy?.stages[0]?.type).toBe("review");
  });

  it("does nothing when the company turns website review off", () => {
    expect(applyWebsiteQualityReviewPolicy({
      enabled: false,
      title: "Build the client website",
      assigneeAgentId: "cto",
      agents,
    })).toBeNull();
  });
});
