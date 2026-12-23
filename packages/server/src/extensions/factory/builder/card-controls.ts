// The owner's controls on one card from the Factory page, with no terminal
// and no GitHub: Pause, Resume and Back to To do on a card that is building
// (holds.ts), Carry on now on one that waits for a pause to end; Build here
// on one another computer's factory holds (it takes the card over); Take it
// back and Close card on a stuck one. Take it back is for a card whose
// branch is open by hand in a copy outside the factory's (by-hand.ts): that
// copy, when it has nothing uncommitted, is detached at its commit, as the
// factory does with its own copies (core free-branch.ts), so its commits stay
// on the branch and the builder carries on from them.
// Nothing is pushed here: only work whose checks pass is (decision 0007).

import { existsSync } from "node:fs";

import { run } from "@software-factory/core";

import type { StuckView } from "../../../api.ts";
import {
  branchOf,
  type Cards,
  isPlanned,
  PLANNED_LABEL,
} from "../../../cards/cards.ts";
import { Refused } from "../../../refused.ts";
import {
  BACK_ASK,
  CARRY_ON_ASK,
  heldNow,
  heldText,
  type Holds,
  RESUME_ASK,
} from "./holds.ts";
import { withoutStatus } from "./build-status.ts";
import { waitingPause } from "./decide.ts";
import { heldInOf, markComment, readNote } from "./protocol.ts";
import { whoBuilds } from "./who-builds.ts";

const TAKE_BACK_ASK =
  "Take it back: build it from its branch, which is free again.";
const CLOSED = {
  done: "Closed: it is done already.",
  "not-needed": "Closed: it is not needed.",
} as const;

export type CloseWhy = keyof typeof CLOSED;

// The board's work: read again after a control, and the factory's shared
// wait (Carry on now ends it).
type Board = { refresh(): Promise<void>; wait: { clear(): void } };
type Thread = readonly { body: string }[];

// This factory, for Build here: its name on the board, the account it works
// as, how it takes the card's claim over and lets go of it (claims.ts), and
// whether the code host has work on the card already.
export type Self = {
  me?: string;
  account?: () => Promise<string | null>;
  takeOver?: (number: number) => Promise<boolean>;
  letGo?: (number: number) => void;
  begun?: (number: number) => Promise<boolean>;
};

export class CardControls {
  private readonly cards: Cards;
  private readonly holds: Holds;
  private readonly board: Board;
  private readonly self: Self;

  constructor(cards: Cards, holds: Holds, board: Board, self: Self = {}) {
    this.cards = cards;
    this.holds = holds;
    this.board = board;
    this.self = self;
  }

  // The board is read again after each control.
  private changed(): void {
    void this.board.refresh();
  }

  // Pause: the job on it stops at its next safe point (pausing); a card in
  // In progress with no job here is paused at once.
  async pause(number: number): Promise<{ pausing: boolean }> {
    if (this.holds.ask(number)) {
      this.changed();
      return { pausing: true };
    }
    const card = await this.cards.show(number);
    if (card.stage !== "doing")
      throw new Refused(`#${String(number)} is not building.`);
    if (!heldNow({ stage: card.stage, thread: withoutStatus(card.comments) }))
      await this.cards.comment(
        number,
        markComment(heldText(number, null), "held"),
      );
    this.changed();
    return { pausing: false };
  }

  // Resume: the owner's word on it, and the builder carries on from its
  // branch, like after Claude's usage limit.
  async resume(number: number): Promise<void> {
    await this.pausedOrRefuse(number);
    await this.cards.comment(number, RESUME_ASK);
    this.changed();
  }

  // Carry on now: a card that waits for its pause to end (Claude's limit,
  // GitHub's) tries again at once. The owner's word ends its pause, and the
  // wait every card shares ends too, or it would still hold them all.
  async carryOn(number: number): Promise<void> {
    const card = await this.cards.show(number);
    const thread = withoutStatus(card.comments);
    if (card.stage !== "doing" || !waitingPause(thread, new Date()))
      throw new Refused(`#${String(number)} is not paused.`);
    await this.cards.comment(number, CARRY_ON_ASK);
    this.board.wait.clear();
    this.changed();
  }

  // Let in: a Planned card (agreed work too big to build right now) loses
  // its label and is in line in To do like any other card.
  async letIn(number: number): Promise<void> {
    const card = await this.cards.show(number);
    if (card.stage !== "todo" || !isPlanned(card.labels))
      throw new Refused(`#${String(number)} is not Planned.`);
    if (!this.cards.removeLabels)
      throw new Refused("This board cannot take a label off a card.");
    await this.cards.removeLabels(number, [PLANNED_LABEL]);
    this.changed();
  }

  // Back to To do: in line again, under Cards at once. The factory that had
  // the card lets go of it as it reads the board (card-copies.ts): the next
  // one to take it has it.
  async backToTodo(number: number): Promise<void> {
    await this.pausedOrRefuse(number);
    await this.cards.comment(number, markComment(BACK_ASK, "moved-back"));
    await this.cards.move(number, "todo");
    this.self.letGo?.(number);
    this.changed();
  }

  // Build here: a card another computer's factory holds (it is paused, or
  // switched off) is taken over: its claim moves to this factory, and the card
  // goes to To do, where this factory builds it next. What the other factory
  // pushed or saved is built on.
  async buildHere(number: number): Promise<void> {
    const card = await this.cards.show(number);
    const by = whoBuilds(
      { stage: card.stage, thread: withoutStatus(card.comments) },
      this.self.me,
    );
    if (by === null || by.here)
      throw new Refused(`#${String(number)} is not held by another factory.`);
    if ((await this.self.takeOver?.(number)) === false)
      throw new Refused(
        `#${String(number)} just changed hands: look at the board and try again.`,
      );
    await this.cards.comment(
      number,
      markComment(await this.takenOverText(number, by.who), "moved-back"),
    );
    await this.cards.move(number, "todo");
    this.changed();
  }

  private async takenOverText(number: number, from: string): Promise<string> {
    const account = (await this.self.account?.().catch(() => null)) ?? null;
    const begun = await this.self.begun?.(number).catch(() => false);
    const taker = account ? `${account}'s` : "this computer's";
    const text = `Taken over by ${taker} factory, from ${from}'s.`;
    return begun
      ? `${text} Its branch \`${branchOf(number)}\` has work already: the build carries on from it.`
      : text;
  }

  // Take it back: the copy holding its branch by hand let go of it (only
  // when nothing there is uncommitted), and the card to To do.
  async takeBack(number: number): Promise<void> {
    const card = await this.cards.show(number);
    const folder = byHandFolder(card.comments);
    if (!folder)
      throw new Refused(`#${String(number)} is not worked on by hand.`);
    if (!(await letGo(folder, branchOf(number))))
      throw new Refused(
        `\`${folder}\` has changes that are not committed: commit them there, or put them away, first.`,
      );
    await this.cards.comment(number, TAKE_BACK_ASK);
    await this.cards.move(number, "todo");
    this.changed();
  }

  // Close card: closed where it is tracked (done already, or not needed),
  // in Done; a clean copy holding its branch by hand lets go of it.
  async close(number: number, why: CloseWhy): Promise<void> {
    if (!this.cards.close) throw new Refused("This board cannot close cards.");
    const card = await this.cards.show(number);
    const folder = byHandFolder(card.comments);
    if (folder) await letGo(folder, branchOf(number));
    await this.cards.comment(number, CLOSED[why]);
    await this.cards.close(number, why);
    await this.cards.markStuck?.(number, false);
    await this.cards.move(number, "done");
    this.changed();
  }

  private async pausedOrRefuse(number: number): Promise<void> {
    const card = await this.cards.show(number);
    if (!heldNow({ stage: card.stage, thread: withoutStatus(card.comments) }))
      throw new Refused(`#${String(number)} is not paused.`);
  }
}

// Where the card's branch is open by hand: the folder its last note names,
// when that note is the by-hand one.
function byHandFolder(thread: Thread): string | null {
  const last = thread.findLast((m) => readNote(m.body) !== null);
  return last && readNote(last.body) === "by-hand" ? heldInOf(last.body) : null;
}

// Nothing uncommitted in the folder (or no folder any more).
async function clean(folder: string): Promise<boolean> {
  if (!existsSync(folder)) return true;
  try {
    return (
      (await run("git", ["-C", folder, "status", "--porcelain"])).trim() === ""
    );
  } catch {
    return false;
  }
}

// The folder lets go of the branch: detached at its commit when it holds
// it and is clean. False when it holds it with work not committed.
async function letGo(folder: string, branch: string): Promise<boolean> {
  if (!existsSync(folder)) return true;
  const on = await run("git", ["-C", folder, "branch", "--show-current"]).catch(
    () => "",
  );
  if (on.trim() !== branch) return true;
  if (!(await clean(folder))) return false;
  await run("git", ["-C", folder, "checkout", "--quiet", "--detach"]);
  return true;
}

// The stuck cards, each held by hand with whether that copy is clean now.
export async function withCleanCopies(
  stuck: StuckView[],
): Promise<StuckView[]> {
  return await Promise.all(
    stuck.map(async (one) =>
      one.heldIn
        ? {
            ...one,
            heldIn: { ...one.heldIn, clean: await clean(one.heldIn.folder) },
          }
        : one,
    ),
  );
}
