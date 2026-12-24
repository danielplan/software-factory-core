import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

import { run, Workspace } from "@software-factory/core";
import { GIT } from "@software-factory/knowledge-base";

import { codeHostCall } from "../src/code-host-calls.ts";
import { gitHiccup, Slow } from "../src/refused.ts";
import {
  type SelfUpgradeSteps,
  upgradeBranch,
  upgradeKobble,
} from "../src/updates/self-upgrade.ts";
import {
  ChecksFailed,
  upgradeProblem,
} from "../src/updates/upgrade-problem.ts";

// Kobble's upgrade runs the checks of the hook before a push first, then
// pushes the checked commit, so GitHub does not hang up while they run.

const made: string[] = [];
after(() => {
  for (const folder of made) rmSync(folder, { recursive: true, force: true });
});

const CLOSED = "Connection to github.com closed by remote host.";
const BRANCH = upgradeBranch("0.12.0");

// A project whose pre-push hook logs what git hands it, then does `hook`.
function project(hook = "") {
  const root = mkdtempSync(join(tmpdir(), "upgrade-push-"));
  made.push(root);
  const git = (cwd: string, ...args: string[]) =>
    execFileSync(GIT, args, { cwd, encoding: "utf8" });
  const origin = join(root, "origin.git");
  mkdirSync(origin);
  git(origin, "init", "--quiet", "--bare", "--initial-branch=main");
  const shop = join(root, "shop");
  mkdirSync(shop);
  git(shop, "init", "--quiet", "--initial-branch=main");
  git(shop, "config", "user.email", "t@example.com");
  git(shop, "config", "user.name", "T");
  writeFileSync(join(shop, "package.json"), "{}\n");
  git(shop, "add", ".");
  git(shop, "commit", "--quiet", "-m", "Start");
  git(shop, "remote", "add", "origin", origin);
  git(shop, "push", "--quiet", "origin", "main");
  const log = join(root, "checks.log");
  const file = join(shop, ".git", "hooks", "pre-push");
  writeFileSync(file, `#!/bin/sh\ncat >> '${log}'\n${hook}\n`);
  chmodSync(file, 0o755);
  const checks = () =>
    existsSync(log) ? readFileSync(log, "utf8").trim().split("\n") : [];
  const pushed = () => git(origin, "branch", "--list", BRANCH).trim() !== "";
  return { root, shop, origin, git, checks, pushed };
}

function steps(where: ReturnType<typeof project>): SelfUpgradeSteps {
  return {
    find: () => Promise.resolve(null),
    open: () =>
      Promise.resolve({ number: 7, url: "u", state: "OPEN", draft: false }),
    baseBranch: () => Promise.resolve("main"),
    copy: async (branch) => {
      const copy = new Workspace(
        {
          source: where.shop,
          workspaces: join(where.root, "copies"),
          baseBranch: "main",
        },
        "kobble-upgrade",
      );
      await copy.prepareSharedBranch(branch);
      return copy.path;
    },
    installed: () => "0.12.0",
    run: (folder, command, args) =>
      command === "git"
        ? run("git", args, { cwd: folder })
        : Promise.resolve(""),
    call: codeHostCall({
      within: null,
      onActivity: () => undefined,
      wait: () => Promise.resolve(),
    }),
  };
}

// The push goes over an "ssh" that drops the connection the first `drops`
// times, as GitHub does to one left silent.
function droppingSsh(where: ReturnType<typeof project>, drops: number) {
  const count = join(where.root, "drops");
  const ssh = join(where.root, "ssh.sh");
  writeFileSync(
    ssh,
    `#!/bin/sh
case "$*" in
  *receive-pack*)
    echo x >> '${count}'
    if [ "$(wc -l < '${count}')" -le ${String(drops)} ]; then
      echo '${CLOSED}' >&2
      exit 255
    fi
    exec git-receive-pack '${where.origin}' ;;
  *) exec git-upload-pack '${where.origin}' ;;
esac
`,
  );
  chmodSync(ssh, 0o755);
  where.git(where.shop, "config", "core.sshCommand", ssh);
  where.git(where.shop, "config", "ssh.variant", "simple");
  where.git(
    where.shop,
    "remote",
    "set-url",
    "origin",
    "git@github.com:acme/shop.git",
  );
  return () => readFileSync(count, "utf8").trim().split("\n").length;
}

test("the checks run once, on the upgrade's commit, before the push", async () => {
  const where = project();
  const said: string[] = [];
  await upgradeKobble("0.11.1", "0.12.0", steps(where), (stage) =>
    said.push(stage),
  );
  assert.deepEqual(said.slice(-3), ["check", "push", "open"]);
  const head = where.git(where.origin, "rev-parse", BRANCH).trim();
  assert.deepEqual(where.checks(), [
    `HEAD ${head} refs/heads/${BRANCH} ${"0".repeat(40)}`,
  ]);
});

test("a connection that drops during the push: tried again without the checks", async () => {
  const where = project();
  const tries = droppingSsh(where, 2);
  await upgradeKobble("0.11.1", "0.12.0", steps(where));
  assert.equal(tries(), 3);
  assert.equal(where.checks().length, 1);
  assert.equal(where.pushed(), true);
});

test("a connection that keeps dropping ends as such, in one line", async () => {
  const where = project();
  const tries = droppingSsh(where, 99);
  const error = await upgradeKobble("0.11.1", "0.12.0", steps(where)).then(
    () => null,
    (thrown: unknown) => thrown,
  );
  assert.ok(error instanceof Slow);
  assert.equal(tries(), 4);
  const problem = upgradeProblem(error);
  assert.equal(problem.why, "connection");
  assert.match(problem.full, /closed by remote host/);
});

test("a check that fails: nothing is pushed and the check is named", async () => {
  const where = project(
    `echo 'a warning' >&2
echo '  ✗ server: npm run verify (in packages/server)'
exit 1`,
  );
  const error = await upgradeKobble("0.11.1", "0.12.0", steps(where)).then(
    () => null,
    (thrown: unknown) => thrown,
  );
  assert.ok(error instanceof ChecksFailed);
  assert.equal(where.checks().length, 1);
  assert.equal(where.pushed(), false);
  const problem = upgradeProblem(error);
  assert.equal(problem.why, "checks");
  assert.equal(problem.what, "server: npm run verify");
  assert.match(problem.full, /a warning/);
});

test("a failed check of the team's own hooks is named as lefthook names it", () => {
  const problem = upgradeProblem(
    new ChecksFailed("summary: (done)\n🥊  changelog (0.02 seconds)\n"),
  );
  assert.equal(problem.what, "changelog");
  const both =
    "  ✗ shop: npm run verify (in app)\n🥊 verify (2 seconds)\n🥊 change log\n";
  assert.equal(
    upgradeProblem(new ChecksFailed(both)).what,
    "shop: npm run verify, change log",
  );
});

test("a check that refuses the commit is named too, without the colours", () => {
  const problem = upgradeProblem(
    new Error(
      "git commit --quiet -m failed: \u001b[38;2;56;56;56m╭──╮\u001b[m\n🥊 format (0.00 seconds)",
    ),
  );
  assert.deepEqual([problem.why, problem.what], ["checks", "format"]);
  assert.doesNotMatch(problem.full, /\[38;2/);
});

test("a rejected push says what was rejected, not where it went", () => {
  const problem = upgradeProblem(
    new Error("To github.com:acme/shop.git\n ! [rejected] HEAD -> x"),
  );
  assert.equal(problem.what, "! [rejected] HEAD -> x");
});

test("anything else is its first line, with all of it behind", () => {
  assert.deepEqual(upgradeProblem(new Error("\nnpm said no\nand more")), {
    why: "other",
    what: "npm said no",
    full: "\nnpm said no\nand more",
  });
});

test("a closed connection is a hiccup, a hook that only mentions one is not", () => {
  assert.equal(gitHiccup(`${CLOSED}\nfatal: Could not read`), true);
  assert.equal(
    gitHiccup(
      `test "closed": ${CLOSED}\nerror: failed to push some refs to 'x'`,
    ),
    false,
  );
});
