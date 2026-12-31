import { describe, expect, it } from "vitest";
import {
  loadDefaultAgentInstructionsBundle,
  resolveDefaultAgentInstructionsBundleRole,
} from "./default-agent-instructions.js";

describe("default agent instructions", () => {
  it("tells the CEO to delegate execution work", async () => {
    const bundle = await loadDefaultAgentInstructionsBundle("ceo");
    expect(bundle["AGENTS.md"]).toMatch(/delegate execution work/i);
    expect(bundle["AGENTS.md"]).toMatch(/Marketing/);
    expect(bundle["AGENTS.md"]).toMatch(/Sales/);
  });

  it("tells a report to start assigned work", async () => {
    const bundle = await loadDefaultAgentInstructionsBundle("default");
    expect(bundle["AGENTS.md"]).toMatch(/assigned to you/i);
    expect(bundle["AGENTS.md"]).toMatch(/internal comments/i);
    expect(bundle["AGENTS.md"]).toMatch(/customer deliverables/i);
  });

  it("loads role-specific CTO and QA instructions", async () => {
    expect(resolveDefaultAgentInstructionsBundleRole("cto")).toBe("cto");
    expect(resolveDefaultAgentInstructionsBundleRole("qa")).toBe("qa");
    expect(resolveDefaultAgentInstructionsBundleRole("general")).toBe("default");
    const cto = await loadDefaultAgentInstructionsBundle("cto");
    expect(cto["AGENTS.md"]).toMatch(/website/i);
  });
});
