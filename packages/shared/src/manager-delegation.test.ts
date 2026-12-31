import { describe, expect, it } from "vitest";
import {
  isWebsiteDeliverable,
  managerDoingReportWork,
  pickDelegateForWork,
  pickWebsiteReviewer,
} from "./manager-delegation.js";

const ceo = { id: "ceo", name: "CEO", role: "ceo", reportsTo: null, status: "idle" };
const cto = { id: "cto", name: "CTO", role: "cto", title: "CTO", reportsTo: "ceo", status: "idle" };
const marketing = {
  id: "mkt",
  name: "Marketing",
  role: "cmo",
  title: "Marketing",
  reportsTo: "ceo",
  status: "idle",
};
const sales = {
  id: "sales",
  name: "Sales",
  role: "general",
  title: "Sales",
  capabilities: "Sales proposals and client follow-up",
  reportsTo: "ceo",
  status: "idle",
};
const qa = { id: "qa", name: "QA", role: "qa", reportsTo: "cto", status: "idle" };

describe("manager delegation matching", () => {
  it("picks the CTO for website implementation work", () => {
    const match = pickDelegateForWork({
      managerId: "ceo",
      title: "Build the client website",
      agents: [ceo, cto, marketing, sales],
    });
    expect(match?.report.id).toBe("cto");
  });

  it("picks Marketing for hook and copy work", () => {
    const match = pickDelegateForWork({
      managerId: "ceo",
      title: "Write a homepage hook and campaign copy",
      agents: [ceo, cto, marketing, sales],
    });
    expect(match?.report.id).toBe("mkt");
  });

  it("picks Sales for proposal work", () => {
    const match = pickDelegateForWork({
      managerId: "ceo",
      title: "Draft the client sales proposal",
      agents: [ceo, cto, marketing, sales],
    });
    expect(match?.report.id).toBe("sales");
  });

  it("warns when a manager holds execution work a report should do", () => {
    const match = managerDoingReportWork({
      managerDelegationEnabled: true,
      assigneeAgentId: "ceo",
      status: "in_progress",
      title: "Build the client website",
      agents: [ceo, cto, marketing, sales],
    });
    expect(match?.report.id).toBe("cto");
  });

  it("stays quiet when delegation is turned off", () => {
    expect(managerDoingReportWork({
      managerDelegationEnabled: false,
      assigneeAgentId: "ceo",
      status: "todo",
      title: "Build the client website",
      agents: [ceo, cto],
    })).toBeNull();
  });

  it("does not recommend QA as the builder of a website", () => {
    expect(pickDelegateForWork({
      managerId: "cto",
      title: "Build the client website",
      agents: [ceo, cto, qa],
    })).toBeNull();
  });

  it("detects website deliverables and picks a reviewer who is not the builder", () => {
    expect(isWebsiteDeliverable("Launch the homepage", "")).toBe(true);
    expect(pickWebsiteReviewer({
      assigneeAgentId: "cto",
      agents: [ceo, cto, qa],
    })?.id).toBe("qa");
  });
});
