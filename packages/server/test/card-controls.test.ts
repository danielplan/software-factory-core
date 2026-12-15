import assert from "node:assert/strict";
import { realpathSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { type Claude, run } from "@software-factory/core";

import { PLANNED_LABEL, STUCK_LABEL, withPlan } from "../src/cards/cards.ts";
import { CardControls } from "../src/extensions/factory/builder/card-controls.ts";
import {
  claimOf,
  withBuilder,
} from "../src/extensions/factory/builder/claim.ts";
import {
  markComment,
  pausedComment,
  readNote,
} from "../src/extensions/factory/builder/protocol.ts";
import {
  type Kept,
  now,
  pretendClaude,
  project,
  settled,
  setUp,
} from "./builder-stage.ts";

const plan = withPlan("Say hello.", "Add HELLO.md.");
// The board at work, with the owner's controls on its cards.
function staged(...args: Parameters<typeof setUp>) {
  const made = setUp(...args);
  const controls = new CardControls(
    made.board.cards,
    made.jobs.holds,
    made.work,
  );
  return { ...made, controls };
}

const lastOf = (card: Kept | undefined) => card?.comments.at(-1)?.body ?? "";

test("Pause stops a building card at a safe point, keeps its branch and frees its place; Resume carries on", async () => {
  const { copy, source } = await project();
  const kept = new Map<number, Kept>([
    [2, { title: "Slow", stage: "todo", body: plan, comments: [] }],
    [5, { title: "Next", stage: "todo", body: plan, comments: [] }],
  ]);
  // Card #2's first Implement session runs until it is interrupted; it
  // wrote a file by then. Every other turn answers at once.
  let inTurn: () => void = () => undefined;
  const turnStarted = new Promise<void>((done) => (inTurn = done));
  const open = new Map<string, () => void>();
  let blocked = false;
  const interrupted: string[] = [];
  const claude: Claude = {
    run: (options) => {
      if (!blocked && options.prompt.includes("building card #2")) {
        blocked = true;
        writeFileSync(join(options.cwd, "app", "WIP.md"), "half done");
        inTurn();
        return new Promise((done) => {
          open.set(options.session?.id ?? "", () => {
            done({
              ok: false,
              text: "",
              error: "Claude stopped (exit code null).",
            });
          });
        });
      }
      writeFileSync(join(options.cwd, "app", "HELLO.md"), "Hello");
      return Promise.resolve({ ok: true, text: "Done.\nSTATUS: done" });
    },
    interrupt: (session) => {
      interrupted.push(session);
      open.get(session)?.();
      return open.delete(session);
    },
  };
  const { work, controls } = staged(kept, claude, copy, []);
  work.switch("build", true);
  await turnStarted;

  assert.deepEqual(await controls.pause(2), { pausing: true });
  await settled(work);

  // The session was ended, what it left is committed on the branch, and
  // the card waits in In progress, saying where it stopped.
  assert.equal(interrupted.length, 1);
  const two = kept.get(2);
  assert.equal(two?.stage, "doing");
  assert.equal(readNote(lastOf(two)), "held");
  assert.match(lastOf(two), /Paused at \*\*Implement\*\*/);
  assert.equal(
    await run("git", ["-C", source, "show", "factory/issue-2:app/WIP.md"]),
    "half done",
  );
  // Not counted toward Cards at once (1): the next card was built.
  assert.equal(kept.get(5)?.stage, "review");
  // Read again, it is not taken up by itself.
  await work.refresh();
  await settled(work);
  assert.equal(readNote(lastOf(two)), "held");

  await controls.resume(2);
  await settled(work);
  assert.equal(two.stage, "review");
  work.switch("build", false);
});

test("a paused card in In progress waits; Back to To do puts it in line again; only a paused card can be resumed", async () => {
  const { copy } = await project();
  const started = {
    author: "me",
    body: markComment("The builder started on this card.", "started"),
    at: now(),
    where: "card" as const,
  };
  const kept = new Map<number, Kept>([
    [3, { title: "Held", stage: "doing", body: plan, comments: [started] }],
  ]);
  const { claude, prompts } = pretendClaude((options) => {
    writeFileSync(join(options.cwd, "app", "HELLO.md"), "Hello");
    return "Done.\nSTATUS: done";
  });
  const { work, controls } = staged(kept, claude, copy, []);
  await assert.rejects(controls.resume(3), /is not paused/);

  // No job on it here: paused at once.
  assert.deepEqual(await controls.pause(3), { pausing: false });
  const three = kept.get(3);
  assert.equal(readNote(lastOf(three)), "held");
  work.switch("build", true);
  await settled(work);
  assert.equal(prompts.length, 0);
  assert.equal(three?.stage, "doing");

  await controls.backToTodo(3);
  // Back to To do lets go of the card, so the next start is the claim.
  assert.equal(readNote(lastOf(three)), "moved-back");
  assert.equal(claimOf(three?.comments ?? []), undefined);
  await settled(work);
  assert.equal(three.stage, "review");
  await assert.rejects(controls.pause(3), /is not building/);
  work.switch("build", false);
});

test("a card held by hand is stuck with where; Take it back frees a clean copy and builds it; a copy with changes is never taken, only closed", async () => {
  const { copy, source, folder } = await project();
  const kept = new Map<number, Kept>([
    [6, { title: "Clean", stage: "todo", body: plan, comments: [] }],
    [7, { title: "Changed", stage: "todo", body: plan, comments: [] }],
  ]);
  const worktree = async (number: number, name: string) => {
    const path = join(folder, name);
    await run("git", [
      ...["-C", source, "worktree", "add", "--quiet"],
      ...["-b", `factory/issue-${String(number)}`, path],
    ]);
    return realpathSync(path);
  };
  const clean = await worktree(6, "by-hand");
  const changed = await worktree(7, "by-hand-2");
  writeFileSync(join(changed, "NOTES.md"), "not committed");
  const { claude } = pretendClaude((options) => {
    writeFileSync(join(options.cwd, "app", "HELLO.md"), "Hello");
    return "Done.\nSTATUS: done";
  });
  const { work, board, controls } = staged(kept, claude, copy, []);
  const closed: string[] = [];
  board.cards.close = (number, why) => {
    const card = kept.get(number);
    if (card) card.closed = true;
    closed.push(`#${String(number)} ${why}`);
    return Promise.resolve();
  };
  work.switch("build", true);
  await settled(work);

  const six = kept.get(6);
  assert.equal(six?.stage, "backlog");
  assert.ok(six.labels?.includes(STUCK_LABEL));
  assert.equal(readNote(lastOf(six)), "by-hand");
  const stuck = work.view().stuck ?? [];
  assert.deepEqual(
    stuck.map((one) => [one.number, one.heldIn]),
    [
      [6, { folder: clean, clean: true }],
      [7, { folder: changed, clean: false }],
    ],
  );
  assert.doesNotMatch(stuck[0]?.text ?? "", /held-in/);

  await assert.rejects(
    controls.takeBack(7),
    /has changes that are not committed/,
  );
  await controls.takeBack(6);
  const on = (path: string) =>
    run("git", ["-C", path, "branch", "--show-current"]);
  assert.equal((await on(clean)).trim(), "");
  await settled(work);
  assert.equal(six.stage, "review");

  await controls.close(7, "done");
  const seven = kept.get(7);
  assert.deepEqual(closed, ["#7 done"]);
  assert.equal(seven?.stage, "done");
  assert.ok(!seven.labels?.includes(STUCK_LABEL));
  assert.equal(lastOf(seven), "Closed: it is done already.");
  assert.equal((await on(changed)).trim(), "factory/issue-7");
  work.switch("build", false);
});

test("Carry on now refuses a card that is not paused; on a paused one it writes the owner's word, ends the pause and the shared wait", async () => {
  const { copy } = await project();
  const started = {
    author: "me",
    body: markComment("The builder started on this card.", "started"),
    at: now(),
    where: "card" as const,
  };
  const until = new Date(Date.now() + 3_600_000);
  const paused = {
    author: "me",
    body: pausedComment("Paused.", until, "usage-limit"),
    at: now(),
    where: "card" as const,
  };
  const kept = new Map<number, Kept>([
    [3, { title: "Waits", stage: "doing", body: plan, comments: [started] }],
    [
      4,
      {
        title: "Paused",
        stage: "doing",
        body: plan,
        comments: [started, paused],
      },
    ],
    [5, { title: "Todo", stage: "todo", body: plan, comments: [] }],
  ]);
  const { claude } = pretendClaude(() => "Done.\nSTATUS: done");
  const made = staged(kept, claude, copy, []);
  let ended = 0;
  const controls = new CardControls(made.board.cards, made.jobs.holds, {
    refresh: () => Promise.resolve(),
    wait: {
      clear: () => {
        ended += 1;
      },
    },
  });
  await assert.rejects(controls.carryOn(3), /is not paused/);
  await assert.rejects(controls.carryOn(5), /is not paused/);
  assert.equal(ended, 0);

  await controls.carryOn(4);
  assert.equal(ended, 1);
  const four = kept.get(4);
  assert.equal(readNote(lastOf(four)), null);
  assert.match(lastOf(four), /^Carry on now/);
  // The owner's word ended the pause: refused a second time.
  await assert.rejects(controls.carryOn(4), /is not paused/);
});

test("Build here: a card another factory holds gets a take-over note and goes to To do; its branch is said when it was pushed", async () => {
  const { copy } = await project();
  const started = (who: string) => ({
    author: "mate",
    body: markComment(
      withBuilder("The builder started on this card.", who),
      "started",
    ),
    at: now(),
    where: "card" as const,
  });
  const paused = {
    author: "mate",
    body: markComment("Paused.", "paused"),
    at: now(),
    where: "card" as const,
  };
  const kept = new Map<number, Kept>([
    [
      3,
      {
        title: "Theirs",
        stage: "doing",
        body: plan,
        comments: [started("f-2"), paused],
      },
    ],
    [
      4,
      { title: "Mine", stage: "doing", body: plan, comments: [started("f-1")] },
    ],
    [5, { title: "Todo", stage: "todo", body: plan, comments: [] }],
    [
      6,
      {
        title: "Pushed",
        stage: "doing",
        body: plan,
        comments: [started("f-2")],
      },
    ],
  ]);
  const { claude } = pretendClaude(() => "Done.\nSTATUS: done");
  const made = staged(kept, claude, copy, []);
  const controls = new CardControls(
    made.board.cards,
    made.jobs.holds,
    { refresh: () => Promise.resolve(), wait: { clear: () => undefined } },
    {
      me: "f-1",
      account: () => Promise.resolve("owner"),
      pushed: (branch) => Promise.resolve(branch === "factory/issue-6"),
    },
  );
  await assert.rejects(controls.buildHere(4), /not held by another/);
  await assert.rejects(controls.buildHere(5), /not held by another/);

  await controls.buildHere(3);
  const three = kept.get(3);
  assert.equal(three?.stage, "todo");
  assert.equal(readNote(lastOf(three)), "moved-back");
  assert.match(lastOf(three), /Taken over by owner's factory/);
  assert.doesNotMatch(lastOf(three), /branch/);
  assert.equal(claimOf(three?.comments ?? []), undefined);

  await controls.buildHere(6);
  const six = kept.get(6);
  assert.match(lastOf(six), /factory\/issue-6/);
  assert.match(lastOf(six), /carries on from/);
});

test("a Planned card waits in To do until Let in takes its label off; then the builder builds it", async () => {
  const { copy } = await project();
  const kept = new Map<number, Kept>([
    [
      3,
      {
        title: "Big",
        stage: "todo",
        body: plan,
        comments: [],
        labels: [PLANNED_LABEL],
      },
    ],
    [4, { title: "Small", stage: "todo", body: plan, comments: [] }],
  ]);
  const claude: Claude = {
    run: (options) => {
      writeFileSync(join(options.cwd, "app", "HELLO.md"), "Hello");
      return Promise.resolve({ ok: true, text: "Done.\nSTATUS: done" });
    },
    interrupt: () => false,
  };
  const { work, controls, board } = staged(kept, claude, copy, []);
  const said = board.said;
  await assert.rejects(controls.letIn(4), /is not Planned/);
  work.switch("build", true);
  await settled(work);
  // The small card was built; the Planned one was left alone.
  assert.equal(kept.get(4)?.stage, "review");
  assert.equal(kept.get(3)?.stage, "todo");

  await controls.letIn(3);
  assert.ok(said.includes("#3 unlabelled factory: planned"));
  assert.deepEqual(kept.get(3)?.labels, []);
  await settled(work);
  assert.equal(kept.get(3)?.stage, "review");
  work.switch("build", false);
});

test("a Planned card shows its estimate on the board, with the builder off", async () => {
  const { copy } = await project();
  const kept = new Map<number, Kept>([
    [
      3,
      {
        title: "Big",
        stage: "todo",
        body: `${plan}\n\n**Estimate:** about 2.5–4.5 hours of building.`,
        comments: [],
        labels: [PLANNED_LABEL],
      },
    ],
  ]);
  const claude: Claude = {
    run: () => Promise.resolve({ ok: true, text: "STATUS: done" }),
    interrupt: () => false,
  };
  const { work } = staged(kept, claude, copy, []);
  await work.refresh();
  const card = work.view().cards.find((one) => one.number === 3);
  assert.equal(card?.planned, true);
  assert.equal(card.estimate, "2.5–4.5 hours");
});
