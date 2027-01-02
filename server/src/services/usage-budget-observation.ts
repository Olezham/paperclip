import { and, eq, gte, lt, sql } from "drizzle-orm";
import { costEvents, heartbeatRuns, issues, type Db } from "@paperclipai/db";
import { budgetWindow, type ObservedSpend, type SpendPolicy } from "./budget-exposure.js";

function emptyObservation(policy: SpendPolicy, now: Date, total: number): ObservedSpend {
  const window = budgetWindow(policy.windowKind, now);
  const totalExact = `${Math.max(0, Math.floor(total))}.0000000`;
  return {
    windowStart: window.start,
    windowEnd: window.end,
    ledgerCents: totalExact,
    liveObservedCents: "0.0000000",
    effectiveHeldCents: "0.0000000",
    total: Math.max(0, Math.floor(total)),
    totalExact,
    pendingRunCount: 0,
    pendingTerminalRunCount: 0,
    unpricedEventCount: 0,
    unknownBrowserRunCount: 0,
  };
}

export async function observeUsageBudget(db: Db, policy: SpendPolicy, now = new Date()): Promise<ObservedSpend> {
  const window = budgetWindow(policy.windowKind, now);
  if (policy.metric === "billed_tokens") {
    const [row] = await db
      .select({
        total: sql<number>`coalesce(sum(${costEvents.inputTokens} + ${costEvents.outputTokens}), 0)`,
      })
      .from(costEvents)
      .where(and(
        eq(costEvents.companyId, policy.companyId),
        policy.scopeType === "agent" ? eq(costEvents.agentId, policy.scopeId) : undefined,
        policy.scopeType === "project" ? eq(costEvents.projectId, policy.scopeId) : undefined,
        gte(costEvents.occurredAt, window.start),
        lt(costEvents.occurredAt, window.end),
      ));
    return emptyObservation(policy, now, Number(row?.total ?? 0));
  }
  const [row] = await db
    .select({
      total: sql<number>`coalesce(sum(greatest(0, extract(epoch from (coalesce(${heartbeatRuns.finishedAt}, ${now.toISOString()}::timestamptz) - ${heartbeatRuns.startedAt})))), 0)`,
    })
    .from(heartbeatRuns)
    .leftJoin(issues, eq(issues.id, heartbeatRuns.issueId))
    .where(and(
      eq(heartbeatRuns.companyId, policy.companyId),
      policy.scopeType === "agent" ? eq(heartbeatRuns.agentId, policy.scopeId) : undefined,
      policy.scopeType === "project" ? eq(issues.projectId, policy.scopeId) : undefined,
      gte(heartbeatRuns.startedAt, window.start),
      lt(heartbeatRuns.startedAt, window.end),
    ));
  return emptyObservation(policy, now, Number(row?.total ?? 0));
}
