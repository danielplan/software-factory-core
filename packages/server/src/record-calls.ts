// Recording what an agent really sends (decision 0083): with FACTORY_RECORD
// set to a folder, every tool call an agent makes to the factory's own MCP
// servers (Doodle's, the Expert's, the support kobold's) is added, one line a
// call, to calls.jsonl there. `scripts/record-run.mjs` turns those into a
// recording in packages/server/test/recorded/, which the tests replay, so
// they get the values agents really send, not ones made up. Off unless the
// variable is set; nothing is recorded for the owner's own use.

import { appendFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

// The tool call in an MCP request, or null when it is not one.
export function toolCallIn(
  body: unknown,
): { tool: string; arguments: Record<string, unknown> } | null {
  const request = body as {
    method?: unknown;
    params?: { name?: unknown; arguments?: unknown };
  } | null;
  if (request?.method !== "tools/call") return null;
  const name = request.params?.name;
  if (typeof name !== "string") return null;
  const args = request.params?.arguments;
  return {
    tool: name,
    arguments:
      args && typeof args === "object" ? (args as Record<string, unknown>) : {},
  };
}

// Adds the call to the recording folder named by FACTORY_RECORD, if any.
export function recordCall(body: unknown, agent: string): void {
  const folder = process.env.FACTORY_RECORD;
  const call = toolCallIn(body);
  if (!folder || !call) return;
  mkdirSync(folder, { recursive: true });
  appendFileSync(
    join(folder, "calls.jsonl"),
    `${JSON.stringify({ at: new Date().toISOString(), agent, ...call })}\n`,
  );
}

// Why a recording must not be kept as it is, or null when nothing in it is
// private: an email address, a key or token, a web address with a password, a
// folder in a person's home. Recordings go into a public repository.
export function whyPrivate(text: string): string | null {
  const found: [string, RegExp][] = [
    ["an email address", /[\w.+-]{1,64}@[\w-]{1,63}\.[a-z]{2,}/i],
    ["a key or token", /\b(?:sk|ghp|gho|ghs|xox[bp]|AKIA)[-_A-Za-z0-9]{16,}/],
    ["a password in an address", /:\/\/[^\s/:@]{1,64}:[^\s/@]{1,64}@/],
    ["a folder in a person's home", /\/(?:Users|home)\/[a-z][\w.-]{0,40}\//i],
    [
      "a secret in a setting",
      /\b(?:token|secret|password|api[_-]?key)\s*[:=]\s*\S{6,}/i,
    ],
  ];
  const hit = found.find(([, pattern]) => pattern.test(text));
  return hit ? hit[0] : null;
}
