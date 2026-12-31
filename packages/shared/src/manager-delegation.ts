export interface DelegationAgentRef {
  id: string;
  name: string;
  role: string;
  title?: string | null;
  capabilities?: string | null;
  reportsTo?: string | null;
  status?: string | null;
}

export interface ManagerDelegationMatch {
  report: DelegationAgentRef;
  reason: string;
}

const INACTIVE_STATUSES = new Set(["paused", "terminated", "pending_approval"]);

const WEBSITE_PATTERN =
  /\b(website|web site|landing page|home ?page|marketing site|brochure site|web design|site redesign)\b/i;

const ENGINEERING_PATTERN =
  /\b(website|web site|frontend|front-end|backend|code|implement|build|deploy|bug|api|app|site)\b/i;

const MARKETING_PATTERN =
  /\b(marketing|copy|hook|headline|brand|seo|campaign|content|positioning|audience)\b/i;

const SALES_PATTERN =
  /\b(sales|proposal|pricing|lead|pipeline|outreach|client pitch|quote)\b/i;

const REVIEW_PATTERN =
  /\b(review|qa|quality|screenshot|accept)\b/i;

function agentText(agent: DelegationAgentRef): string {
  return `${agent.role} ${agent.title ?? ""} ${agent.name} ${agent.capabilities ?? ""}`.toLowerCase();
}

function isActiveReport(agent: DelegationAgentRef): boolean {
  return !agent.status || !INACTIVE_STATUSES.has(agent.status);
}

export function isWebsiteDeliverable(title?: string | null, description?: string | null): boolean {
  return WEBSITE_PATTERN.test(`${title ?? ""}\n${description ?? ""}`);
}

export function listDirectReports(
  managerId: string,
  agents: readonly DelegationAgentRef[],
): DelegationAgentRef[] {
  return agents.filter((agent) => agent.reportsTo === managerId && isActiveReport(agent));
}

function scoreReport(report: DelegationAgentRef, workText: string): { score: number; reason: string } {
  const text = agentText(report);
  let score = 0;
  let reason = `${report.name} reports to this manager`;

  if (WEBSITE_PATTERN.test(workText) || ENGINEERING_PATTERN.test(workText)) {
    if (/\b(designer|design)\b/.test(text) && WEBSITE_PATTERN.test(workText)) {
      score += 8;
      reason = `${report.name} owns design work`;
    }
    if (/\b(cto|engineer|devops|developer)\b/.test(text)) {
      score += 6;
      reason = `${report.name} owns engineering work`;
    }
  }
  if (MARKETING_PATTERN.test(workText) && /\b(cmo|marketing|brand|content)\b/.test(text)) {
    score += 7;
    reason = `${report.name} owns marketing work`;
  }
  if (SALES_PATTERN.test(workText) && /\b(sales|account|revenue)\b/.test(text)) {
    score += 7;
    reason = `${report.name} owns sales work`;
  }
  if (REVIEW_PATTERN.test(workText) && /\b(qa|review|quality)\b/.test(text)) {
    score += 7;
    reason = `${report.name} owns review work`;
  }
  if (score === 0 && report.role !== "ceo") score = 1;
  return { score, reason };
}

export function pickDelegateForWork(input: {
  managerId: string;
  title?: string | null;
  description?: string | null;
  agents: readonly DelegationAgentRef[];
}): ManagerDelegationMatch | null {
  const reports = listDirectReports(input.managerId, input.agents);
  if (reports.length === 0) return null;
  const workText = `${input.title ?? ""}\n${input.description ?? ""}`;
  let best: ManagerDelegationMatch | null = null;
  let bestScore = 0;
  for (const report of reports) {
    const scored = scoreReport(report, workText);
    if (scored.score > bestScore) {
      bestScore = scored.score;
      best = { report, reason: scored.reason };
    }
  }
  return best;
}

export function managerDoingReportWork(input: {
  managerDelegationEnabled?: boolean | null;
  assigneeAgentId?: string | null;
  status?: string | null;
  title?: string | null;
  description?: string | null;
  agents: readonly DelegationAgentRef[];
}): ManagerDelegationMatch | null {
  if (input.managerDelegationEnabled === false) return null;
  if (!input.assigneeAgentId) return null;
  if (input.status === "done" || input.status === "cancelled" || input.status === "in_review") return null;
  const assignee = input.agents.find((agent) => agent.id === input.assigneeAgentId);
  if (!assignee) return null;
  return pickDelegateForWork({
    managerId: assignee.id,
    title: input.title,
    description: input.description,
    agents: input.agents,
  });
}

export const WEBSITE_REVIEW_CHECKLIST = [
  "Hero has a specific hook for this client, not a generic slogan",
  "Primary call to action is visible on desktop and mobile",
  "Required sections are present: hero, offer, proof, and contact or CTA",
  "Mobile layout at 390px has no overflow and keeps tap targets usable",
  "Desktop layout at 1280px uses real imagery or intentional illustration",
  "Copy matches the client offer and does not ship placeholder text",
] as const;

export function pickWebsiteReviewer(input: {
  assigneeAgentId?: string | null;
  agents: readonly DelegationAgentRef[];
}): DelegationAgentRef | null {
  const candidates = input.agents.filter((agent) =>
    agent.id !== input.assigneeAgentId && isActiveReport(agent),
  );
  const rank = (agent: DelegationAgentRef) => {
    const text = agentText(agent);
    if (/\bqa\b/.test(text)) return 4;
    if (/\b(designer|design)\b/.test(text)) return 3;
    if (/\b(cto|engineer)\b/.test(text)) return 2;
    if (/\bceo\b/.test(text)) return 1;
    return 0;
  };
  return [...candidates].sort((a, b) => rank(b) - rank(a))[0] ?? null;
}
