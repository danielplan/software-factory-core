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

import { run } from "@software-factory/core";

import { ENOUGH_ROOM_BYTES } from "../src/disk-room.ts";
import { homeOf } from "../src/prototypes/copies.ts";
import {
  CopyUpkeep,
  tidyCopies,
  type UpkeepOptions,
} from "../src/prototypes/upkeep.ts";

const git = (...args: string[]) => run("git", args);
const DAY = 24 * 3_600_000;
// A month from now: every copy made in the test is a month unused.
const LATER = Date.now() + 30 * DAY;

async function project() {
  const folder = realpathSync(mkdtempSync(join(tmpdir(), "upkeep-")));
  const source = join(folder, "shop");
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
  const copy = async (path: string, branch: string | null) => {
    const at = join(homeOf(source), path);
    mkdirSync(join(at, ".."), { recursive: true });
    await (branch
      ? git("-C", source, "worktree", "add", "--quiet", "-b", branch, at)
      : git("-C", source, "worktree", "add", "--quiet", "--detach", at));
    // Installed packages are ignored files: they go with the copy.
    mkdirSync(join(at, "node_modules"));
    writeFileSync(join(at, "node_modules", "big.js"), "x");
    return at;
  };
  return { source, copy };
}

function options(
  source: string,
  more: Partial<UpkeepOptions> = {},
): UpkeepOptions {
  return {
    project: source,
    finished: () => false,
    busy: () => false,
    days: () => 14,
    say: () => undefined,
    now: () => LATER,
    freeBytes: () => 100 * ENOUGH_ROOM_BYTES,
    inUse: () => Promise.resolve([]),
    ...more,
  };
}

test("a handed-off or dropped exploration's copies all go, with what is beside them; the branches stay", async () => {
  const { source, copy } = await project();
  const a = await copy("X-1/a", "proto/X-1-a");
  writeFileSync(`${a}.maker-session`, "s");
  const said: string[] = [];

  const tidied = await tidyCopies(
    options(source, {
      finished: (idea) => idea === "X-1",
      days: () => 0,
      say: (line) => said.push(line),
    }),
  );

  assert.deepEqual(tidied.removed, [a]);
  assert.equal(existsSync(join(homeOf(source), "X-1")), false);
  assert.match(await git("-C", source, "branch", "--list"), /proto\/X-1-a/);
  assert.doesNotMatch(await git("-C", source, "worktree", "list"), /X-1/);
  assert.match(said.at(-1) ?? "", /Prototype copies taken away: 1/);
});

test("an open exploration's copy nobody used for the days set goes, its marks but the used one stay; one used lately stays", async () => {
  const { source, copy } = await project();
  const old = await copy("X-2/a", "proto/X-2-a");
  writeFileSync(`${old}.used`, new Date().toISOString());
  writeFileSync(`${old}.maker-session`, "s");
  const recent = await copy("X-3/a", "proto/X-3-a");
  writeFileSync(`${recent}.used`, new Date(LATER - DAY).toISOString());

  const tidied = await tidyCopies(options(source));

  assert.deepEqual(tidied.removed, [old]);
  assert.equal(existsSync(old), false);
  assert.equal(existsSync(`${old}.used`), false);
  assert.equal(existsSync(`${old}.maker-session`), true);
  assert.equal(existsSync(recent), true);
  assert.match(await git("-C", source, "branch", "--list"), /proto\/X-2-a/);
});

test("a card's copy, on a branch or detached, goes once unused too", async () => {
  const { source, copy } = await project();
  const card = await copy("issue-7", "factory/issue-7");
  const loose = await copy("issue-8", null);

  const tidied = await tidyCopies(options(source));

  assert.deepEqual(
    tidied.removed.toSorted((a, b) => a.localeCompare(b)),
    [card, loose],
  );
});

test("nothing that could be lost goes: changes, a program in it, the factory on it, a lock", async () => {
  const { source, copy } = await project();
  const changed = await copy("X-1/a", "proto/X-1-a");
  writeFileSync(join(changed, "new.txt"), "unsaved");
  const used = await copy("X-1/b", "proto/X-1-b");
  const made = await copy("X-2/a", "proto/X-2-a");
  const locked = await copy("X-3/a", "proto/X-3-a");
  await git("-C", source, "worktree", "lock", locked);

  const tidied = await tidyCopies(
    options(source, {
      busy: (idea, key) => idea === "X-2" && key === "a",
      inUse: () => Promise.resolve([join(used, "src")]),
    }),
  );

  assert.deepEqual(tidied.removed, []);
  assert.deepEqual(
    Object.fromEntries(tidied.kept.map((one) => [one.path, one.why])),
    {
      [changed]: "it has changes not committed",
      [used]: "a program is running in it",
      [made]: "the factory is making or running it",
      [locked]: "it is locked",
    },
  );
});

test("an exploration still being made in is not taken away even when finished", async () => {
  const { source, copy } = await project();
  const a = await copy("X-1/a", "proto/X-1-a");

  const tidied = await tidyCopies(
    options(source, { finished: () => true, busy: () => true, days: () => 0 }),
  );

  assert.deepEqual(tidied.removed, []);
  assert.equal(existsSync(a), true);
});

test("0 days keeps open explorations' copies, but a nearly full disk takes the ones unused for an hour", async () => {
  const { source, copy } = await project();
  const a = await copy("X-1/a", "proto/X-1-a");

  const kept = await tidyCopies(options(source, { days: () => 0 }));
  assert.deepEqual(kept.removed, []);

  const said: string[] = [];
  const low = await tidyCopies(
    options(source, {
      days: () => 0,
      freeBytes: () => ENOUGH_ROOM_BYTES - 1,
      say: (line) => said.push(line),
    }),
  );
  assert.deepEqual(low.removed, [a]);
  assert.match(said.at(-1) ?? "", /the disk was nearly full/);
});

test("with no prototypes folder there is nothing to do", async () => {
  const { source } = await project();
  const tidied = await tidyCopies(options(source));
  assert.deepEqual(tidied, { removed: [], kept: [], freed: 0 });
});

test("the upkeep looks at most once an hour, every five minutes when the disk is nearly full", async () => {
  const { source, copy } = await project();
  await copy("X-1/a", "proto/X-1-a");
  let now = LATER;
  let free = 100 * ENOUGH_ROOM_BYTES;
  let looked = 0;
  const upkeep = new CopyUpkeep(
    options(source, {
      now: () => now,
      freeBytes: () => free,
      // Counts the looks (once for X-1 each); nothing goes.
      finished: () => {
        looked++;
        return false;
      },
      days: () => 0,
    }),
  );
  const settled = () => upkeep.settled();

  upkeep.due();
  await settled();
  now += 30 * 60_000;
  upkeep.due();
  await settled();
  assert.equal(looked, 1, "not again within the hour");

  free = 0;
  now += 10 * 60_000;
  upkeep.due();
  await settled();
  assert.equal(looked, 2, "the disk nearly full: again after five minutes");
  now += 60_000;
  upkeep.due();
  await settled();
  assert.equal(looked, 2);

  await upkeep.now();
  assert.equal(looked, 3, "asked to look now, it looks");
});

test("a prototype with a commit that was not pushed stays", async () => {
  const { source, copy } = await project();
  const a = await copy("X-4/a", "proto/X-4-a");
  const origin = `${source}-origin.git`;
  await git("init", "--quiet", "--bare", origin);
  await git("-C", source, "remote", "add", "origin", origin);
  await git("-C", source, "push", "--quiet", "origin", "main", "proto/X-4-a");
  await git(
    "-C",
    a,
    "-c",
    "user.name=t",
    "-c",
    "user.email=t@t",
    "commit",
    "--allow-empty",
    "-qm",
    "Not pushed",
  );

  const kept = await tidyCopies(options(source));
  assert.deepEqual(kept.removed, []);
  assert.deepEqual(kept.kept, [
    { path: a, why: "it has commits that are not on the code host" },
  ]);

  await git("-C", a, "push", "--quiet", "origin", "HEAD:proto/X-4-a");
  assert.deepEqual((await tidyCopies(options(source))).removed, [a]);
});
