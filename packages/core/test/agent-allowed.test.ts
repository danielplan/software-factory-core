import assert from "node:assert/strict";
import { test } from "node:test";

import { claudeArgs, resultOf } from "../src/index.ts";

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

test("one that writes sets up a demo case unjudged, and still may not push or use gh", () => {
  const args = claudeArgs({ ...base, readOnly: false });
  const allowed = valuesOf(args, "--allowedTools");
  assert.ok(allowed.includes("Bash(npm run demo:case)"));
  assert.ok(allowed.includes("Bash(npm run demo:case -- *)"));
  // Only after `--`, so nothing is told to npm itself.
  assert.ok(!allowed.includes("Bash(npm run demo:case *)"));
  const refused = valuesOf(args, "--disallowedTools");
  for (const rule of ["Bash(git push *)", "Bash(gh *)", "Bash(git push)"])
    assert.ok(refused.includes(rule));
  const reader = claudeArgs({ ...base, readOnly: true });
  assert.ok(!reader.some((arg) => arg.includes("demo:case")));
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

test("an agent may be given more commands to run unjudged, after the ones every agent has", () => {
  const allowed = valuesOf(
    claudeArgs({ ...base, readOnly: true, allow: ["Bash(npm *)"] }),
    "--allowedTools",
  );
  assert.ok(allowed.includes("Bash(npm *)"));
  assert.ok(allowed.includes("Bash(npx software-factory card show *)"));
});

test("an agent never pushes with the folder named first either", () => {
  const disallowed = valuesOf(
    claudeArgs({ ...base, readOnly: false }),
    "--disallowedTools",
  );
  assert.ok(disallowed.includes("Bash(git -C * push *)"));
});

test("no agent waits with sleep, whether it writes or only reads", () => {
  for (const readOnly of [true, false]) {
    const disallowed = valuesOf(
      claudeArgs({ ...base, readOnly }),
      "--disallowedTools",
    );
    assert.ok(disallowed.includes("Bash(sleep *)"));
    assert.ok(disallowed.includes("PowerShell(Start-Sleep *)"));
  }
});

test("what its permissions refused comes with the result: the tool and the path", () => {
  const { refused } = resultOf({
    result: "Done",
    permission_denials: [
      { tool_name: "Edit", tool_input: { file_path: "/a/b.ts" } },
      { tool_name: "Bash", tool_input: { command: "npm test" } },
    ],
  });
  assert.deepEqual(refused, [
    { tool: "Edit", path: "/a/b.ts" },
    { tool: "Bash", path: "npm test" },
  ]);
  assert.equal(resultOf({ result: "Done" }).refused, undefined);
});
