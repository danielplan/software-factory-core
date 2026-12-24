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
  pushProblem,
} from "../src/extensions/factory/builder/branches.ts";
import { pushBranch } from "../src/push.ts";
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

test("the commit the checks just passed is pushed with the hooks skipped, so nothing is checked again", async () => {
  const { folder, origin } = copy();
  const seen = join(folder, "..", "seen");
  const hook = (name: string, body: string) => {
    const path = join(folder, ".git", "hooks", name);
    writeFileSync(path, `#!/bin/sh\n${body}\n`);
    chmodSync(path, 0o755);
  };
  // A pre-push hook of any kind (the core's verify, a team's own) that
  // would run the checks again.
  hook("pre-push", `echo "$SOFTWARE_FACTORY_CHECKED" > "${seen}"`);
  writeFileSync(join(folder, "app.ts"), "export const a = 2;\n");

  assert.equal(await publishBranch(folder, { number: 10, title: "A" }), null);
  const head = git(folder, "rev-parse", "HEAD");
  assert.equal(git(origin, "rev-parse", "factory/issue-10"), head);
  assert.throws(() => readFileSync(seen, "utf8"), /ENOENT/);

  // A commit hook that changes the work: what is pushed is not what was
  // checked, so the hooks run, told the commit the checks ran on (the one
  // before this work was committed): only what changed since is checked.
  hook("pre-commit", `echo "// formatted" >> app.ts && git add app.ts`);
  writeFileSync(join(folder, "app.ts"), "export const a = 3;\n");
  assert.equal(await publishBranch(folder, { number: 10, title: "B" }), null);
  assert.equal(readFileSync(seen, "utf8").trim(), head);
});

test("a push is skipped only for the commit the checks passed on: a copy that moved on runs its hooks", async () => {
  const { folder } = copy();
  const seen = join(folder, "..", "seen");
  const path = join(folder, ".git", "hooks", "pre-push");
  writeFileSync(path, `#!/bin/sh\necho ran >> "${seen}"\n`);
  chmodSync(path, 0o755);
  const checked = git(folder, "rev-parse", "HEAD");
  writeFileSync(join(folder, "app.ts"), "export const a = 9;\n");
  git(folder, "commit", "-qam", "A later commit");

  assert.equal(await pushBranch(folder, "factory/issue-12", checked), null);
  assert.equal(readFileSync(seen, "utf8").trim(), "ran");
  assert.equal(
    await pushBranch(
      folder,
      "factory/issue-12",
      git(folder, "rev-parse", "HEAD"),
    ),
    null,
  );
  assert.equal(readFileSync(seen, "utf8").trim(), "ran");
});

test("a push that fails with no word from the hooks is tried again, and never called the hooks' verdict", async () => {
  const { folder, origin } = copy();
  const tries = join(folder, "..", "tries");
  writeFileSync(tries, "");
  const hook = join(folder, ".git", "hooks", "pre-push");
  // Fails silently once (a dropped connection, a branch that moved), then
  // lets the push through.
  writeFileSync(
    hook,
    `#!/bin/sh\necho x >> "${tries}"\n[ "$(wc -l < "${tries}")" -gt 1 ]\n`,
  );
  chmodSync(hook, 0o755);
  // A commit hook that changes the work, so what is pushed was not checked
  // and the hooks before the push run.
  const format = join(folder, ".git", "hooks", "pre-commit");
  writeFileSync(
    format,
    `#!/bin/sh\necho "// formatted" >> app.ts && git add app.ts\n`,
  );
  chmodSync(format, 0o755);
  writeFileSync(join(folder, "app.ts"), "export const a = 4;\n");

  assert.equal(await publishBranch(folder, { number: 11, title: "C" }), null);
  assert.equal(
    git(origin, "rev-parse", "factory/issue-11"),
    git(folder, "rev-parse", "HEAD"),
  );

  // Failing every time: git's own words only, said as such.
  writeFileSync(hook, "#!/bin/sh\nexit 1\n");
  writeFileSync(join(folder, "app.ts"), "export const a = 5;\n");
  const silent =
    (await publishBranch(folder, { number: 11, title: "D" })) ?? "";
  assert.match(silent, /no git hook said why/);
  assert.match(silent, /tried twice/);
  assert.doesNotMatch(silent, /The git hooks refused it/);

  writeFileSync(hook, '#!/bin/sh\necho "2 tests failed" >&2\nexit 1\n');
  writeFileSync(join(folder, "app.ts"), "export const a = 6;\n");
  assert.match(
    (await publishBranch(folder, { number: 11, title: "E" })) ?? "",
    /^The git hooks refused it:[\s\S]*2 tests failed/,
  );
});

test("a push the code host turned down is said as the host's refusal", () => {
  const said = pushProblem(
    "To github.com:o/r.git\n ! [remote rejected] HEAD -> factory/issue-3 (protected branch hook declined)\nerror: failed to push some refs to 'github.com:o/r.git'",
  );
  assert.match(said, /^The code host refused the push, not the git hooks/);
  assert.match(said, /protected branch hook declined/);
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
