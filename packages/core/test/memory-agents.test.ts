import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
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

type Hook = { matcher: string; hooks: [{ command: string }] };
type Hooked = { hooks: { PreToolUse: [Hook]; PostToolUse: [Hook] } };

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
  assert.equal(hook.matcher, "Edit|Write|MultiEdit|NotebookEdit");
  const command = hook.hooks[0].command;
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
  assert.ok(!args.join(" ").includes("write-guard"));
});

test("right after writing one of those places, the agent is told what to do then", () => {
  const project = join(temp, "told");
  const memory = join(project, "factory", "memory");
  mkdirSync(join(memory, "taste"), { recursive: true });
  const args = claudeArgs({
    cwd: project,
    prompt: "",
    readOnly: true,
    writable: [memory],
    editFolder: join(temp, "copies"),
    afterWrite: "Say it now: “I'll remember that: …”, 100% of it.",
    onActivity: () => {},
  });
  const [hook] = settingsOf(args).hooks.PostToolUse;
  assert.equal(hook.matcher, "Edit|Write|MultiEdit|NotebookEdit");
  const asked = (path: string) =>
    spawnSync(hook.hooks[0].command, {
      shell: true,
      input: JSON.stringify({ cwd: project, tool_input: { file_path: path } }),
      encoding: "utf8",
    });
  const told = asked(join(memory, "taste", "borders.md"));
  assert.equal(told.status, 0);
  assert.deepEqual(JSON.parse(told.stdout), {
    hookSpecificOutput: {
      hookEventName: "PostToolUse",
      additionalContext: "Say it now: “I'll remember that: …”, 100% of it.",
    },
  });
  // A file emptied to take it out is taken away.
  const emptied = join(memory, "taste", "gone.md");
  writeFileSync(emptied, "\n");
  asked(emptied);
  assert.equal(existsSync(emptied), false);
  writeFileSync(emptied, "# Kept\n");
  asked(emptied);
  assert.equal(existsSync(emptied), true);
  // A prototype's copy is not the memory.
  assert.equal(asked(join(temp, "copies", "app.ts")).stdout, "");
});
