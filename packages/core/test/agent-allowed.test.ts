import assert from "node:assert/strict";
import { test } from "node:test";

import { claudeArgs } from "../src/index.ts";

const base = { cwd: "/copy", prompt: "", onActivity: () => {} };

// The values of one option, up to the next option.
function valuesOf(args: string[], option: string): string[] {
  const from = args.indexOf(option) + 1;
  const end = args.findIndex((arg, at) => at >= from && arg.startsWith("--"));
  return args.slice(from, end < 0 ? args.length : end);
}

test("every agent reads cards without its commands being judged; one that writes also commits", () => {
  const reader = valuesOf(
    claudeArgs({ ...base, readOnly: true }),
    "--allowedTools",
  );
  assert.ok(reader.includes("Bash(npx software-factory card show *)"));
  assert.ok(!reader.includes("Bash(git commit *)"));
  const writer = valuesOf(
    claudeArgs({ ...base, readOnly: false }),
    "--allowedTools",
  );
  assert.ok(writer.includes("Bash(git add *)"));
  assert.ok(writer.includes("Bash(git commit *)"));
  const disallowed = valuesOf(
    claudeArgs({ ...base, readOnly: false }),
    "--disallowedTools",
  );
  assert.ok(disallowed.includes("Bash(git push *)"));
});

test("its MCP servers' tools come first among what it may use", () => {
  const args = claudeArgs({
    ...base,
    readOnly: false,
    mcp: { name: "board", url: "http://127.0.0.1:1/mcp", headers: {} },
  });
  const allowed = valuesOf(args, "--allowedTools");
  assert.equal(allowed[0], "mcp__board");
  assert.ok(allowed.includes("Bash(git commit *)"));
});
