import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { agents, companies, costEvents, createDb, heartbeatRuns } from "@paperclipai/db";
import { startEmbeddedPostgresTestDatabase } from "../__tests__/helpers/embedded-postgres.js";
import { computeObservedSpend } from "./budget-exposure.js";
import { budgetService } from "./budgets.js";

describe("subscription usage budgets", () => {
  let temporary: Awaited<ReturnType<typeof startEmbeddedPostgresTestDatabase>>;
  let db: ReturnType<typeof createDb>;
  const companyId = randomUUID();
  const agentId = randomUUID();

  beforeAll(async () => {
    temporary = await startEmbeddedPostgresTestDatabase("usage-budget-");
    db = createDb(temporary.connectionString);
    await db.insert(companies).values({ id: companyId, name: "Usage budget", issuePrefix: "UBG" });
    await db.insert(agents).values({ id: agentId, companyId, name: "Designer", adapterType: "codex_local" });
    const now = new Date();
    await db.insert(costEvents).values({
      companyId,
      agentId,
      provider: "openai",
      biller: "openai",
      billingType: "subscription",
      model: "gpt-6.1-sol",
      inputTokens: 1200,
      outputTokens: 300,
      costCents: 0,
      occurredAt: now,
    });
    await db.insert(heartbeatRuns).values({
      companyId,
      agentId,
      invocationSource: "assignment",
      status: "succeeded",
      startedAt: new Date(now.getTime() - 90_000),
      finishedAt: now,
    });
  });

  afterAll(async () => {
    await temporary?.cleanup();
  });

  it("counts subscription tokens and runtime even when cost is zero", async () => {
    const tokens = await computeObservedSpend(db, {
      companyId, scopeType: "agent", scopeId: agentId, windowKind: "calendar_month_utc", metric: "billed_tokens",
    });
    const runtime = await computeObservedSpend(db, {
      companyId, scopeType: "company", scopeId: companyId, windowKind: "calendar_month_utc", metric: "runtime_seconds",
    });
    expect(tokens.total).toBe(1500);
    expect(runtime.total).toBeGreaterThanOrEqual(90);
  });

  it("hard-stops new work when a token cap is reached", async () => {
    const budgets = budgetService(db);
    await budgets.upsertPolicy(companyId, {
      scopeType: "agent",
      scopeId: agentId,
      metric: "billed_tokens",
      windowKind: "calendar_month_utc",
      amount: 1000,
      hardStopEnabled: true,
    }, null);
    const block = await budgets.getInvocationBlock(companyId, agentId);
    expect(block?.reason).toMatch(/budget hard-stop/i);
  });
});
