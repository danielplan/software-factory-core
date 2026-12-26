import assert from "node:assert/strict";
import { test } from "node:test";

import { sessionDigest } from "../src/extensions/factory/looking-back/traces.ts";

// The digest cut a refused page opening off before it said why (#722).
test("a page the browser would not open keeps its whole reason in the digest", () => {
  const reason = `Permission to use browser_navigate was refused. ${"Because of a rule. ".repeat(30)}The rule's name is at the end.`;
  const line = (type: string, content: unknown) =>
    JSON.stringify({ type, message: { content: [content] } });
  const session = (tool: string) =>
    [
      line("assistant", { type: "tool_use", id: "1", name: tool, input: {} }),
      line("user", {
        type: "tool_result",
        tool_use_id: "1",
        is_error: true,
        content: reason,
      }),
    ].join("\n");
  assert.ok(
    sessionDigest("a", session("mcp__browser__browser_navigate")).includes(
      reason,
    ),
  );
  assert.ok(!sessionDigest("a", session("Bash")).includes(reason));
});
