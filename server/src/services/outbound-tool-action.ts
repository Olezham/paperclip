const OUTBOUND_TOOL_NAME =
  /(^|[:._-])(send|publish|deploy|tweet|post_?message|send_?email|send_?message)([:._-]|$)|postmessage/i;

/** True when a Paperclip-controlled tool can send, publish, or deploy. */
export function isOutboundToolAction(toolName: string | null | undefined): boolean {
  return typeof toolName === "string" && OUTBOUND_TOOL_NAME.test(toolName.trim());
}
