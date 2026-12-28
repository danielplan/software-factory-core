import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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

test("no agent reads what the owner set up for trying", () => {
  for (const readOnly of [true, false])
    assert.ok(
      valuesOf(claudeArgs({ ...base, readOnly }), "--disallowedTools").includes(
        "Read(~/.software-factory/trying/**)",
      ),
    );
});

test("every agent with a shell has its commands judged, and short pauses are not refused", () => {
  for (const readOnly of [true, false]) {
    const args = claudeArgs({ ...base, readOnly });
    assert.ok(
      !valuesOf(args, "--disallowedTools").some((rule) => /sleep/i.test(rule)),
    );
    assert.ok(valuesOf(args, "--allowedTools").includes("Bash(sleep *)"));
    assert.match(args[args.indexOf("--settings") + 1] ?? "", /command-guard/);
  }
});

test("auto mode hears which folder is the agent's own and how it restarts a product, and keeps its own rules", () => {
  const args = claudeArgs({
    ...base,
    readOnly: false,
    ownFolder: "/copies/card-7",
    env: { FACTORY_CHECK_RESTART_URL: "http://127.0.0.1:1234" },
  });
  const { autoMode } = JSON.parse(
    args[args.indexOf("--settings") + 1] ?? "",
  ) as {
    autoMode: { environment: string[]; allow: string[] };
  };
  for (const list of [autoMode.environment, autoMode.allow]) {
    assert.equal(list[0], "$defaults");
    assert.match(list.join("\n"), /\/copies\/card-7/);
    assert.match(list.join("\n"), /127\.0\.0\.1:1234/);
  }
  const told = readFileSync(
    args[args.indexOf("--append-system-prompt-file") + 1] ?? "",
    "utf8",
  );
  assert.match(told, /what to do instead/i);
  assert.match(told, /test_database/);
});

test("an agent with no folder of its own gets no leave from auto mode", () => {
  const args = claudeArgs({ ...base, readOnly: true });
  assert.ok(!args.join(" ").includes("autoMode"));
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
