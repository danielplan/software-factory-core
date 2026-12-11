import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { GIT } from "@software-factory/knowledge-base";

import {
  commitLeft,
  publishBranch,
  pushBranch,
} from "../src/extensions/factory/builder/branches.ts";
import { githubOriginProblem as originProblem } from "../src/extensions/github/code-host.ts";
import { Slow } from "../src/refused.ts";

// The builder's work goes on the card's branch: a settings file left over
// (an untracked .env.test) is nothing to commit, so the work still goes.

function git(cwd: string, ...args: string[]): string {
  const ran = spawnSync(GIT, args, { cwd, encoding: "utf8" });
  assert.equal(ran.status, 0, ran.stderr);
  return ran.stdout.trim();
}

function copy(): { folder: string; origin: string } {
  const home = mkdtempSync(join(tmpdir(), "branches-"));
  const origin = join(home, "origin.git");
  const folder = join(home, "build");
  mkdirSync(origin);
  git(origin, "init", "-q", "--bare");
  mkdirSync(folder);
  git(folder, "init", "-q");
  git(folder, "config", "user.email", "b@acme.test");
  git(folder, "config", "user.name", "Builder");
  git(folder, "remote", "add", "origin", origin);
  writeFileSync(join(folder, "app.ts"), "export const a = 1;\n");
  git(folder, "add", ".");
  git(folder, "commit", "-q", "-m", "Work done earlier");
  return { folder, origin };
}

test("only a settings file left over: nothing is committed, the branch is still pushed", async () => {
  const { folder, origin } = copy();
  mkdirSync(join(folder, "kit"));
  writeFileSync(join(folder, "kit", ".env.test"), "SECRET=1\n");
  const before = git(folder, "rev-parse", "HEAD");

  assert.equal(await commitLeft(folder, "Build #10"), null);
  assert.equal(await pushBranch(folder, "factory/issue-10"), null);

  assert.equal(git(folder, "rev-parse", "HEAD"), before);
  assert.equal(git(origin, "rev-parse", "factory/issue-10"), before);
});

test("work left uncommitted is committed without the settings file and pushed", async () => {
  const { folder, origin } = copy();
  writeFileSync(join(folder, "app.ts"), "export const a = 2;\n");
  writeFileSync(join(folder, ".env.test"), "SECRET=1\n");

  assert.equal(await commitLeft(folder, "Build #10"), null);
  assert.equal(await pushBranch(folder, "factory/issue-10"), null);

  assert.equal(
    git(origin, "log", "-1", "--format=%s", "factory/issue-10"),
    "Build #10",
  );
  assert.equal(
    git(folder, "show", "--name-only", "--format=", "HEAD"),
    "app.ts",
  );
});

test("origin must be the board's repository on GitHub, or the work never reaches the board", async () => {
  const { folder } = copy();
  assert.match(
    (await originProblem(folder, "acme/shop")) ?? "",
    /pushes to `.*origin\.git`, not to acme\/shop on GitHub/,
  );
  git(folder, "remote", "set-url", "origin", "git@github.com:Acme/Shop.git");
  assert.equal(await originProblem(folder, "acme/shop"), null);
  git(folder, "remote", "set-url", "origin", "https://github.com/acme/shop");
  assert.equal(await originProblem(folder, "acme/shop"), null);
  git(
    folder,
    "remote",
    "set-url",
    "origin",
    "https://github.com/acme/blog.git",
  );
  assert.match((await originProblem(folder, "acme/shop")) ?? "", /acme\/blog/);
});

test("commits and pushes go through the repository's own git hooks, and say what they refused", async () => {
  const { folder, origin } = copy();
  const hook = (name: string, words: string) => {
    const path = join(folder, ".git", "hooks", name);
    writeFileSync(path, `#!/bin/sh\necho "${words}" >&2\nexit 1\n`);
    chmodSync(path, 0o755);
  };
  hook("pre-commit", "app.ts is not formatted");
  writeFileSync(join(folder, "app.ts"), "export const a=3\n");
  const before = git(folder, "rev-parse", "HEAD");
  assert.match(
    (await commitLeft(folder, "Build #10")) ?? "",
    /app\.ts is not formatted/,
  );
  assert.equal(git(folder, "rev-parse", "HEAD"), before);

  hook("pre-push", "2 tests failed");
  assert.match(
    (await pushBranch(folder, "factory/issue-10")) ?? "",
    /2 tests failed/,
  );
  assert.throws(() => git(origin, "rev-parse", "--verify", "factory/issue-10"));
});

test("the commit the checks just passed is named to the push, so its hook does not check it again", async () => {
  const { folder, origin } = copy();
  const seen = join(folder, "..", "seen");
  const hook = (name: string, body: string) => {
    const path = join(folder, ".git", "hooks", name);
    writeFileSync(path, `#!/bin/sh\n${body}\n`);
    chmodSync(path, 0o755);
  };
  hook("pre-push", `echo "$SOFTWARE_FACTORY_CHECKED" > "${seen}"`);
  writeFileSync(join(folder, "app.ts"), "export const a = 2;\n");

  assert.equal(await publishBranch(folder, { number: 10, title: "A" }), null);
  const head = git(folder, "rev-parse", "HEAD");
  assert.equal(git(origin, "rev-parse", "factory/issue-10"), head);
  assert.equal(readFileSync(seen, "utf8").trim(), head);

  // A commit hook that changes the work: what is pushed is not what was
  // checked, so the hook before the push checks it.
  hook("pre-commit", `echo "// formatted" >> app.ts && git add app.ts`);
  writeFileSync(join(folder, "app.ts"), "export const a = 3;\n");
  assert.equal(await publishBranch(folder, { number: 10, title: "B" }), null);
  assert.equal(readFileSync(seen, "utf8").trim(), "");
});

test("GitHub not answering a push is Slow; a product's own error page in the hooks stays a refusal", async () => {
  const { folder } = copy();
  const hook = (words: string) => {
    const path = join(folder, ".git", "hooks", "pre-push");
    writeFileSync(path, `#!/bin/sh\necho "${words}" >&2\nexit 1\n`);
    chmodSync(path, 0o755);
  };
  hook(
    "fatal: unable to access 'https://github.com/o/r.git/': The requested URL returned error: 502",
  );
  await assert.rejects(pushBranch(folder, "factory/issue-10"), Slow);

  hook("sign-in page shows 502 Bad Gateway: 1 test failed");
  assert.match(
    (await pushBranch(folder, "factory/issue-10")) ?? "",
    /1 test failed/,
  );
});
