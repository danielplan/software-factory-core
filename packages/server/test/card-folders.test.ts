import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { run } from "@software-factory/core";

import { STUCK_LABEL } from "../src/cards/cards.ts";
import type { CodeHost } from "../src/code-host.ts";
import { CardCopies } from "../src/extensions/factory/builder/card-copies.ts";
import { emptyIdleFolder } from "../src/extensions/factory/builder/card-folders.ts";
import { mainCopyFolder } from "../src/extensions/factory/builder/main-fails.ts";
import { roomFor } from "../src/extensions/factory/builder/tidy-copies.ts";
import { homeOf } from "../src/prototypes/copies.ts";
import { git } from "./git-project.ts";
import { board, BRANCH, idle, twoComputers } from "./two-computers.ts";

// Folders go when their card is done, with everything made beside them, and
// never with work still needed (card #873).

const DAY = 24 * 3_600_000;

const put = (folder: string, name: string, text = "x") => {
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, name), text);
};

// Everything Kobble makes beside a card's folder.
function beside(copy: string): string[] {
  const made = [
    "-demo",
    "-demo-server",
    "-demo-server-factory-copies",
    "-demo-kobble",
    "-prototypes",
    "-home",
    "-data",
  ].map((end) => `${copy}${end}`);
  for (const folder of made) put(folder, "file");
  writeFileSync(`${copy}.ports.json`, "{}");
  return [...made, `${copy}.ports.json`];
}

// A card's copy with unfinished work, packages and a build.
async function started(a: ReturnType<typeof twoComputers>["a"]) {
  await a.cards.take(7, false);
  const copy = await a.open();
  put(copy, ".gitignore", "node_modules\nlocal.db\ndist\n");
  put(copy, "half.txt", "half");
  put(join(copy, "node_modules", "left-pad"), "i.js");
  put(join(copy, "dist"), "main.js");
  return copy;
}

const stuck = [
  {
    number: 7,
    stage: "backlog" as const,
    closed: false,
    labels: [STUCK_LABEL],
  },
];
const merged = [{ number: 7, stage: "done" as const, closed: true }];

test("a stuck card's folder stays after 30 days; only its packages and build go, never while a program runs beside it", async () => {
  const { a } = twoComputers();
  const copy = await started(a);
  put(`${copy}-demo`, "file");
  const later = () => Date.now() + 30 * DAY;

  const busy = await emptyIdleFolder(copy, {
    now: later,
    inUse: () => Promise.resolve([`${copy}-demo`]),
  });
  assert.equal(busy, false);
  assert.equal(existsSync(join(copy, "node_modules")), true);
  // Used within a day: untouched.
  assert.equal(await emptyIdleFolder(copy), false);

  assert.equal(
    await emptyIdleFolder(copy, {
      now: later,
      inUse: () => Promise.resolve([]),
    }),
    true,
  );
  assert.equal(existsSync(join(copy, "node_modules")), false);
  assert.equal(existsSync(join(copy, "dist")), false);
  assert.equal(readFileSync(join(copy, "half.txt"), "utf8"), "half");

  await a.cards.settle(stuck, idle);
  // A nearly full disk: making room leaves the card's folder.
  const merged = { find: () => Promise.resolve({ state: "MERGED" }) };
  await roomFor(
    { project: a.source, now: later },
    a.copies,
    merged as unknown as CodeHost,
  )(() => 0);
  assert.equal(readFileSync(join(copy, "half.txt"), "utf8"), "half");
});

test("a merged card leaves nothing named after it and no check of main; card 70 is untouched", async () => {
  const { a } = twoComputers();
  const copy = await started(a);
  const made = beside(copy);
  const other = join(a.copies, "card-70-data");
  put(other, "file");
  const main = mainCopyFolder(copy);
  git(a.source, "worktree", "add", "--quiet", "--detach", main);

  await a.cards.settle(merged, idle);

  for (const one of [copy, main, ...made])
    assert.equal(existsSync(one), false, one);
  assert.equal(existsSync(other), true);
  // What was not on the code host was saved there first.
  const saved = await run("git", [
    "-C",
    a.source,
    "ls-remote",
    "origin",
    "refs/kobble/saved/issue-7",
  ]);
  assert.match(saved, /issue-7/);
});

test("a card in Review keeps its data, and loses it when merged", async () => {
  const { a } = twoComputers();
  const copy = await started(a);
  const made = beside(copy);
  await a.cards.settle(board("review"), idle);
  assert.equal(existsSync(copy), false);
  assert.equal(existsSync(`${copy}-data`), true);
  for (const one of made.filter((path) => path !== `${copy}-data`))
    assert.equal(existsSync(one), false, one);

  await a.cards.settle(board("review"), idle);
  assert.equal(existsSync(`${copy}-data`), true);
  await a.cards.settle(merged, idle);
  assert.equal(existsSync(`${copy}-data`), false);
});

test("when the code host cannot be reached, the folder stays with its work, said once", async () => {
  const { folder, a } = twoComputers();
  const copy = await started(a);
  beside(copy);
  git(a.source, "remote", "set-url", "--push", "origin", join(folder, "gone"));
  await a.cards.settle(merged, idle).catch(() => undefined);
  await a.cards.settle(merged, idle).catch(() => undefined);
  assert.equal(readFileSync(join(copy, "half.txt"), "utf8"), "half");
  assert.equal(existsSync(`${copy}-data`), true);
  assert.equal(a.said.filter((line) => /card-7/.test(line)).length, 1);
});

test("a card the board does not list goes only when it can be told to be closed", async () => {
  const { a } = twoComputers();
  put(join(a.copies, "card-9-data"), "file");
  const left = join(a.copies, "card-9-data");
  const cards = (closed?: (n: number) => Promise<boolean>) =>
    new CardCopies({
      project: a.source,
      copies: a.copies,
      by: () => ({ builder: "id-mac", computer: "mac" }),
      copyOf: () => Promise.reject(new Error("not needed")),
      ...(closed ? { closed } : {}),
    });
  await cards().clearFinished([], idle);
  await cards(() => Promise.reject(new Error("down"))).clearFinished([], idle);
  assert.equal(existsSync(left), true);
  await cards(() => Promise.resolve(true)).clearFinished([], idle);
  assert.equal(existsSync(left), false);
});

test("a merged card's prototype goes with what is beside it, what was in it saved first", async () => {
  const { a } = twoComputers();
  const prototype = join(homeOf(a.source), "issue-7");
  git(a.source, "worktree", "add", "--quiet", "-b", BRANCH, prototype);
  put(prototype, "idea.txt");
  put(`${prototype}-demo`, "file");
  writeFileSync(`${prototype}.ports.json`, "{}");
  utimesSync(prototype, new Date(), new Date());

  await a.cards.settle(merged, idle);

  for (const one of ["", "-demo", ".ports.json"])
    assert.equal(existsSync(`${prototype}${one}`), false, one);
  assert.match(
    await run("git", ["-C", a.source, "ls-remote", "origin"]),
    /refs\/kobble\/saved\/issue-7/,
  );
  rmSync(homeOf(a.source), { recursive: true, force: true });
});
