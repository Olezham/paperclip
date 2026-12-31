import { describe, expect, it } from "vitest";
import { assertAgentIssueCreationAllowed } from "./agent-issue-creation-guard.js";

function queryResult(rows: unknown[]) {
  const result = Promise.resolve(rows) as Promise<unknown[]> & {
    from: () => typeof result;
    where: () => typeof result;
    orderBy: () => typeof result;
    limit: () => typeof result;
  };
  result.from = () => result;
  result.where = () => result;
  result.orderBy = () => result;
  result.limit = () => result;
  return result;
}

function dbFor(role: string, goalId: string | null) {
  let call = 0;
  return {
    select: () => {
      call += 1;
      if (call === 1) return queryResult([{ role }]);
      if (call === 2) return queryResult(goalId ? [{ id: goalId }] : []);
      if (call === 3) return queryResult([{ id: goalId }]);
      return queryResult([{ dayCount: 0, runCount: 0 }]);
    },
  };
}

describe("CEO issue creation guard", () => {
  it("rejects a CEO issue when no goal can be linked", async () => {
    await expect(assertAgentIssueCreationAllowed(dbFor("ceo", null) as never, {
      companyId: "company",
      agentId: "ceo",
      title: "Ship the homepage",
      description: "Done when the homepage is live.",
    })).rejects.toThrow(/goal/);
  });

  it("rejects a CEO audit issue even when a goal and done criterion are present", async () => {
    await expect(assertAgentIssueCreationAllowed(dbFor("ceo", "goal-1") as never, {
      companyId: "company",
      agentId: "ceo",
      goalId: "goal-1",
      title: "Audit open work",
      description: "Done when the audit is written.",
    })).rejects.toThrow(/audit/);
  });

  it("lets an engineer create an issue without the CEO guard", async () => {
    await expect(assertAgentIssueCreationAllowed(dbFor("engineer", null) as never, {
      companyId: "company",
      agentId: "eng",
      title: "Audit open work",
    })).resolves.toBeUndefined();
  });

  it("does not apply the busywork cap to an issue assigned to a report", async () => {
    await expect(assertAgentIssueCreationAllowed(dbFor("ceo", "goal-1") as never, {
      companyId: "company",
      agentId: "ceo",
      goalId: "goal-1",
      title: "Build the client website",
      description: "Done when the homepage is live.",
      assigneeAgentId: "cto",
    })).resolves.toBeUndefined();
  });
});
