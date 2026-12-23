import assert from "node:assert/strict";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  type Claude,
  type RunOptions,
  Workspace,
} from "@software-factory/core";

import { withPlan } from "../src/cards/cards.ts";
import { CardControls } from "../src/extensions/factory/builder/card-controls.ts";
import { CardCopies } from "../src/extensions/factory/builder/card-copies.ts";
import { Claims } from "../src/extensions/factory/builder/claims.ts";
import { type Kept, setUp, settled } from "./builder-stage.ts";
import { git, inGit } from "./git-project.ts";
import { finishLike } from "./pretend-finish.ts";

// A pretend turn that ends by calling its finish tool, as a real one does.
async function finished(options: RunOptions, said: string) {
  await finishLike(options, said);
  return { ok: true, text: said };
}

// Several computers build from one board. A card has one owner at a time (a
// git ref on origin), a folder of its own there, and its work is saved on
// origin each time its build stops, so another computer can carry on.

const BRANCH = "factory/issue-7";
type Stage = "doing" | "review" | "todo";
const board = (stage: Stage) => [{ number: 7, stage, closed: false }];
const idle = new Set<number>();

// A computer with its own clone of the project, and its factory.
function computer(folder: string, name: string, clone = true) {
  const source = clone ? join(folder, name) : join(folder, "first");
  if (clone) {
    git(folder, "clone", "--quiet", join(folder, "origin.git"), source);
    git(source, "config", "user.email", "test@example.com");
    git(source, "config", "user.name", name);
  }
  const copies = `${join(folder, name)}-factory-copies`;
  const said: string[] = [];
  const cards = new CardCopies({
    project: source,
    copies,
    by: () => ({ builder: `id-${name}`, computer: name }),
    copyOf: (one) =>
      Promise.resolve(
        new Workspace({ source, workspaces: copies, baseBranch: "main" }, one),
      ),
    say: (line) => said.push(line),
  });
  const copy = join(copies, "card-7");
  const open = async () => {
    await (await cards.build(7)).prepareSharedBranch(BRANCH);
    return copy;
  };
  return { source, copies, cards, copy, open, said };
}

function twoComputers() {
  const folder = realpathSync(mkdtempSync(join(tmpdir(), "one-owner-")));
  const first = join(folder, "start");
  mkdirSync(first);
  writeFileSync(join(first, ".gitignore"), "node_modules\nlocal.db\n");
  writeFileSync(join(first, "app.txt"), "one\n");
  writeFileSync(join(first, "old.txt"), "old\n");
  inGit(first);
  const refs = () => git(join(folder, "origin.git"), "for-each-ref");
  return {
    folder,
    a: computer(folder, "mac"),
    b: computer(folder, "server"),
    refs,
  };
}

const status = (copy: string) =>
  git(copy, "status", "--porcelain").trimEnd().split("\n");

test("two builders claim a card at the same moment: exactly one gets it, each time", async () => {
  const { a, b } = twoComputers();
  for (let round = 0; round < 5; round++) {
    const got = await Promise.all([
      a.cards.take(7, false),
      b.cards.take(7, false),
    ]);
    assert.equal(got.filter((other) => other === null).length, 1);
    const [winner, loser] = got[0] === null ? [a, b] : [b, a];
    // The other is told who has it, and does not get it while it is built.
    assert.equal(
      got.find((other) => other !== null),
      winner === a ? "mac" : "server",
    );
    assert.notEqual(await loser.cards.take(7, true), null);
    assert.equal(await winner.cards.take(7, true), null);
    // It leaves building: free again.
    await winner.cards.settle(board("review"), idle);
  }
});

test("a project without an origin keeps the claims in its own repository", async () => {
  const folder = realpathSync(mkdtempSync(join(tmpdir(), "no-origin-")));
  mkdirSync(join(folder, "first"));
  writeFileSync(join(folder, "first", "app.txt"), "one\n");
  inGit(join(folder, "first"));
  git(join(folder, "first"), "remote", "remove", "origin");
  const a = computer(folder, "mac", false);
  const b = computer(folder, "server", false);
  const got = await Promise.all([
    a.cards.take(7, false),
    b.cards.take(7, false),
  ]);
  assert.equal(got.filter((other) => other === null).length, 1);
  const winner = got[0] === null ? a : b;
  const copy = await winner.open();
  writeFileSync(join(copy, "half.txt"), "half");
  await winner.cards.save(7);
  rmSync(copy, { recursive: true });
  git(winner.source, "worktree", "prune");
  assert.equal(
    readFileSync(join(await winner.open(), "half.txt"), "utf8"),
    "half",
  );
});

test("a claim left behind on a card in To do is taken after a while; Build here takes any over", async () => {
  const { a, b } = twoComputers();
  assert.equal(await a.cards.take(7, false), null);
  const later = new Claims(
    b.source,
    () => ({ builder: "id-server", computer: "server" }),
    () => Date.now() + 11 * 60_000,
  );
  // In progress it stays the other's, however old.
  assert.equal(await later.take(7, true), "mac");
  assert.equal(await later.take(7, false), null);
  assert.equal(await a.cards.takenBy(7), "server");

  assert.equal(await a.cards.takeOver(7), true);
  assert.equal(await b.cards.takenBy(7), "mac");
  assert.equal(await a.cards.takenBy(7), null);
});

test("work not committed and not pushed is saved on origin and another computer carries on with it", async () => {
  const { a, b, refs } = twoComputers();
  // A hook that refuses every push: refs that are no branches skip it.
  const hook = join(a.source, ".git", "hooks", "pre-push");
  writeFileSync(hook, "#!/bin/sh\nexit 1\n");
  chmodSync(hook, 0o755);
  await a.cards.take(7, false);
  const mine = await a.open();
  writeFileSync(join(mine, "done.txt"), "committed");
  git(mine, "add", ".");
  git(mine, "commit", "--quiet", "-m", "Not pushed");
  const head = git(mine, "rev-parse", "HEAD");
  writeFileSync(join(mine, "app.txt"), "two\n");
  writeFileSync(join(mine, "new.txt"), "new");
  rmSync(join(mine, "old.txt"));
  writeFileSync(join(mine, ".env"), "SECRET=1");
  writeFileSync(join(mine, "local.db"), "data");
  mkdirSync(join(mine, "node_modules.cloning"));
  writeFileSync(join(mine, "node_modules.cloning", "x.js"), "half");
  const before = status(mine);
  await a.cards.save(7);
  // Nothing in the copy or on its branch changed, and no branch was pushed.
  assert.deepEqual(status(mine), before);
  assert.equal(git(mine, "rev-parse", "HEAD"), head);
  assert.doesNotMatch(refs(), /refs\/heads\/factory/);
  assert.match(refs(), /refs\/kobble\/saved\/issue-7/);

  await b.cards.takeOver(7);
  const theirs = await b.open();
  assert.equal(git(theirs, "rev-parse", "HEAD"), head);
  assert.deepEqual(status(theirs), [" M app.txt", " D old.txt", "?? new.txt"]);
  assert.equal(readFileSync(join(theirs, "app.txt"), "utf8"), "two\n");
  assert.equal(existsSync(join(theirs, ".env")), false);
  assert.equal(existsSync(join(theirs, "local.db")), false);

  // The first computer lost the card: it saves nothing over it.
  writeFileSync(join(mine, "app.txt"), "stale\n");
  const saved = refs();
  await a.cards.save(7);
  assert.equal(refs(), saved);

  // Opened again here, what the copy holds now is newer than what was saved.
  writeFileSync(join(theirs, "app.txt"), "three\n");
  await b.open();
  assert.equal(readFileSync(join(theirs, "app.txt"), "utf8"), "three\n");

  // Once the branch has everything, nothing is kept beside it.
  rmSync(join(theirs, "old.txt"), { force: true });
  git(theirs, "add", ".");
  git(theirs, "commit", "--quiet", "-m", "All of it");
  git(theirs, "push", "--quiet", "origin", BRANCH);
  await b.cards.save(7);
  assert.doesNotMatch(refs(), /refs\/kobble\/saved/);
});

test("a folder goes when its card leaves building, its work saved first; one whose work cannot be saved stays", async () => {
  const { a, b, refs } = twoComputers();
  await a.cards.take(7, false);
  const mine = await a.open();
  writeFileSync(join(mine, "half.txt"), "half");
  await a.cards.settle(board("doing"), idle);
  await a.cards.settle(board("review"), new Set([7]));
  assert.equal(existsSync(mine), true);

  // Another computer took it over before this one saved: only this folder
  // has the work, so it stays, said once.
  await b.cards.takeOver(7);
  await a.cards.settle(board("doing"), idle);
  await a.cards.settle(board("doing"), idle);
  assert.equal(readFileSync(join(mine, "half.txt"), "utf8"), "half");
  assert.equal(a.said.length, 1);
  assert.match(a.said[0] ?? "", /card-7 as it is/);

  // Its own again and out of building: saved, then the folder and the
  // claim go.
  await a.cards.takeOver(7);
  await a.cards.settle(board("todo"), idle);
  assert.equal(existsSync(mine), false);
  assert.match(refs(), /saved\/issue-7/);
  assert.doesNotMatch(refs(), /claims\/issue-7/);
  assert.equal(readFileSync(join(await a.open(), "half.txt"), "utf8"), "half");
});

test("out of reach, nothing is let go of: the folder and the claim stay", async () => {
  const { folder, a } = twoComputers();
  await a.cards.take(7, false);
  const mine = await a.open();
  writeFileSync(join(mine, "half.txt"), "half");
  git(a.source, "remote", "set-url", "--push", "origin", join(folder, "gone"));
  await a.cards.settle(board("review"), idle).catch(() => undefined);
  assert.equal(readFileSync(join(mine, "half.txt"), "utf8"), "half");
  assert.equal(await a.cards.takenBy(7), null);
});

test("coming from an older Kobble: a card's work in `build` moves to its own folder; work on no branch stays there", async () => {
  const { a } = twoComputers();
  const slot = async (name: string, branch: string) => {
    const copy = new Workspace(
      { source: a.source, workspaces: a.copies, baseBranch: "main" },
      name,
    );
    await copy.prepareSharedBranch(branch);
    writeFileSync(join(copy.path, "half.txt"), name);
    return copy.path;
  };
  const build = await slot("build", BRANCH);
  const second = await slot("build-2", "factory/issue-8");
  const third = await slot("build-3", "factory/issue-9");
  git(second, "checkout", "--quiet", "--detach");

  // Taken up before anything was tidied.
  await a.cards.take(7, true);
  const copy = await a.open();
  assert.equal(readFileSync(join(copy, "half.txt"), "utf8"), "build");

  await a.cards.settle(board("doing"), idle);
  assert.equal(existsSync(third), false);
  assert.equal(readFileSync(join(second, "half.txt"), "utf8"), "build-2");
  assert.equal(existsSync(build), false);
  assert.ok(a.said.some((line) => /build-2 as it is/.test(line)));
  const again = await a.cards.build(9);
  await again.prepareSharedBranch("factory/issue-9");
  assert.equal(readFileSync(join(again.path, "half.txt"), "utf8"), "build-3");
});

test("a build that stops is saved, and another computer's builder finishes the card", async () => {
  const { a, b, refs } = twoComputers();
  const kept = new Map<number, Kept>([
    [
      7,
      {
        title: "Hello",
        stage: "todo",
        body: withPlan("Hi.", "Add HELLO.md."),
        comments: [],
      },
    ],
  ]);
  const factory = (one: ReturnType<typeof computer>, claude: Claude) => {
    const made = setUp(
      kept,
      claude,
      () => Promise.reject(new Error("not used")),
      [],
      1,
      {
        owning: one.cards,
        copies: one.cards,
        builder: one.source,
      },
      { settle: (cards, running) => one.cards.settle(cards, running) },
    );
    // The project here is on no code host the board knows.
    made.prs.pullRequests.originProblem = () => Promise.resolve(null);
    return made;
  };
  let half: () => void = () => undefined;
  const working = new Promise<void>((done) => (half = done));
  let stop: () => void = () => undefined;
  const first = factory(a, {
    run: (options) => {
      writeFileSync(join(options.cwd, "half.txt"), "half");
      half();
      return new Promise((done) => {
        stop = () => {
          done({ ok: false, text: "", error: "stopped" });
        };
      });
    },
    interrupt: () => {
      stop();
      return true;
    },
  });
  first.work.switch("build", true);
  await working;
  // Kobble closes now: what is there is saved while the session runs.
  await first.jobs.saveAll();
  assert.match(refs(), /saved\/issue-7/);
  await new CardControls(first.board.cards, first.jobs.holds, first.work).pause(
    7,
  );
  await settled(first.work);
  assert.equal(kept.get(7)?.stage, "doing");
  first.work.switch("build", false);

  await b.cards.takeOver(7);
  kept.get(7)?.comments.push({
    author: "me",
    body: "Go on",
    at: "2026-01-02T00:00:00Z",
    where: "card",
  });
  const found: boolean[] = [];
  const second = factory(b, {
    run: (options) => {
      found.push(existsSync(join(options.cwd, "half.txt")));
      return finished(options, "Done.\nSTATUS: done");
    },
  });
  second.work.switch("build", true);
  await settled(second.work);
  second.work.switch("build", false);
  assert.equal(found[0], true);
  assert.equal(kept.get(7)?.stage, "review");
  // Pushed whole: the branch is there, nothing saved, claimed or left over.
  assert.match(refs(), /refs\/heads\/factory\/issue-7/);
  assert.doesNotMatch(refs(), /refs\/kobble/);
  assert.equal(existsSync(b.copy), false);
});
