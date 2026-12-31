import { and, eq, gte, isNull, or, sql } from "drizzle-orm";
import { agents, goals, issues, projects, type Db } from "@paperclipai/db";
import { unprocessable } from "../errors.js";
import { getDefaultCompanyGoal } from "./goals.js";
import { resolveIssueGoalId } from "./issue-goal-fallback.js";

const MAX_ISSUES_PER_RUN = 3;
const MAX_ISSUES_PER_DAY = 8;
const GUARDED_ROLES = new Set(["ceo", "cto"]);
const META_TITLE = /\b(audit|triage|sweep|status review|assess readiness)\b/i;

export async function assertAgentIssueCreationAllowed(
  db: Db,
  input: {
    companyId: string;
    agentId: string;
    runId?: string | null;
    goalId?: string | null;
    projectId?: string | null;
    parentGoalId?: string | null;
    title?: string | null;
    description?: string | null;
    acceptanceCriteria?: string[] | null;
    assigneeAgentId?: string | null;
  },
) {
  const [agent] = await db
    .select({ role: agents.role })
    .from(agents)
    .where(and(eq(agents.id, input.agentId), eq(agents.companyId, input.companyId)));
  if (!agent || !GUARDED_ROLES.has(agent.role)) return;

  let projectGoalId: string | null = null;
  if (input.projectId) {
    const [project] = await db
      .select({ goalId: projects.goalId })
      .from(projects)
      .where(and(eq(projects.id, input.projectId), eq(projects.companyId, input.companyId)));
    projectGoalId = project?.goalId ?? null;
  }
  const defaultGoal = input.goalId || input.projectId || input.parentGoalId
    ? null
    : await getDefaultCompanyGoal(db, input.companyId);
  const goalId = resolveIssueGoalId({
    projectId: input.projectId,
    goalId: input.goalId ?? input.parentGoalId,
    projectGoalId,
    defaultGoalId: defaultGoal?.id ?? null,
  });
  if (!goalId) {
    throw unprocessable("A CEO or manager issue must link to a goal.");
  }
  const [goal] = await db
    .select({ id: goals.id })
    .from(goals)
    .where(and(eq(goals.id, goalId), eq(goals.companyId, input.companyId)));
  if (!goal) {
    throw unprocessable("A CEO or manager issue must link to a goal in this company.");
  }

  const criteria = (input.acceptanceCriteria ?? []).map((item) => item.trim()).filter(Boolean);
  const description = input.description ?? "";
  if (criteria.length === 0 && !/\bdone when\b/i.test(description)) {
    throw unprocessable("A CEO or manager issue must include a concrete done criterion.");
  }
  if (META_TITLE.test(input.title ?? "")) {
    throw unprocessable("A CEO or manager issue must advance the goal. Do not create audit, triage, or sweep issues unless the board asked for that review.");
  }

  const delegatedToReport = Boolean(input.assigneeAgentId && input.assigneeAgentId !== input.agentId);
  if (delegatedToReport) return;

  const dayStart = new Date();
  dayStart.setUTCHours(0, 0, 0, 0);
  const [{ dayCount }] = await db
    .select({ dayCount: sql<number>`count(*)` })
    .from(issues)
    .where(and(
      eq(issues.companyId, input.companyId),
      eq(issues.createdByAgentId, input.agentId),
      gte(issues.createdAt, dayStart),
      or(isNull(issues.assigneeAgentId), eq(issues.assigneeAgentId, input.agentId)),
    ));
  if (Number(dayCount) >= MAX_ISSUES_PER_DAY) {
    throw unprocessable(`This CEO or manager already created ${MAX_ISSUES_PER_DAY} issues today.`);
  }
  if (input.runId) {
    const [{ runCount }] = await db
      .select({ runCount: sql<number>`count(*)` })
      .from(issues)
      .where(and(
        eq(issues.companyId, input.companyId),
        eq(issues.createdByAgentId, input.agentId),
        eq(issues.originRunId, input.runId),
        or(isNull(issues.assigneeAgentId), eq(issues.assigneeAgentId, input.agentId)),
      ));
    if (Number(runCount) >= MAX_ISSUES_PER_RUN) {
      throw unprocessable(`This heartbeat already created ${MAX_ISSUES_PER_RUN} issues.`);
    }
  }
}
