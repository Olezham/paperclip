import { describe, expect, it, vi } from "vitest";
import { ensureDefaultAgentSkillsInstalled, unionDefaultSkillSelections } from "./default-agent-skills.js";
import { CAVEMAN_SKILL_KEY, PONYTAIL_SKILL_KEY } from "@paperclipai/shared";
import { conflict } from "../errors.js";

describe("unionDefaultSkillSelections", () => {
  it("adds missing default skills without dropping requested skills", () => {
    expect(unionDefaultSkillSelections(
      [{ key: "paperclipai/paperclip/paperclip", versionId: null }],
      [CAVEMAN_SKILL_KEY, PONYTAIL_SKILL_KEY],
    )).toEqual([
      { key: "paperclipai/paperclip/paperclip", versionId: null },
      { key: CAVEMAN_SKILL_KEY, versionId: null },
      { key: PONYTAIL_SKILL_KEY, versionId: null },
    ]);
  });

  it("leaves requested skills unchanged when defaults are off", () => {
    const requested = [{ key: "paperclipai/paperclip/paperclip", versionId: null }];
    expect(unionDefaultSkillSelections(requested, [])).toEqual(requested);
  });
});

describe("ensureDefaultAgentSkillsInstalled", () => {
  it("reuses a catalog skill when a concurrent install already created it", async () => {
    const installed = new Set<string>();
    const companySkills = {
      getByKey: vi.fn(async (_companyId: string, key: string) => (
        installed.has(key) ? { key } : null
      )),
      installFromCatalog: vi.fn(async () => {
        installed.add(CAVEMAN_SKILL_KEY);
        throw conflict(`A company skill with slug "caveman" already exists.`);
      }),
    };

    await expect(ensureDefaultAgentSkillsInstalled(
      companySkills,
      "company-1",
      [CAVEMAN_SKILL_KEY],
    )).resolves.toEqual([CAVEMAN_SKILL_KEY]);
    expect(companySkills.installFromCatalog).toHaveBeenCalledTimes(1);
  });
});
