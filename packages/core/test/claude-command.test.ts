import assert from "node:assert/strict";
import { chmodSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { claudeCommand, commandProblem } from "../src/index.ts";

// Claude Code is found on the PATH or in its usual install folder, and a
// program that does not run is said with its own words.

function home(): string {
  return mkdtempSync(join(tmpdir(), "home-"));
}

function program(folder: string, name: string, script: string): string {
  mkdirSync(folder, { recursive: true });
  const file = join(folder, name);
  writeFileSync(file, `#!/bin/sh\n${script}\n`);
  chmodSync(file, 0o755);
  return file;
}

test("the command on the PATH is used as it is", () => {
  const h = home();
  program(join(h, "bin"), "claude", "exit 0");
  program(join(h, ".local", "bin"), "claude", "exit 0");
  assert.equal(claudeCommand(undefined, { PATH: join(h, "bin") }, h), "claude");
});

test("off the PATH, Claude Code is looked for in its usual install folder", () => {
  const h = home();
  const installed = program(join(h, ".local", "bin"), "claude", "exit 0");
  assert.equal(claudeCommand(undefined, { PATH: "" }, h), installed);
});

test("an older local install is found too", () => {
  const h = home();
  const installed = program(join(h, ".claude", "local"), "claude", "exit 0");
  assert.equal(claudeCommand(undefined, { PATH: "" }, h), installed);
});

test("a command chosen with CLAUDE_PATH is never replaced", () => {
  const h = home();
  program(join(h, ".local", "bin"), "claude", "exit 0");
  assert.equal(claudeCommand("/opt/claude", { PATH: "" }, h), "/opt/claude");
});

test("found nowhere, the plain name stays", () => {
  assert.equal(claudeCommand(undefined, { PATH: "" }, home()), "claude");
});

test(
  "a program that runs has no problem, one that fails says why",
  { skip: process.platform === "win32" },
  async () => {
    const h = home();
    const good = program(h, "good", "echo 1.0");
    const bad = program(h, "bad", "echo you have not agreed >&2; exit 69");
    assert.equal(await commandProblem(good), null);
    assert.match((await commandProblem(bad)) ?? "", /you have not agreed/);
    assert.match(
      (await commandProblem(join(h, "absent"))) ?? "",
      /was not found/,
    );
  },
);

test("CLAUDE_PATH is read from the environment it is given", () => {
  assert.equal(
    claudeCommand(undefined, { CLAUDE_PATH: "/opt/claude" }, home()),
    "/opt/claude",
  );
});
