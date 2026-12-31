import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { agents, companies, type Db } from "@paperclipai/db";
import {
  isWebsiteDeliverable,
  managerDoingReportWork,
  pickWebsiteReviewer,
  WEBSITE_REVIEW_CHECKLIST,
  type DelegationAgentRef,
  type IssueExecutionPolicy,
} from "@paperclipai/shared";

export function applyWebsiteQualityReviewPolicy(input: {
  enabled?: boolean | null;
  title?: string | null;
  description?: string | null;
  assigneeAgentId?: string | null;
  assigneeUserId?: string | null;
  existingPolicy?: IssueExecutionPolicy | null;
  agents: readonly DelegationAgentRef[];
  humanApproverUserId?: string | null;
}): IssueExecutionPolicy | null {
  if (input.enabled === false) return input.existingPolicy ?? null;
  if (!isWebsiteDeliverable(input.title, input.description)) return input.existingPolicy ?? null;
  if (input.existingPolicy?.stages?.length) return input.existingPolicy;

  const reviewer = pickWebsiteReviewer({
    assigneeAgentId: input.assigneeAgentId,
    agents: input.agents,
  });
  if (!reviewer) return input.existingPolicy ?? null;

  const stages: IssueExecutionPolicy["stages"] = [
    {
      id: randomUUID(),
      type: "review",
      approvalsNeeded: 1,
      participants: [{ id: randomUUID(), type: "agent", agentId: reviewer.id }],
      checklist: [...WEBSITE_REVIEW_CHECKLIST],
    },
  ];
  const humanId = input.humanApproverUserId ?? input.assigneeUserId ?? null;
  if (humanId) {
    stages.push({
      id: randomUUID(),
      type: "approval",
      approvalsNeeded: 1,
      participants: [{ id: randomUUID(), type: "user", userId: humanId }],
    });
  }

  return {
    mode: input.existingPolicy?.mode ?? "normal",
    commentRequired: true,
    stages,
    maxReviewRounds: input.existingPolicy?.maxReviewRounds ?? 2,
    ...(input.existingPolicy?.requiredQualityReview
      ? { requiredQualityReview: input.existingPolicy.requiredQualityReview }
      : {}),
    ...(input.existingPolicy?.monitor ? { monitor: input.existingPolicy.monitor } : {}),
  };
}

async function loadCompanyAgents(db: Db, companyId: string): Promise<DelegationAgentRef[]> {
  return db
    .select({
      id: agents.id,
      name: agents.name,
      role: agents.role,
      title: agents.title,
      capabilities: agents.capabilities,
      reportsTo: agents.reportsTo,
      status: agents.status,
    })
    .from(agents)
    .where(eq(agents.companyId, companyId));
}

export async function applyCompanyWebsiteQualityReview(
  db: Db,
  input: {
    companyId: string;
    title?: string | null;
    description?: string | null;
    assigneeAgentId?: string | null;
    assigneeUserId?: string | null;
    existingPolicy?: IssueExecutionPolicy | null;
  },
): Promise<IssueExecutionPolicy | null> {
  const [company] = await db
    .select({
      websiteQualityReviewEnabled: companies.websiteQualityReviewEnabled,
      defaultResponsibleUserId: companies.defaultResponsibleUserId,
      defaultDecisionOwnerUserId: companies.defaultDecisionOwnerUserId,
    })
    .from(companies)
    .where(eq(companies.id, input.companyId));
  if (!company) return input.existingPolicy ?? null;
  return applyWebsiteQualityReviewPolicy({
    enabled: company.websiteQualityReviewEnabled,
    title: input.title,
    description: input.description,
    assigneeAgentId: input.assigneeAgentId,
    assigneeUserId: input.assigneeUserId,
    existingPolicy: input.existingPolicy,
    agents: await loadCompanyAgents(db, input.companyId),
    humanApproverUserId: company.defaultDecisionOwnerUserId ?? company.defaultResponsibleUserId,
  });
}

export async function buildIssueDelegationContext(
  db: Db,
  input: {
    companyId: string;
    assigneeAgentId?: string | null;
    status?: string | null;
    title?: string | null;
    description?: string | null;
  },
) {
  const [company] = await db
    .select({
      managerDelegationEnabled: companies.managerDelegationEnabled,
      websiteQualityReviewEnabled: companies.websiteQualityReviewEnabled,
    })
    .from(companies)
    .where(eq(companies.id, input.companyId));
  const companyAgents = await loadCompanyAgents(db, input.companyId);
  const match = managerDoingReportWork({
    managerDelegationEnabled: company?.managerDelegationEnabled,
    assigneeAgentId: input.assigneeAgentId,
    status: input.status,
    title: input.title,
    description: input.description,
    agents: companyAgents,
  });
  const reports = input.assigneeAgentId
    ? companyAgents.filter((agent) => agent.reportsTo === input.assigneeAgentId)
    : [];
  return {
    managerDelegationEnabled: company?.managerDelegationEnabled !== false,
    websiteQualityReviewEnabled: company?.websiteQualityReviewEnabled !== false,
    reports: reports.map((report) => ({
      id: report.id,
      name: report.name,
      role: report.role,
      title: report.title ?? null,
    })),
    suggestedDelegate: match
      ? { id: match.report.id, name: match.report.name, reason: match.reason }
      : null,
    instruction: match
      ? `This task is assigned to a manager. Delegate the execution work to ${match.report.name}. ${match.reason}.`
      : null,
  };
}
