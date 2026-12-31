import { and, eq } from "drizzle-orm";
import { agents, type Db } from "@paperclipai/db";
import { createAgentLifecycle } from "./agent-lifecycle.js";

export const PROVIDER_QUOTA_PAUSE_REASON = "provider_quota";
const PROVIDER_QUOTA_PAUSE_AFTER_MS = 2 * 60 * 60_000;

function holdUntil(metadata: Record<string, unknown> | null | undefined): Date | null {
  const raw = metadata?.providerQuotaHoldUntil;
  if (typeof raw !== "string") return null;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export async function pauseAgentForProviderQuota(
  db: Db,
  input: { companyId: string; agentId: string; retryAt: Date; parsedResetTime: boolean; now?: Date },
) {
  const now = input.now ?? new Date();
  if (!input.parsedResetTime || input.retryAt.getTime() - now.getTime() < PROVIDER_QUOTA_PAUSE_AFTER_MS) return;
  const [agent] = await db
    .select({ id: agents.id, status: agents.status, pauseReason: agents.pauseReason, metadata: agents.metadata })
    .from(agents)
    .where(and(eq(agents.id, input.agentId), eq(agents.companyId, input.companyId)));
  if (!agent || agent.status === "terminated" || agent.status === "pending_approval") return;
  if (agent.pauseReason && agent.pauseReason !== PROVIDER_QUOTA_PAUSE_REASON && agent.status === "paused") return;
  const metadata = { ...(agent.metadata ?? {}), providerQuotaHoldUntil: input.retryAt.toISOString() };
  await db.update(agents).set({ metadata, updatedAt: now }).where(and(eq(agents.id, agent.id), eq(agents.companyId, input.companyId)));
  if (agent.status !== "paused" || agent.pauseReason !== PROVIDER_QUOTA_PAUSE_REASON) {
    await createAgentLifecycle(db).pauseAgent(agent.id, PROVIDER_QUOTA_PAUSE_REASON);
  }
}

export async function resumeAgentAfterProviderQuotaHold(
  db: Db,
  input: { companyId: string; agentId: string; now?: Date },
) {
  const now = input.now ?? new Date();
  const [agent] = await db
    .select({ id: agents.id, pauseReason: agents.pauseReason, metadata: agents.metadata })
    .from(agents)
    .where(and(eq(agents.id, input.agentId), eq(agents.companyId, input.companyId)));
  if (!agent || agent.pauseReason !== PROVIDER_QUOTA_PAUSE_REASON) return;
  const until = holdUntil(agent.metadata);
  if (until && until.getTime() > now.getTime()) return;
  const metadata = { ...(agent.metadata ?? {}) };
  delete metadata.providerQuotaHoldUntil;
  await db.update(agents).set({ metadata, updatedAt: now }).where(and(eq(agents.id, agent.id), eq(agents.companyId, input.companyId)));
  await createAgentLifecycle(db).resumeAgent(agent.id, PROVIDER_QUOTA_PAUSE_REASON);
}
