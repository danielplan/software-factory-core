import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  realpathSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { addProject, generalRoot, run } from "@software-factory/core";

import {
  ProjectsTidying,
  projectsToTidy,
} from "../src/app/hub/tidy-projects.ts";
import { noteFactory, notedFolders } from "../src/known-folders.ts";
import { homeOf } from "../src/prototypes/copies.ts";
import { copiesFolder } from "../src/extensions/factory/builder/connect-work.ts";

// The hub tidies the copies of every project it knows, also while that
// project's factory is closed, and leaves one with its own factory running
// to that factory.

const git = (...args: string[]) => run("git", args);
const GB = 1024 ** 3;
const DAY = 24 * 3_600_000;
// A month from now: every copy made in the test is a month unused.
const LATER = Date.now() + 30 * DAY;

async function shop(name: string, parent = tmpdir()) {
  const folder = realpathSync(mkdtempSync(join(parent, "tidy-projects-")));
  const source = join(folder, name);
  mkdirSync(source);
  await git("-C", source, "init", "--quiet", "-b", "main");
  writeFileSync(join(source, ".gitignore"), "node_modules\n");
  writeFileSync(join(source, "README.md"), "A shop");
  await git("-C", source, "add", ".");
  await git(
    "-C",
    source,
    "-c",
    "user.name=t",
    "-c",
    "user.email=t@t",
    "commit",
    "-qm",
    "x",
  );
  // A finished prototype's copy, with the packages it was given.
  const copyAt = async (where: string, branch: string) => {
    mkdirSync(join(where, ".."), { recursive: true });
    await git("-C", source, "worktree", "add", "--quiet", "-b", branch, where);
    mkdirSync(join(where, "node_modules"));
    writeFileSync(join(where, "node_modules", "big.js"), "x");
    return where;
  };
  const prototype = (n: number) =>
    copyAt(
      join(homeOf(source), `issue-${String(n)}`),
      `factory/issue-${String(n)}`,
    );
  const build = (n: number) =>
    copyAt(
      join(copiesFolder(source), `build-${String(n)}`),
      `build-${String(n)}`,
    );
  return { source, prototype, build };
}

function tidying(
  home: string,
  more: Partial<ConstructorParameters<typeof ProjectsTidying>[0]> = {},
) {
  return new ProjectsTidying({
    home,
    say: () => undefined,
    now: () => LATER,
    free: () => 100 * GB,
    running: () => false,
    inUse: () => Promise.resolve([]),
    ...more,
  });
}

test("the copies of a project whose factory is closed go; one with unsaved work stays", async () => {
  const home = mkdtempSync(join(tmpdir(), "tidy-home-"));
  const a = await shop("alpha");
  const b = await shop("beta");
  addProject(home, a.source);
  addProject(home, b.source);
  const gone = await a.prototype(1);
  const kept = await b.prototype(1);
  writeFileSync(join(kept, "wip.txt"), "not committed");

  const done = await tidying(home).tidyAll();

  assert.equal(existsSync(gone), false);
  assert.equal(existsSync(kept), true);
  assert.equal(existsSync(join(kept, "wip.txt")), true);
  assert.deepEqual(
    done.map((one) => one.removed),
    [[gone], []],
  );
});

test("a project with its own factory running is left to that factory", async () => {
  const home = mkdtempSync(join(tmpdir(), "tidy-home-"));
  const a = await shop("alpha");
  const b = await shop("beta");
  addProject(home, a.source);
  addProject(home, b.source);
  const mine = await a.prototype(1);
  const theirs = await b.prototype(1);
  const idle = await b.build(1);

  await tidying(home, { running: (project) => project === b.source }).tidyAll();

  assert.equal(existsSync(mine), false);
  assert.equal(existsSync(theirs), true);
  assert.equal(existsSync(join(idle, "node_modules")), true);
});

test("a project a factory noted is tidied, though it is not on the hub's list; a folder that is gone is skipped", async () => {
  const home = mkdtempSync(join(tmpdir(), "tidy-home-"));
  const a = await shop("alpha");
  noteFactory(home, a.source);
  noteFactory(home, a.source);
  noteFactory(home, join(tmpdir(), "no-such-project-662"));
  assert.equal(notedFolders(home).length, 2);
  assert.deepEqual(projectsToTidy(home), [a.source]);
  const copy = await a.prototype(1);

  await tidying(home).tidyAll();

  assert.equal(existsSync(copy), false);
});

test("a build copy idle for a day gives its packages back, a prototype copy is taken away; nothing else goes", async () => {
  const home = mkdtempSync(join(tmpdir(), "tidy-home-"));
  const a = await shop("alpha");
  noteFactory(home, a.source);
  const build = await a.build(1);
  writeFileSync(join(build, "wip.txt"), "not committed");

  const done = await tidying(home).tidyAll();

  assert.equal(existsSync(join(build, "node_modules")), false);
  assert.equal(existsSync(join(build, "wip.txt")), true);
  assert.deepEqual(done[0]?.emptied, [build]);
  assert.equal(existsSync(a.source), true);
});

test("with room, a project set to never remove keeps its unused copies; a nearly full disk takes them anyway", async () => {
  const previous = process.env.SOFTWARE_FACTORY_HOME;
  const settings = mkdtempSync(join(tmpdir(), "tidy-settings-"));
  process.env.SOFTWARE_FACTORY_HOME = settings;
  try {
    mkdirSync(join(generalRoot(), "settings"), { recursive: true });
    writeFileSync(
      join(generalRoot(), "settings", "prototypes.env"),
      "FACTORY_PROTOTYPES_REMOVE_AFTER_DAYS=0\n",
    );
    const home = mkdtempSync(join(tmpdir(), "tidy-home-"));
    const a = await shop("alpha");
    noteFactory(home, a.source);
    const copy = await a.prototype(1);

    await tidying(home).tidyAll();
    assert.equal(existsSync(copy), true);

    await tidying(home, { free: () => 3 * GB }).tidyAll();
    assert.equal(existsSync(copy), false);
  } finally {
    if (previous === undefined) delete process.env.SOFTWARE_FACTORY_HOME;
    else process.env.SOFTWARE_FACTORY_HOME = previous;
  }
});

test("it looks at most once an hour, every five minutes while the disk is nearly full", async () => {
  const home = mkdtempSync(join(tmpdir(), "tidy-home-"));
  const a = await shop("alpha");
  noteFactory(home, a.source);
  let at = LATER;
  let free = 100 * GB;
  const asked: number[] = [];
  const tidy = tidying(home, {
    now: () => at,
    free: () => {
      asked.push(at);
      return free;
    },
  });
  const copy = await a.prototype(1);
  tidy.due();
  await tidy.settled();
  assert.equal(existsSync(copy), false);

  // Within the hour and with room: nothing is looked at.
  const second = await a.prototype(2);
  at += 10 * 60_000;
  tidy.due();
  await tidy.settled();
  assert.equal(existsSync(second), true);

  // Five minutes on with the disk nearly full: it looks again.
  free = 3 * GB;
  at += 5 * 60_000;
  tidy.due();
  await tidy.settled();
  assert.equal(existsSync(second), false);
});
