import type { Db } from "@paperclipai/db";
import { companies } from "@paperclipai/db";
import { eq } from "drizzle-orm";
import {
  resolveDefaultAgentSkillKeys,
  type AgentDesiredSkillEntry,
} from "@paperclipai/shared";
import {
  readPaperclipSkillSyncPreference,
  writePaperclipSkillSyncPreference,
} from "@paperclipai/adapter-utils/server-utils";
import { findActiveServerAdapter } from "../adapters/index.js";
import { resolveCatalogSkillReference } from "./skills-catalog.js";
import { HttpError, unprocessable } from "../errors.js";

type CompanySkillInstaller = {
  installFromCatalog: (
    companyId: string,
    input: { catalogSkillId: string },
  ) => Promise<unknown>;
  getByKey: (companyId: string, key: string) => Promise<{ key: string } | null>;
};

export function adapterSupportsSkillAssignment(adapterType: string): boolean {
  const adapter = findActiveServerAdapter(adapterType);
  return Boolean(adapter?.listSkills || adapter?.syncSkills);
}

export async function readCompanyDefaultAgentSkillKeys(db: Db, companyId: string): Promise<string[]> {
  const [company] = await db
    .select({ defaultAgentSkillKeys: companies.defaultAgentSkillKeys })
    .from(companies)
    .where(eq(companies.id, companyId));
  return resolveDefaultAgentSkillKeys(company?.defaultAgentSkillKeys);
}

export async function ensureDefaultAgentSkillsInstalled(
  companySkills: CompanySkillInstaller,
  companyId: string,
  keys: string[],
): Promise<string[]> {
  if (keys.length === 0) return [];
  const installed: string[] = [];
  for (const key of keys) {
    const catalog = resolveCatalogSkillReference(key);
    if (catalog.ambiguous) {
      throw unprocessable(`Default skill reference "${key}" is ambiguous.`);
    }
    if (catalog.skill) {
      const existing = await companySkills.getByKey(companyId, catalog.skill.key);
      if (!existing) {
        try {
          await companySkills.installFromCatalog(companyId, { catalogSkillId: catalog.skill.id });
        } catch (error) {
          // Concurrent hires can both miss the skill and race the catalog install.
          // The loser sees a slug conflict after the winner commits; reuse that row.
          if (!(error instanceof HttpError) || error.status !== 409) throw error;
          const raced = await companySkills.getByKey(companyId, catalog.skill.key);
          if (!raced) throw error;
        }
      }
      installed.push(catalog.skill.key);
      continue;
    }
    const existing = await companySkills.getByKey(companyId, key);
    if (!existing) {
      throw unprocessable(`Default skill "${key}" is not in the catalog or the company library.`);
    }
    installed.push(existing.key);
  }
  return installed;
}

export function unionDefaultSkillSelections(
  requested: AgentDesiredSkillEntry[] | undefined,
  defaultKeys: string[],
): AgentDesiredSkillEntry[] | undefined {
  if (defaultKeys.length === 0) return requested;
  const merged = new Map((requested ?? []).map((entry) => [entry.key, entry]));
  for (const key of defaultKeys) {
    if (!merged.has(key)) merged.set(key, { key, versionId: null });
  }
  return Array.from(merged.values());
}

export async function applyDefaultAgentSkillsToExistingAgents(
  db: Db,
  companySkills: CompanySkillInstaller,
  companyId: string,
  agents: Array<{
    id: string;
    adapterType: string;
    adapterConfig: Record<string, unknown> | null;
    status: string;
  }>,
  updateAgent: (id: string, adapterConfig: Record<string, unknown>) => Promise<unknown>,
): Promise<{
  skillKeys: string[];
  updatedAgentIds: string[];
  skippedAgentIds: string[];
}> {
  const skillKeys = await ensureDefaultAgentSkillsInstalled(
    companySkills,
    companyId,
    await readCompanyDefaultAgentSkillKeys(db, companyId),
  );
  const updatedAgentIds: string[] = [];
  const skippedAgentIds: string[] = [];

  for (const agent of agents) {
    if (agent.status === "terminated") {
      skippedAgentIds.push(agent.id);
      continue;
    }
    if (!adapterSupportsSkillAssignment(agent.adapterType) || skillKeys.length === 0) {
      skippedAgentIds.push(agent.id);
      continue;
    }
    const current = readPaperclipSkillSyncPreference(agent.adapterConfig ?? {});
    const currentKeys = new Set(current.desiredSkills);
    const missing = skillKeys.filter((key) => !currentKeys.has(key));
    if (missing.length === 0) {
      skippedAgentIds.push(agent.id);
      continue;
    }
    const nextEntries = [
      ...current.desiredSkillEntries,
      ...missing.map((key) => ({ key, versionId: null })),
    ];
    await updateAgent(agent.id, writePaperclipSkillSyncPreference(agent.adapterConfig ?? {}, nextEntries));
    updatedAgentIds.push(agent.id);
  }

  return { skillKeys, updatedAgentIds, skippedAgentIds };
}
