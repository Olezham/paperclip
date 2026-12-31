import { describe, expect, it } from "vitest";
import {
  createCompanySchema,
  interactionResolverGovernanceSchema,
  updateCompanyBrandingSchema,
  updateCompanySchema,
} from "./company.js";
import { portabilityCompanyManifestEntrySchema } from "./company-portability.js";

describe("company schemas without the retired settings", () => {
  it("strips brandColor and attachmentMaxBytes from a create payload", () => {
    const parsed = createCompanySchema.parse({
      name: "Acme",
      brandColor: "#123456",
      attachmentMaxBytes: 25_000_000,
    });

    expect(parsed).not.toHaveProperty("brandColor");
    expect(parsed).not.toHaveProperty("attachmentMaxBytes");
    expect(parsed.name).toBe("Acme");
  });

  it("accepts a company agent limit", () => {
    expect(updateCompanySchema.parse({ maxAgents: 8 })).toEqual({ maxAgents: 8 });
    expect(updateCompanySchema.safeParse({ maxAgents: 0 }).success).toBe(false);
  });

  it("accepts manager delegation and website review settings", () => {
    expect(updateCompanySchema.parse({
      managerDelegationEnabled: false,
      websiteQualityReviewEnabled: true,
    })).toEqual({
      managerDelegationEnabled: false,
      websiteQualityReviewEnabled: true,
    });
  });

  it("accepts default agent skill keys, including an empty list", () => {
    expect(updateCompanySchema.parse({
      defaultAgentSkillKeys: [
        "paperclipai/bundled/paperclip-operations/caveman",
        "paperclipai/bundled/software-development/ponytail",
      ],
    })).toEqual({
      defaultAgentSkillKeys: [
        "paperclipai/bundled/paperclip-operations/caveman",
        "paperclipai/bundled/software-development/ponytail",
      ],
    });
    expect(updateCompanySchema.parse({ defaultAgentSkillKeys: [] })).toEqual({
      defaultAgentSkillKeys: [],
    });
  });

  it("strips brandColor and attachmentMaxBytes from an update payload", () => {
    const parsed = updateCompanySchema.parse({
      description: "Updated",
      brandColor: "#123456",
      attachmentMaxBytes: 25_000_000,
    });

    expect(parsed).not.toHaveProperty("brandColor");
    expect(parsed).not.toHaveProperty("attachmentMaxBytes");
    expect(parsed.description).toBe("Updated");
  });

  it("rejects brandColor on the strict branding schema", () => {
    const result = updateCompanyBrandingSchema.safeParse({
      name: "Acme",
      brandColor: "#123456",
    });

    expect(result.success).toBe(false);
  });

  it("still accepts the remaining branding fields", () => {
    const result = updateCompanyBrandingSchema.safeParse({
      name: "Acme",
      description: null,
      logoAssetId: "11111111-1111-4111-8111-111111111111",
    });

    expect(result.success).toBe(true);
  });

  it("requires at least one branding field", () => {
    expect(updateCompanyBrandingSchema.safeParse({}).success).toBe(false);
  });
});

describe("portability company manifest tolerance", () => {
  it("accepts a legacy manifest entry carrying the retired keys and ignores them", () => {
    const parsed = portabilityCompanyManifestEntrySchema.parse({
      path: "company.md",
      name: "Acme",
      description: null,
      brandColor: "#5c5fff",
      logoPath: null,
      attachmentMaxBytes: 25_000_000,
      requireBoardApprovalForNewAgents: false,
    });

    expect(parsed).not.toHaveProperty("brandColor");
    expect(parsed).not.toHaveProperty("attachmentMaxBytes");
    expect(parsed.name).toBe("Acme");
  });
});

describe("interactionResolverGovernanceSchema", () => {
  it("accepts connection_intent defaultPolicy and cap overrides", () => {
    const governance = {
      connection_intent: {
        defaultPolicy: "not_creator" as const,
        cap: "human_only" as const,
      },
    };

    expect(interactionResolverGovernanceSchema.parse(governance)).toEqual(governance);
    expect(
      updateCompanySchema.parse({
        interactionResolverGovernance: {
          connection_intent: { cap: "human_only" },
        },
      }),
    ).toEqual({
      interactionResolverGovernance: {
        connection_intent: { cap: "human_only" },
      },
    });
  });

  it("still rejects unknown interaction kinds", () => {
    const result = interactionResolverGovernanceSchema.safeParse({
      unknown_kind: { cap: "human_only" },
    });

    expect(result.success).toBe(false);
  });
});
