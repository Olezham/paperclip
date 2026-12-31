import { describe, expect, it } from "vitest";
import { unionDefaultSkillSelections } from "./default-agent-skills.js";
import { CAVEMAN_SKILL_KEY, PONYTAIL_SKILL_KEY } from "@paperclipai/shared";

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
