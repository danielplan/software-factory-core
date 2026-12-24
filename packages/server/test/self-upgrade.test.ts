import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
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

import type { Opening, PullRequest } from "../src/code-host.ts";
import {
  type SelfUpgradeSteps,
  upgradeBody,
  upgradeBranch,
  upgradeKobble,
} from "../src/updates/self-upgrade.ts";

// Kobble upgrading itself: a working copy of its own on
// kobble/upgrade-<version>, the new pin, npm install, the new release's
// upgrade, a commit and a push, and the pull request; never a second one.

const made: string[] = [];
after(() => {
  for (const folder of made) rmSync(folder, { recursive: true, force: true });
});

const PINNED = "github:danielplan/software-factory-core#release-0.11.1";

// A project pinned at 0.11.1, its origin a bare repository; the factory's
// copies next to it.
function project(files: Record<string, string> = {}) {
  const root = mkdtempSync(join(tmpdir(), "self-upgrade-"));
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
  writeFileSync(
    join(shop, "package.json"),
    `${JSON.stringify({ name: "shop", devDependencies: { "software-factory": PINNED } }, null, 2)}\n`,
  );
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(join(shop, file, ".."), { recursive: true });
    writeFileSync(join(shop, file), text);
  }
  git(shop, "add", ".");
  git(shop, "commit", "--quiet", "-m", "Start");
  git(shop, "remote", "add", "origin", origin);
  git(shop, "push", "--quiet", "origin", "main");
  return { root, shop, origin, git };
}

function steps(
  where: ReturnType<typeof project>,
  more: Partial<SelfUpgradeSteps> = {},
) {
  const done: string[] = [];
  const opened: Opening[] = [];
  const pullRequest: PullRequest = {
    number: 7,
    url: "https://example.com/pull/7",
    state: "OPEN",
    draft: false,
  };
  const real: SelfUpgradeSteps = {
    find: () => Promise.resolve(null),
    open: (opening) => {
      opened.push(opening);
      return Promise.resolve(pullRequest);
    },
    baseBranch: () => Promise.resolve("main"),
    copy: async (branch) => {
      const copy = new Workspace(
        {
          source: where.shop,
          workspaces: join(where.root, "shop-factory-copies"),
          baseBranch: "main",
        },
        "kobble-upgrade",
      );
      await copy.prepareSharedBranch(branch);
      return copy.path;
    },
    // npm install puts the pinned release in place.
    installed: () => "0.12.0",
    run: (folder, command, args) => {
      if (command === "git") {
        done.push(`git ${args[0] ?? ""}`);
        return run("git", args, { cwd: folder });
      }
      done.push(`${command} ${args.join(" ")}`);
      // The new release's upgrade writes what it owns.
      if (args.includes("upgrade"))
        writeFileSync(join(folder, "lefthook.yml"), "# the core's\n");
      return Promise.resolve(
        args.includes("upgrade")
          ? "Upgraded the factory from 0.11.1 to 0.12.0.\nNeeds you:\n- A line."
          : "",
      );
    },
    ...more,
  };
  return { steps: real, done, opened, pullRequest };
}

test("Kobble pins the release in a copy of its own, upgrades, pushes the branch and opens the pull request", async () => {
  const where = project();
  const {
    steps: real,
    done,
    opened,
  } = steps(where, {
    changes: (from, to) =>
      `https://code.example/core/compare/v${from}...v${to}`,
  });
  const said: string[] = [];
  const made = await upgradeKobble("0.11.1", "0.12.0", real, (stage) =>
    said.push(stage),
  );
  assert.equal(made.number, 7);
  assert.deepEqual(said, [
    "copy",
    "install",
    "upgrade",
    "check",
    "push",
    "open",
  ]);
  assert.deepEqual(done, [
    "npm install --no-audit --no-fund",
    "npm install --package-lock-only --ignore-scripts --no-audit --no-fund",
    "npx --no-install software-factory upgrade",
    "git diff",
    "git commit",
  ]);
  const pushed = (file: string) =>
    where.git(where.origin, "show", `${upgradeBranch("0.12.0")}:${file}`);
  assert.match(pushed("package.json"), /#release-0\.12\.0"/);
  assert.equal(pushed("lefthook.yml"), "# the core's\n");
  // The owner's checkout is never touched.
  assert.match(
    readFileSync(join(where.shop, "package.json"), "utf8"),
    /#release-0\.11\.1"/,
  );
  assert.equal(opened.length, 1);
  assert.deepEqual(
    { ...opened[0], body: undefined },
    {
      branch: "kobble/upgrade-0.12.0",
      base: "main",
      title: "Upgrade Kobble to 0.12.0",
      body: undefined,
      draft: false,
    },
  );
  assert.match(opened[0]?.body ?? "", /Needs you:\n- A line\./);
  assert.match(opened[0]?.body ?? "", /compare\/v0\.11\.1\.\.\.v0\.12\.0/);
});

test("the project's upgrade.after hook runs in the copy before the commit, and what it writes goes with the upgrade", async () => {
  // A team whose git hooks ask for a change-log row writes it there.
  const where = project({
    "factory/factory.json": JSON.stringify({
      name: "Shop",
      upgrade: {
        after:
          "node -e \"require('fs').appendFileSync('CHANGES.md', '| Kobble ' + process.env.FACTORY_UPGRADE_FROM + ' to ' + process.env.FACTORY_UPGRADE_TO + ' |\\n'); console.log('row added')\"",
      },
    }),
    "CHANGES.md": "| Change |\n",
  });
  const { steps: real, opened } = steps(where);
  await upgradeKobble("0.11.1", "0.12.0", real);
  const pushed = where.git(
    where.origin,
    "show",
    `${upgradeBranch("0.12.0")}:CHANGES.md`,
  );
  assert.equal(pushed, "| Change |\n| Kobble 0.11.1 to 0.12.0 |\n");
  assert.match(opened[0]?.body ?? "", /upgrade\.after hook:\nrow added/);
});

test("a failing upgrade.after hook stops the upgrade before anything is pushed", async () => {
  const where = project({
    "factory/factory.json": JSON.stringify({
      name: "Shop",
      upgrade: { after: "node -e \"console.log('no row'); process.exit(3)\"" },
    }),
  });
  const { steps: real, opened } = steps(where);
  await assert.rejects(
    upgradeKobble("0.11.1", "0.12.0", real),
    /failed \(exit 3\):\nno row/,
  );
  assert.throws(() =>
    where.git(where.origin, "rev-parse", "--verify", "kobble/upgrade-0.12.0"),
  );
  assert.equal(opened.length, 0);
});

test("a pull request already there is taken, and nothing is made again", async () => {
  const where = project();
  const there: PullRequest = {
    number: 3,
    url: "u",
    state: "OPEN",
    draft: false,
  };
  const {
    steps: real,
    done,
    opened,
  } = steps(where, {
    find: () => Promise.resolve(there),
  });
  assert.equal(await upgradeKobble("0.11.1", "0.12.0", real), there);
  assert.deepEqual(done, []);
  assert.deepEqual(opened, []);
});

test("a branch another computer pushed meanwhile ends with its pull request", async () => {
  const where = project();
  // Another computer's push of the same branch, with other work on it.
  where.git(where.shop, "switch", "--quiet", "-c", "kobble/upgrade-0.12.0");
  writeFileSync(join(where.shop, "theirs.txt"), "theirs\n");
  where.git(where.shop, "add", ".");
  where.git(where.shop, "commit", "--quiet", "-m", "Theirs");
  where.git(where.shop, "push", "--quiet", "origin", "kobble/upgrade-0.12.0");
  where.git(where.shop, "switch", "--quiet", "main");
  const theirs: PullRequest = {
    number: 9,
    url: "t",
    state: "OPEN",
    draft: false,
  };
  let asked = 0;
  const { steps: real, opened } = steps(where, {
    // Not there yet when Kobble starts; there once its push is refused.
    find: () => Promise.resolve(asked++ === 0 ? null : theirs),
    // A copy of its own, from main: the branch on origin went another way.
    copy: (branch) => {
      const folder = join(where.root, "copy");
      where.git(where.root, "clone", "--quiet", where.origin, folder);
      where.git(folder, "switch", "--quiet", "-c", branch);
      where.git(folder, "config", "user.email", "t@example.com");
      where.git(folder, "config", "user.name", "T");
      return Promise.resolve(folder);
    },
  });
  assert.equal(await upgradeKobble("0.11.1", "0.12.0", real), theirs);
  assert.deepEqual(opened, []);
});

test("the pull request says what the upgrade said and where Kobble's changes are", () => {
  const body = upgradeBody("0.14.2", "0.15.0", "Done:\n- A thing.\n");
  assert.match(
    body,
    /^Kobble 0\.15\.0 is out; this project's factory was on 0\.14\.2\./,
  );
  assert.match(body, /```\nDone:\n- A thing\.\n```/);
  // Without a host that links Kobble's changes, the body has no link.
  assert.doesNotMatch(body, /What changed in Kobble/);
});

test("the old release is taken out of the lock before the install, and the upgrade stops when the old Kobble stays", async () => {
  // npm keeps the commit the lock names for a git dependency even after the
  // pin moved, so the old Kobble would run the upgrade and pin itself back.
  const where = project();
  const { steps: real, done } = steps(where);
  let lockedAtInstall: string[] = [];
  const watching: SelfUpgradeSteps = {
    ...real,
    copy: async (branch) => {
      const folder = await real.copy(branch);
      writeFileSync(
        join(folder, "package-lock.json"),
        JSON.stringify({
          packages: {
            "": {},
            "node_modules/software-factory": { version: "0.11.1" },
          },
        }),
      );
      return folder;
    },
    run: (folder, command, args) => {
      if (command === "npm")
        lockedAtInstall = Object.keys(
          (
            JSON.parse(
              readFileSync(join(folder, "package-lock.json"), "utf8"),
            ) as { packages: Record<string, unknown> }
          ).packages,
        );
      return real.run(folder, command, args);
    },
  };
  await upgradeKobble("0.11.1", "0.12.0", watching);
  assert.deepEqual(lockedAtInstall, [""]);
  assert.deepEqual(done.slice(0, 3), [
    "npm install --no-audit --no-fund",
    "npm install --package-lock-only --ignore-scripts --no-audit --no-fund",
    "npx --no-install software-factory upgrade",
  ]);

  // It never comes: no upgrade runs with the old Kobble, nothing is pushed.
  const stuck = project();
  const {
    steps: never,
    done: tried,
    opened,
  } = steps(stuck, {
    installed: () => "0.11.1",
  });
  await assert.rejects(
    upgradeKobble("0.11.1", "0.12.0", never),
    /left Kobble 0\.11\.1 in the upgrade's copy instead of 0\.12\.0/,
  );
  assert.ok(!tried.some((one) => one.includes("upgrade")));
  assert.deepEqual(opened, []);
});
