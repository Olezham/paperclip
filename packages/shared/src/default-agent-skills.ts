export const CAVEMAN_SKILL_KEY = "paperclipai/bundled/paperclip-operations/caveman";
export const PONYTAIL_SKILL_KEY = "paperclipai/bundled/software-development/ponytail";

export const DEFAULT_AGENT_SKILL_KEYS = [
  CAVEMAN_SKILL_KEY,
  PONYTAIL_SKILL_KEY,
] as const;

export const DEFAULT_AGENT_SKILL_OPTIONS = [
  {
    key: CAVEMAN_SKILL_KEY,
    label: "Caveman",
    hint: "Terse internal comments, status updates, and manager reports.",
  },
  {
    key: PONYTAIL_SKILL_KEY,
    label: "Ponytail",
    hint: "Smallest complete code change. Website quality still wins.",
  },
] as const;

const SKILL_KEY_PATTERN = /^[a-z0-9]+(?:[/:._-][a-z0-9]+)*$/i;

export function normalizeDefaultAgentSkillKeys(value: unknown): string[] {
  if (!Array.isArray(value)) return [...DEFAULT_AGENT_SKILL_KEYS];
  const keys: string[] = [];
  const seen = new Set<string>();
  for (const entry of value) {
    if (typeof entry !== "string") continue;
    const key = entry.trim();
    if (!key || seen.has(key) || !SKILL_KEY_PATTERN.test(key)) continue;
    seen.add(key);
    keys.push(key);
  }
  return keys;
}

export function resolveDefaultAgentSkillKeys(value: unknown): string[] {
  if (value === undefined || value === null) return [...DEFAULT_AGENT_SKILL_KEYS];
  return normalizeDefaultAgentSkillKeys(value);
}
