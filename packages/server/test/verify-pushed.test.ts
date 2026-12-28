import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { GIT } from "@software-factory/knowledge-base";

import { verifyPushed } from "../src/verify-command.ts";
import { factoryWithProducts, kit, said } from "./products-stage.ts";

// The git hook before a push: what the commits no remote has yet change is
// checked, and what the factory has just checked is not checked again.

test("before a push, verify checks only the products the commits no remote has yet change", async () => {
  const { project } = factoryWithProducts();
  const git = (...args: string[]) =>
    execFileSync(GIT, args, { cwd: project, encoding: "utf8" }).trim();
  const remote = mkdtempSync(join(tmpdir(), "remote-"));
  execFileSync(GIT, ["init", "-q", "--bare", remote]);
  git("init", "-q", "-b", "main");
  git("config", "user.email", "factory@example.com");
  git("config", "user.name", "Factory");
  git("add", "-A");
  git("commit", "-qm", "The products");
  git("remote", "add", "origin", remote);
  git("push", "-q", "origin", "main");
  git("switch", "-qc", "change");
  writeFileSync(join(project, "app", "page.ts"), "export {};\n");
  git("add", "-A");
  git("commit", "-qm", "A page");
  const sha = git("rev-parse", "HEAD");
  const zeros = "0".repeat(40);
  const pushed = await said((out, shell) =>
    verifyPushed(
      project,
      `refs/heads/change ${sha} refs/heads/change ${zeros}\n`,
      [kit],
      out,
      { shell },
    ),
  );
  assert.equal(pushed.code, 0);
  assert.deepEqual(pushed.ran, ["app: npm run verify"]);
  // The commit the factory has just checked is not checked again.
  const checked = await said((out, shell) =>
    verifyPushed(
      project,
      `refs/heads/change ${sha} refs/heads/change ${zeros}\n`,
      [kit],
      out,
      { shell, checked: sha },
    ),
  );
  assert.deepEqual([checked.code, checked.ran], [0, []]);
  // A commit on top of the checked one (a change after the checks): only
  // what it changed is checked, not the whole branch again.
  mkdirSync(join(project, "other"), { recursive: true });
  writeFileSync(join(project, "other", "note.ts"), "export {};\n");
  git("add", "-A");
  git("commit", "-qm", "A note");
  const later = git("rev-parse", "HEAD");
  const since = await said((out, shell) =>
    verifyPushed(
      project,
      `refs/heads/change ${later} refs/heads/change ${zeros}\n`,
      [kit],
      out,
      { shell, checked: sha },
    ),
  );
  assert.deepEqual([since.code, since.ran], [0, []]);
  // Main brought in: the merge is new, so what comes together is checked.
  git("push", "-q", "--no-verify", "origin", "change");
  git("switch", "-q", "main");
  writeFileSync(join(project, "app", "other.ts"), "export {};\n");
  git("add", "-A");
  git("commit", "-qm", "Another page");
  git("push", "-q", "--no-verify", "origin", "main");
  git("switch", "-q", "change");
  git("merge", "-q", "--no-edit", "main");
  const merge = git("rev-parse", "HEAD");
  const broughtIn = await said((out, shell) =>
    verifyPushed(
      project,
      `refs/heads/change ${merge} refs/heads/change ${later}\n`,
      [kit],
      out,
      { shell },
    ),
  );
  assert.deepEqual(broughtIn.ran, ["app: npm run verify"]);
  // A branch deleted, or nothing pushed: nothing to check.
  const deleted = await said((out, shell) =>
    verifyPushed(
      project,
      `(delete) ${zeros} refs/heads/old ${sha}\n`,
      [kit],
      out,
      { shell },
    ),
  );
  assert.deepEqual([deleted.code, deleted.ran], [0, []]);
});
