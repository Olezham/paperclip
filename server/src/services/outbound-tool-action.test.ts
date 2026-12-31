import { describe, expect, it } from "vitest";
import { isOutboundToolAction } from "./outbound-tool-action.js";

describe("outbound tool actions", () => {
  it.each(["send_email", "gmail:send", "chat.postMessage", "publish_article", "deploy", "SLACK_SEND_MESSAGE"])(
    "requires approval for %s",
    (toolName) => {
      expect(isOutboundToolAction(toolName)).toBe(true);
    },
  );

  it.each(["search_messages", "list_deployments", "read_email", "create_draft"])(
    "leaves %s alone",
    (toolName) => {
      expect(isOutboundToolAction(toolName)).toBe(false);
    },
  );
});
