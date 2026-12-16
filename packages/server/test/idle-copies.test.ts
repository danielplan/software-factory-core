import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { run } from "@software-factory/core";

import { type Card, STUCK_LABEL } from "../src/cards/cards.ts";
import {
  emptyIdleCopies,
  emptyingIdle,
  type IdleSettings,
} from "../src/extensions/factory/builder/idle-copies.ts";

// A build copy that no card has used for a day gives its space back: its
// installed packages and build output go, nothing else. Its code, branch,
// commits, uncommitted work and settings stay, and the next card installs
// the packages again by itself.

const git = (...args: string[]) => run("git", args);
const DAY = 24 * 3_600_000;

async function project() {
  const folder = realpathSync(mkdtempSync(join(tmpdir(), "idle-")));
  const source = join(folder, "shop");
  const copies = join(folder, "shop-factory-copies");
  mkdirSync(join(source, "app"), { recursive: true });
  mkdirSync(copies);
  await git("-C", source, "init", "--quiet", "-b", "main");
  writeFileSync(join(source, ".gitignore"), "node_modules\ndist\n.env\n");
  writeFileSync(join(source, "README.md"), "A shop");
  writeFileSync(join(source, "app", "product.json"), "{}\n");
  writeFileSync(join(source, "app", "kept.txt"), "tracked");
  await git("-C", source, "add", "-A");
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
  // A copy as the factory leaves it: packages, a build, a settings file.
  const copy = async (name: string, branch: string, where = copies) => {
    const at = join(where, name);
    await git("-C", source, "worktree", "add", "--quiet", "-b", branch, at);
    for (const folder of [at, join(at, "app")]) {
      mkdirSync(join(folder, "node_modules", "left-pad"), { recursive: true });
      writeFileSync(join(folder, "node_modules", "left-pad", "i.js"), "x");
    }
    mkdirSync(join(at, "app", "dist"));
    writeFileSync(join(at, "app", "dist", "main.js"), "built");
    writeFileSync(join(at, "app", ".env"), "PORT=1\n");
    return at;
  };
  return { folder, source, copies, copy };
}

function settings(
  p: { source: string; copies: string },
  more: Partial<IdleSettings> = {},
): IdleSettings {
  return {
    source: p.source,
    copies: p.copies,
    cardsInUse: () => Promise.resolve(new Set<number>()),
    working: () => [],
    inUse: () => Promise.resolve([]),
    now: () => Date.now() + 2 * DAY,
    say: () => undefined,
    ...more,
  };
}

test("a copy idle for over a day loses its packages and build, and keeps everything else", async () => {
  const p = await project();
  const at = await p.copy("build", "factory/issue-4");
  writeFileSync(join(at, "unsaved.txt"), "not committed");
  writeFileSync(join(at, "app", "kept.txt"), "edited");
  const upgrade = await p.copy("kobble-upgrade", "upgrade-1");

  const done = await emptyIdleCopies(settings(p));

  assert.deepEqual(
    done.emptied.toSorted((a, b) => a.localeCompare(b)),
    [at, upgrade],
  );
  for (const folder of [at, upgrade]) {
    assert.equal(existsSync(join(folder, "node_modules")), false);
    assert.equal(existsSync(join(folder, "app", "node_modules")), false);
    assert.equal(existsSync(join(folder, "app", "dist")), false);
    assert.equal(readFileSync(join(folder, "app", ".env"), "utf8"), "PORT=1\n");
  }
  assert.equal(readFileSync(join(at, "unsaved.txt"), "utf8"), "not committed");
  assert.equal(readFileSync(join(at, "app", "kept.txt"), "utf8"), "edited");
  assert.match(
    await git("-C", p.source, "branch", "--list", "factory/issue-4"),
    /issue-4/,
  );
  // Asked again, there is nothing left to take.
  assert.deepEqual((await emptyIdleCopies(settings(p))).emptied, []);
});

test("a copy used within the day, or one a card uses, is left alone", async () => {
  const p = await project();
  const recent = await p.copy("build", "factory/issue-1");
  const doing = await p.copy("build-2", "factory/issue-2");
  const stuck = await p.copy("build-3", "factory/issue-3");

  const done = await emptyIdleCopies(
    settings(p, {
      cardsInUse: () => Promise.resolve(new Set([2, 3])),
    }),
  );
  assert.deepEqual(done.emptied, [recent]);
  assert.equal(existsSync(join(doing, "node_modules")), true);
  assert.equal(existsSync(join(stuck, "node_modules")), true);

  const lately = await emptyIdleCopies(settings(p, { now: () => Date.now() }));
  assert.deepEqual(lately.emptied, []);
});

test("a copy the factory works in, or with a program running in it, is left alone", async () => {
  const p = await project();
  const working = await p.copy("build", "factory/issue-1");
  const running = await p.copy("build-2", "factory/issue-2");

  const done = await emptyIdleCopies(
    settings(p, {
      working: () => [working],
      inUse: () => Promise.resolve([join(running, "app")]),
    }),
  );

  assert.deepEqual(done.emptied, []);
  assert.equal(existsSync(join(working, "node_modules")), true);
  assert.equal(existsSync(join(running, "app", "dist")), true);
});

test("only what git ignores goes: a build folder git keeps stays, and copies elsewhere are not the factory's", async () => {
  const p = await project();
  const at = await p.copy("build", "factory/issue-1");
  // A `dist` the project keeps in git on purpose.
  await git("-C", at, "add", "-f", join("app", "dist", "main.js"));
  await git(
    "-C",
    at,
    "-c",
    "user.name=t",
    "-c",
    "user.email=t@t",
    "commit",
    "-qm",
    "dist",
  );
  const outside = await p.copy("elsewhere", "other", p.folder);

  const done = await emptyIdleCopies(settings(p));

  assert.deepEqual(done.emptied, [at]);
  assert.equal(existsSync(join(at, "node_modules")), false);
  assert.equal(existsSync(join(at, "app", "node_modules")), false);
  assert.equal(
    readFileSync(join(at, "app", "dist", "main.js"), "utf8"),
    "built",
  );
  assert.equal(existsSync(join(outside, "node_modules")), true);
});

test("the board says which copies cards use: in progress, stuck or waiting for an answer, open ones only", async () => {
  const p = await project();
  const names = ["build", "build-2", "build-3", "build-4", "build-5"];
  const copies: string[] = [];
  for (const [index, name] of names.entries())
    copies.push(await p.copy(name, `factory/issue-${String(index + 1)}`));
  const card = (number: number, more: Partial<Card>): Card => ({
    number,
    title: "",
    stage: "backlog",
    column: "",
    url: "",
    labels: [],
    closed: false,
    waitsFor: [],
    ...more,
  });

  await emptyingIdle({
    project: p.source,
    copies: p.copies,
    cards: {
      list: () =>
        Promise.resolve([
          card(1, { stage: "doing" }),
          card(2, { labels: [STUCK_LABEL] }),
          card(3, {}),
          // Closed: no card uses it any more.
          card(4, { stage: "doing", closed: true }),
          card(5, { stage: "done" }),
        ]),
    },
    waiting: () => new Set([5]),
    working: () => [],
    now: () => Date.now() + 2 * DAY,
  })();

  const kept = copies.map((one) => existsSync(join(one, "node_modules")));
  assert.deepEqual(kept, [true, true, false, false, true]);
});
