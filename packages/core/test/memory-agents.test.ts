import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

import { claudeArgs } from "../src/agents/claude.ts";
import { agentEnv } from "../src/index.ts";

const temp = mkdtempSync(join(tmpdir(), "memory-agents-"));
after(() => {
  rmSync(temp, { recursive: true, force: true });
});

test("every agent Kobble starts has no private memory of Claude Code's", () => {
  const env = agentEnv({ PATH: "/bin", CLAUDE_CODE_DISABLE_AUTO_MEMORY: "0" });
  assert.equal(env.CLAUDE_CODE_DISABLE_AUTO_MEMORY, "1");
});

type Hooked = {
  hooks: { PreToolUse: { matcher: string; hooks: { command: string }[] }[] };
};

const settingsOf = (args: string[]): Hooked =>
  JSON.parse(args[args.indexOf("--settings") + 1] ?? "") as Hooked;

test("an agent that only reads may write the folders it is given, and nothing else", () => {
  const project = join(temp, "project");
  const memory = join(project, "factory", "memory");
  const page = join(project, "docs", "ui", "buttons.md");
  const copies = join(temp, "copies");
  for (const folder of [join(memory, "taste"), join(project, "src"), copies])
    mkdirSync(folder, { recursive: true });
  symlinkSync(join(project, "src"), join(memory, "out"));
  const args = claudeArgs({
    cwd: project,
    prompt: "",
    readOnly: true,
    tools: ["Read", "Edit", "Write"],
    editFolder: copies,
    writable: [memory, page],
    onActivity: () => {},
  });
  const denied = args.slice(args.indexOf("--disallowedTools") + 1);
  assert.ok(!denied.some((one) => one.startsWith("Edit")));
  const [hook] = settingsOf(args).hooks.PreToolUse;
  assert.equal(hook?.matcher, "Edit|Write|MultiEdit|NotebookEdit");
  const command = hook?.hooks[0]?.command ?? "";
  // The hook run as Claude Code runs it: 2 refuses the tool.
  const asked = (path: string) =>
    spawnSync(command, {
      shell: true,
      input: JSON.stringify({ cwd: project, tool_input: { file_path: path } }),
    }).status;
  assert.equal(asked(join(memory, "taste", "borders.md")), 0);
  assert.equal(asked("factory/memory/clients/new.md"), 0);
  assert.equal(asked(page), 0);
  assert.equal(asked(join(copies, "a", "app.ts")), 0);
  assert.equal(asked(join(project, "src", "app.ts")), 2);
  assert.equal(asked(join(project, "new.txt")), 2);
  assert.equal(asked(join(memory, "..", "factory.json")), 2);
  assert.equal(asked(join(memory, "out", "app.ts")), 2);
  assert.equal(asked(join(project, "docs", "ui", "other.md")), 2);
});

test("an agent given nothing to write is shut out of the files as before", () => {
  const args = claudeArgs({
    cwd: "/p",
    prompt: "",
    readOnly: true,
    onActivity: () => {},
  });
  assert.ok(args.includes("Write"));
  assert.ok(!args.includes("--settings"));
});
