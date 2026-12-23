import assert from "node:assert/strict";
import {
  chmodSync,
  existsSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { Workspace } from "@software-factory/core";

import { git } from "./git-project.ts";
import {
  board,
  BRANCH,
  computer,
  idle,
  twoComputers,
} from "./two-computers.ts";

// What is saved for a card is only ever replaced, or taken away, by the
// folder that put it back or wrote it.

const SAVED = "refs/kobble/saved/issue-7";
const holds = (folder: string, file: string) =>
  existsSync(join(folder, file)) && readFileSync(join(folder, file), "utf8");

function started() {
  const { folder, a, b } = twoComputers();
  const origin = join(folder, "origin.git");
  return {
    folder,
    a,
    b,
    saved: () =>
      git(origin, "for-each-ref", "--format=%(objectname)", SAVED).trim(),
    savedFile: (file: string) => git(origin, "show", `${SAVED}:${file}`),
  };
}

// The card's folder made and on its branch, as it is when Kobble closes
// before the saved work is put back.
async function onlyPrepared(one: ReturnType<typeof computer>) {
  const { source, copies } = one;
  await new Workspace(
    { source, workspaces: copies, baseBranch: "main" },
    "card-7",
  ).prepareSharedBranch(BRANCH);
}

test("closed before the saved work was put back: it is not touched, and put back after a restart", async () => {
  const { folder, a, b, saved, savedFile } = started();
  await a.cards.take(7, false);
  writeFileSync(join(await a.open(), "work.txt"), "a");
  await a.cards.settle(board("backlog"), idle);
  const was = saved();
  assert.ok(was);

  await b.cards.take(7, false);
  await onlyPrepared(b);
  await b.cards.save(7);
  assert.equal(saved(), was);
  // Something is in the folder already: said, and still not touched.
  writeFileSync(join(b.copy, "early.txt"), "b");
  await assert.rejects(b.cards.save(7), /other work is saved/);
  assert.equal(saved(), was);

  // Kobble starts again on that computer.
  const again = computer(folder, "server", true, false);
  await again.open();
  assert.equal(holds(b.copy, "work.txt"), "a");
  assert.match(
    git(b.source, "log", "--branches=*-kept-*", "--name-only", "--format="),
    /early\.txt/,
  );
  writeFileSync(join(b.copy, "work.txt"), "b");
  await again.cards.save(7);
  assert.equal(savedFile("work.txt"), "b");
});

test("putting it back fails: what is saved stays, and the next build has it", async () => {
  const { a, b, saved } = started();
  await a.cards.take(7, false);
  writeFileSync(join(await a.open(), "work.txt"), "a");
  await a.cards.settle(board("backlog"), idle);
  const was = saved();

  await b.cards.take(7, false);
  // A hook that fails the checkout of the saved work's commit.
  const hook = join(b.source, ".git", "hooks", "post-checkout");
  writeFileSync(
    hook,
    `#!/bin/sh
[ "$(git rev-parse --abbrev-ref HEAD)" = "${BRANCH}" ] || exit 0
once="$(git rev-parse --git-path once)"
[ ! -e "$once" ] || exit 1
touch "$once"
`,
  );
  chmodSync(hook, 0o755);
  await assert.rejects(b.open(), /checkout failed/);
  // Its branch was made ready; the saved work's own checkout failed.
  assert.ok(existsSync(git(b.copy, "rev-parse", "--git-path", "once").trim()));
  await b.cards.save(7).catch(() => undefined);
  assert.equal(saved(), was);
  rmSync(hook);
  await b.open();
  assert.equal(holds(b.copy, "work.txt"), "a");
});

test("a folder left on the computer that lost the card never replaces newer saved work, also after a restart", async () => {
  const { folder, a, b, saved, savedFile } = started();
  await a.cards.take(7, false);
  const stale = await a.open();
  writeFileSync(join(stale, "work.txt"), "old");
  await a.cards.save(7);
  writeFileSync(join(stale, "work.txt"), "stale");

  await b.cards.takeOver(7);
  assert.equal(holds(await b.open(), "work.txt"), "old");
  writeFileSync(join(b.copy, "work.txt"), "newer");
  await b.cards.settle(board("backlog"), idle);
  assert.equal(existsSync(b.copy), false);
  const newer = saved();

  await a.cards.settle(board("backlog"), idle);
  const again = computer(folder, "mac", true, false);
  await again.cards.settle(board("backlog"), idle);
  assert.equal(saved(), newer);
  assert.equal(savedFile("work.txt"), "newer");
  assert.equal(holds(stale, "work.txt"), "stale");
  assert.match(a.said.join("\n"), /card-7 as it is: .*other work is saved/);
  assert.match(again.said.join("\n"), /card-7 as it is/);

  // Built there again: from the newer work, its own kept on a branch.
  await again.cards.take(7, false);
  await again.open();
  assert.equal(holds(stale, "work.txt"), "newer");
  assert.match(
    git(a.source, "log", "--branches=*-kept-*", "-p", "--format="),
    /\+stale/,
  );
  writeFileSync(join(stale, "work.txt"), "newest");
  await again.cards.settle(board("backlog"), idle);
  assert.equal(savedFile("work.txt"), "newest");
  assert.equal(existsSync(stale), false);
});
