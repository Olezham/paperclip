import { describe, expect, it } from "vitest";
import {
  CAVEMAN_SKILL_KEY,
  DEFAULT_AGENT_SKILL_KEYS,
  PONYTAIL_SKILL_KEY,
  normalizeDefaultAgentSkillKeys,
  resolveDefaultAgentSkillKeys,
} from "./default-agent-skills.js";

describe("default agent skills", () => {
  it("defaults to Caveman and Ponytail", () => {
    expect(DEFAULT_AGENT_SKILL_KEYS).toEqual([CAVEMAN_SKILL_KEY, PONYTAIL_SKILL_KEY]);
    expect(resolveDefaultAgentSkillKeys(undefined)).toEqual([...DEFAULT_AGENT_SKILL_KEYS]);
    expect(resolveDefaultAgentSkillKeys(null)).toEqual([...DEFAULT_AGENT_SKILL_KEYS]);
  });

  it("keeps an explicit empty list so the setting can be turned off", () => {
    expect(resolveDefaultAgentSkillKeys([])).toEqual([]);
    expect(normalizeDefaultAgentSkillKeys([])).toEqual([]);
  });

  it("dedupes and drops invalid keys", () => {
    expect(normalizeDefaultAgentSkillKeys([
      CAVEMAN_SKILL_KEY,
      "  ",
      CAVEMAN_SKILL_KEY,
      "not a key",
      PONYTAIL_SKILL_KEY,
    ])).toEqual([CAVEMAN_SKILL_KEY, PONYTAIL_SKILL_KEY]);
  });
});
