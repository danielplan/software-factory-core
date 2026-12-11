import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";

import { chooseUpdatesByItself, updatesByItself } from "@software-factory/core";

import { ProjectUpdates } from "../src/updates/project-updates.ts";

const made: string[] = [];
after(() => {
  for (const folder of made) rmSync(folder, { recursive: true, force: true });
});

function git(cwd: string, ...args: string[]): string {
  return execFileSync("/usr/bin/git", args, {
    cwd,
    encoding: "utf8",
    stdio: "pipe",
  }).trim();
}

// A pretend GitHub (a bare repository, its default branch main unless
// said), the owner's folder cloned from it, and a second clone where new
// work is merged and sent to GitHub.
function world(branch = "main") {
  const base = mkdtempSync(join(tmpdir(), "project-updates-"));
  made.push(base);
  const github = join(base, "github.git");
  const folder = join(base, "folder");
  const elsewhere = join(base, "elsewhere");
  git(base, "init", "--quiet", "--bare", `--initial-branch=${branch}`, github);
  git(base, "clone", "--quiet", github, elsewhere);
  for (const cwd of [elsewhere]) {
    git(cwd, "config", "user.email", "test@example.com");
    git(cwd, "config", "user.name", "Test");
  }
  writeFileSync(join(elsewhere, "readme.md"), "one\n");
  git(elsewhere, "add", ".");
  git(elsewhere, "commit", "--quiet", "-m", "First version");
  git(elsewhere, "push", "--quiet", "origin", branch);
  git(base, "clone", "--quiet", github, folder);
  git(folder, "config", "user.email", "test@example.com");
  git(folder, "config", "user.name", "Test");
  const merge = (file: string, title: string) => {
    git(elsewhere, "switch", "--quiet", "-c", "work");
    mkdirSync(dirname(join(elsewhere, file)), { recursive: true });
    writeFileSync(join(elsewhere, file), `${title}\n`);
    git(elsewhere, "add", ".");
    git(elsewhere, "commit", "--quiet", "-m", "Work in progress");
    git(elsewhere, "switch", "--quiet", branch);
    git(
      elsewhere,
      "merge",
      "--quiet",
      "--no-ff",
      "-m",
      `Merge pull request #7 from acme/work\n\n${title}`,
      "work",
    );
    git(elsewhere, "branch", "--quiet", "-D", "work");
    git(elsewhere, "push", "--quiet", "origin", branch);
  };
  return { base, folder, merge };
}

test("it sees what is new on GitHub, by its pull request title, without changing the folder", async () => {
  const { folder, merge } = world();
  merge("notes.md", "CALL: fuel below the threshold");
  const updates = new ProjectUpdates({ root: folder });
  await updates.look();
  const { waiting, blocked, offline, lastLookAt } = updates.state;
  assert.deepEqual(waiting, {
    count: 1,
    titles: ["CALL: fuel below the threshold"],
  });
  assert.equal(blocked, null);
  assert.equal(offline, false);
  assert.ok(lastLookAt);
  assert.equal(existsSync(join(folder, "notes.md")), false);
});

test("an update that finds nothing new still does what it is given for that, and says its steps", async () => {
  const { folder } = world();
  const ran: string[] = [];
  const updates = new ProjectUpdates({
    root: folder,
    whenCurrent: (say) => {
      say("Starting the factory again on the new Kobble");
      ran.push("current");
      return Promise.resolve();
    },
  });
  const steps: (string | null)[] = [];
  updates.subscribe((state) => steps.push(state.step));
  assert.deepEqual(await updates.update(), { kind: "current" });
  assert.deepEqual(ran, ["current"]);
  assert.ok(steps.includes("Starting the factory again on the new Kobble"));
});

test("an update moves the folder forward and says how many changes came", async () => {
  const { folder, merge } = world();
  merge("notes.md", "Notes");
  const updates = new ProjectUpdates({ root: folder });
  const seen: boolean[] = [];
  updates.subscribe((state) => seen.push(state.updating));
  assert.deepEqual(await updates.update(), { kind: "updated", count: 1 });
  assert.equal(readFileSync(join(folder, "notes.md"), "utf8").trim(), "Notes");
  assert.equal(updates.state.waiting.count, 0);
  assert.equal(updates.state.lastUpdate?.count, 1);
  assert.deepEqual(seen.slice(0, 1), [true]);
  assert.equal(updates.state.updating, false);
  assert.deepEqual(await updates.update(), { kind: "current" });
});

test("files changed by hand that the new changes change too stop the update and are named", async () => {
  const { folder, merge } = world();
  merge("readme.md", "Theirs");
  writeFileSync(join(folder, "readme.md"), "changed by hand\n");
  const updates = new ProjectUpdates({ root: folder });
  const outcome = await updates.update();
  assert.equal(outcome.kind, "not-updated");
  assert.deepEqual(updates.state.blocked?.files, ["readme.md"]);
  assert.match(updates.state.blocked.reason, /changed by hand/);
  assert.equal(
    readFileSync(join(folder, "readme.md"), "utf8"),
    "changed by hand\n",
  );
});

test("a file changed by hand that the new changes leave alone stays, and the update goes ahead", async () => {
  const { folder, merge } = world();
  merge("notes.md", "Notes");
  writeFileSync(join(folder, "readme.md"), "changed by hand\n");
  const updates = new ProjectUpdates({ root: folder });
  await updates.look();
  assert.equal(updates.state.blocked, null);
  assert.deepEqual(await updates.update(), { kind: "updated", count: 1 });
  assert.equal(readFileSync(join(folder, "notes.md"), "utf8").trim(), "Notes");
  assert.equal(
    readFileSync(join(folder, "readme.md"), "utf8"),
    "changed by hand\n",
  );
});

test("a lock file npm rewrote here does not stop an update that brings a new one", async () => {
  // A new Kobble changes package-lock.json; the install after the last
  // update had rewritten it here. The install after this one writes it
  // again, so the update takes theirs.
  const { folder, merge } = world();
  merge("package-lock.json", "lock with the old Kobble");
  const updates = new ProjectUpdates({ root: folder });
  assert.equal((await updates.update()).kind, "updated");
  writeFileSync(join(folder, "package-lock.json"), "rewritten by npm\n");
  merge("package-lock.json", "lock with the new Kobble");
  await updates.look();
  assert.equal(updates.state.blocked, null);
  assert.deepEqual(await updates.update(), { kind: "updated", count: 1 });
  assert.equal(
    readFileSync(join(folder, "package-lock.json"), "utf8").trim(),
    "lock with the new Kobble",
  );
});

test("another branch, or saved changes of its own, stop the update", async () => {
  const { folder, merge } = world();
  merge("notes.md", "Notes");
  git(folder, "switch", "--quiet", "-c", "trying");
  const updates = new ProjectUpdates({ root: folder });
  await updates.update();
  assert.match(updates.state.blocked?.reason ?? "", /branch "trying"/);
  git(folder, "switch", "--quiet", "main");
  writeFileSync(join(folder, "notes.md"), "mine\n");
  git(folder, "add", ".");
  git(folder, "commit", "--quiet", "-m", "Mine");
  await updates.update();
  assert.match(updates.state.blocked?.reason ?? "", /1 saved change/);
});

test("a file git does not keep, in the new version's way, stops the update and is named", async () => {
  const { folder, merge } = world();
  merge("notes.md", "Notes");
  writeFileSync(join(folder, "notes.md"), "mine\n");
  const updates = new ProjectUpdates({ root: folder });
  const outcome = await updates.update();
  assert.equal(outcome.kind, "not-updated");
  assert.deepEqual(updates.state.blocked?.files, ["notes.md"]);
  assert.equal(readFileSync(join(folder, "notes.md"), "utf8"), "mine\n");
});

test("what the factory left in the way is cleared: a run file moved aside, a file the same as theirs taken away", async () => {
  // An older builder saved a check's screenshot here as well as in its
  // copy; the merged pull request brings it again, a little different.
  const { folder, merge } = world();
  merge("factory/runs/issue-9-check.png", "the check, round 2");
  merge("notes.md", "Notes");
  mkdirSync(join(folder, "factory", "runs"), { recursive: true });
  writeFileSync(
    join(folder, "factory", "runs", "issue-9-check.png"),
    "round 1\n",
  );
  writeFileSync(join(folder, "notes.md"), "Notes\n");
  const updates = new ProjectUpdates({ root: folder });
  assert.deepEqual(await updates.update(), { kind: "updated", count: 2 });
  assert.equal(
    readFileSync(
      join(folder, "factory", "runs", "issue-9-check.png"),
      "utf8",
    ).trim(),
    "the check, round 2",
  );
  const kept = git(folder, "rev-parse", "--absolute-git-dir");
  const aside = execFileSync(
    "/usr/bin/find",
    [join(kept, "kobble-leftovers"), "-name", "issue-9-check.png"],
    { encoding: "utf8" },
  ).trim();
  assert.equal(readFileSync(aside, "utf8"), "round 1\n");
});

test("a .gitignore the factory added lines to here does not stop an update that brings them", async () => {
  const { folder, merge } = world();
  merge("factory/.gitignore", "settings/");
  const updates = new ProjectUpdates({ root: folder });
  assert.equal((await updates.update()).kind, "updated");
  writeFileSync(
    join(folder, "factory", ".gitignore"),
    "settings/\nkobble/test-shots/\n",
  );
  merge(
    "factory/.gitignore",
    "settings/\nkobble/test-shots/\nkobble/support-pictures/",
  );
  await updates.look();
  assert.equal(updates.state.blocked, null);
  assert.deepEqual(await updates.update(), { kind: "updated", count: 1 });
  // A line only this folder has stops it, as any change by hand.
  writeFileSync(join(folder, "factory", ".gitignore"), "mine/\n");
  merge("factory/.gitignore", "theirs/");
  await updates.update();
  const { state } = updates;
  assert.deepEqual(state.blocked?.files, ["factory/.gitignore"]);
});

test("without GitHub it says so and changes nothing", async () => {
  const { folder, base } = world();
  git(folder, "remote", "set-url", "origin", join(base, "gone.git"));
  const updates = new ProjectUpdates({ root: folder });
  assert.deepEqual(await updates.update(), {
    kind: "not-updated",
    reason: "GitHub could not be reached",
  });
  assert.equal(updates.state.offline, true);
});

test("Update by itself is on unless switched off, is kept as a setting, and switching it on updates", async () => {
  const { folder, base, merge } = world();
  merge("notes.md", "Notes");
  const root = join(base, "factory");
  mkdirSync(root);
  const choice = {
    read: () => updatesByItself(root),
    write: (on: boolean) => {
      chooseUpdatesByItself(root, on);
    },
  };
  assert.equal(updatesByItself(root), true);
  chooseUpdatesByItself(root, false);
  const updates = new ProjectUpdates({ root: folder, choice });
  assert.equal(updates.state.byItself, false);
  updates.chooseByItself(true);
  assert.equal(
    new ProjectUpdates({ root: folder, choice }).state.byItself,
    true,
  );
  await new Promise((resolve) => setTimeout(resolve, 50));
  while (updates.state.updating)
    await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(existsSync(join(folder, "notes.md")), true);
});

test("following looks again and again, and updates only with the switch on", async () => {
  const { folder, merge } = world();
  merge("notes.md", "Notes");
  const updates = new ProjectUpdates({ root: folder });
  const stop = updates.follow(10);
  while (updates.state.lastLookAt === null)
    await new Promise((resolve) => setTimeout(resolve, 20));
  stop();
  while (updates.state.looking)
    await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(updates.state.waiting.count, 1);
  assert.equal(existsSync(join(folder, "notes.md")), false);
});

test("what comes after an update is part of it, with the changed files and each step", async () => {
  const { folder, merge } = world();
  merge("package.json", "{}");
  const seen: { changed: string[]; steps: (string | null)[] } = {
    changed: [],
    steps: [],
  };
  const updates = new ProjectUpdates({
    root: folder,
    after: (changed, say) => {
      seen.changed = changed;
      say("Installing what the changes need");
      return Promise.resolve();
    },
  });
  updates.subscribe((state) => seen.steps.push(state.step));
  assert.deepEqual(await updates.update(), { kind: "updated", count: 1 });
  assert.deepEqual(seen.changed, ["package.json"]);
  assert.ok(seen.steps.includes("Installing what the changes need"));
  assert.equal(updates.state.step, null);
});

test("following with the switch on updates, and the update finishes with what comes after", async () => {
  const { folder, merge } = world();
  merge("notes.md", "Notes");
  let after = 0;
  const updates = new ProjectUpdates({
    root: folder,
    choice: { read: () => true, write: () => {} },
    after: () => {
      after += 1;
      return Promise.resolve();
    },
  });
  const stop = updates.follow(10);
  while (after === 0) await new Promise((resolve) => setTimeout(resolve, 20));
  stop();
  while (updates.state.updating)
    await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(existsSync(join(folder, "notes.md")), true);
});

test("it follows the project's base branch when that is not main", async () => {
  const { folder, merge } = world("trunk");
  merge("notes.md", "Notes on trunk");
  const updates = new ProjectUpdates({ root: folder });
  assert.deepEqual(await updates.update(), { kind: "updated", count: 1 });
  assert.equal(
    readFileSync(join(folder, "notes.md"), "utf8").trim(),
    "Notes on trunk",
  );
});
