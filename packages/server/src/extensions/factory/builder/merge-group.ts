// Cards that wait to be merged together (merge-queue.ts): the newest main,
// each card in the line's order, then all tests once on the result. Green,
// main goes to it in one step (the code host's `together`), and every card is
// Done with a note of its own. Red, or when no group can be made, the cards
// go one by one, as they would have. No agent fixes a group. A card that
// clashes with main is settled first, as alone; one that clashes with another
// card of the group goes in a later round.

import { type CheckOutcome, checkOnce } from "./checks.ts";
import type { BoardCard } from "./decide.ts";
import { withRoom } from "./disk-pause.ts";
import { MERGE_ROUNDS } from "../flow-steps.ts";
import { realShell } from "../../../checks/shell.ts";
import {
  backToBranch,
  combine,
  type Combined,
  fetch,
  movedOn,
  shaOf,
} from "./group-copy.ts";
import { Held } from "./holds.ts";
import { cardClaim, claimAll } from "./job-claims.ts";
import { noteLeft, noteMerged, noteStopped, others } from "./group-notes.ts";
import { GroupRecords } from "./group-records.ts";
import type { GroupRan, MergeJob } from "./merge-queue.ts";
import type { MergeParts, MergeWatch } from "./merge-run.ts";
import {
  groupCopy,
  openOnly,
  openRequests,
  settleClashes,
} from "./group-members.ts";
import { TakenOver } from "./owned.ts";
import { waitedOn } from "./stopped-step.ts";
import { Paused, pauseOf } from "./usage-limit.ts";

// The group's own end for a card whose turn came out otherwise than planned.
type Round = GroupRan | "moved";

export async function runGroup(
  parts: MergeParts,
  jobs: MergeJob[],
  cards: BoardCard[],
  on: MergeWatch,
): Promise<GroupRan> {
  const numbers = jobs.map((job) => job.number);
  // Cards that are gone, merged or closed are through.
  const done = numbers.filter((n) => !cards.some((card) => card.number === n));
  const waited = jobs.filter((job) => job.later).map((job) => job.number);
  const group = new Group(parts, on, done);
  return await group.run(cards, waited);
}

class Group {
  private readonly parts: MergeParts;
  private readonly on: MergeWatch;
  // The cards through: merged, stuck with a question, or nothing to merge.
  private readonly done: number[];
  // Those that clash and let the others go first.
  private later: number[] = [];
  private readonly records = new GroupRecords();

  constructor(parts: MergeParts, on: MergeWatch, done: number[]) {
    this.parts = parts;
    this.on = on;
    this.done = done;
  }

  // `waited`: those that let others go first before.
  async run(cards: BoardCard[], waited: number[]): Promise<GroupRan> {
    let members = cards;
    try {
      members = await openOnly(this.parts, cards, this.done);
      const together = this.parts.options.codeHost.together;
      if (!together || !(await together.possible()) || members.length < 2)
        return this.alone(members);
      const settled = await settleClashes(this.parts, this.on, {
        members,
        done: this.done,
        waited,
      });
      if ("retryAt" in settled) return { done: this.done, ...settled };
      members = settled.members;
      this.later = settled.later;
      if (members.length < 2) return this.alone(members);
      return await this.claimed(members);
    } catch (error) {
      return await this.gotStuck(members, pauseOf(error, this.parts.now()));
    } finally {
      this.records.finish();
    }
  }

  private alone(members: BoardCard[], red = false): GroupRan {
    return {
      done: this.done,
      alone: members.map((card) => card.number),
      later: this.later,
      ...(red ? { red } : {}),
    };
  }

  private async gotStuck(
    members: BoardCard[],
    error: unknown,
  ): Promise<GroupRan> {
    // Stop: the others start again without it.
    if (error instanceof Held) {
      this.records.stopped(members, (number) => this.on.stopped(number));
      for (const card of members)
        if (this.on.stopped(card.number)) await noteStopped(this.parts, card);
      return { done: this.done };
    }
    const why = error instanceof Error ? error.message : String(error);
    this.records.endAll("stopped", why);
    if (error instanceof TakenOver) {
      this.on.onActivity(error.message);
      return this.alone(members);
    }
    if (error instanceof Paused) {
      for (const card of members)
        await waitedOn(this.parts.options.cards, card.number, error, {
          onActivity: this.on.onActivity,
          onPause: this.on.onPause,
        });
      return { done: this.done, retryAt: error.until, paused: error.reason };
    }
    this.on.onActivity(`They could not be merged together: ${why}`);
    return this.alone(members);
  }

  private stopIfAsked(): void {
    if (this.on.stopped()) throw new Held("Merge");
  }

  // The cards made this computer's, and worked on until the group ends.
  private async claimed(members: BoardCard[]): Promise<GroupRan> {
    const { options, owned, holds, status } = this.parts;
    const numbers = members.map((card) => card.number);
    const claim = options.claims
      ? await claimAll(
          options.claims,
          numbers.map(cardClaim),
          () => {
            this.on.onActivity("Waiting for another job on these cards");
          },
          options.claimPollMs,
        )
      : null;
    try {
      for (const n of numbers) {
        await owned.take(n, false);
        holds.begin(n);
        status.begin(n);
      }
      return await this.rounds(members);
    } finally {
      for (const n of numbers) {
        await owned.save(n, this.on.onActivity);
        holds.end(n);
        status.end(n);
      }
      claim?.release();
    }
  }

  // Put together and tested; again from the newest main when it moved while
  // the tests ran.
  private async rounds(members: BoardCard[]): Promise<GroupRan> {
    const last = members.at(-1);
    if (!last) return this.alone(members);
    const copy = await groupCopy(this.parts, last.number);
    const { options, now } = this.parts;
    this.records.start(options.runs, members, now);
    try {
      for (let attempt = 0; attempt <= MERGE_ROUNDS; attempt++) {
        const round = await this.round(copy.path, members);
        if (round !== "moved") return round;
      }
      return await this.leftInReview(members);
    } finally {
      await backToBranch(copy.path, last.number);
    }
  }

  private async round(copy: string, members: BoardCard[]): Promise<Round> {
    this.stopIfAsked();
    this.on.phase("tests");
    const base = await this.parts.options.codeHost.baseBranch();
    await fetch(copy);
    const combined = await combine(copy, base, members);
    const tested = combined.members.map((one) => one.card);
    // The one left out waits for the next round; a single card goes alone.
    if (tested.length < 2) return this.alone(tested);
    this.each("checks", tested);
    const outcome = await this.test(copy, base, tested);
    this.stopIfAsked();
    if (!outcome.passed) return this.red(tested);
    return await this.parts.inMergeTurn(async () => {
      if (await movedOn(copy, base, combined)) return this.movedOn();
      return await this.merge(copy, base, combined);
    });
  }

  private each(step: string, cards: BoardCard[]): void {
    for (const { number } of cards) this.parts.status.step(number, "All tests");
    this.records.begin(step, cards);
  }

  private async test(
    copy: string,
    base: string,
    tested: BoardCard[],
  ): Promise<CheckOutcome> {
    const { options, now } = this.parts;
    const disk = options.room ? { room: options.room, now } : {};
    const during = this.records.during(tested);
    const shell = options.shell ?? realShell;
    const once = () =>
      checkOnce({
        copy,
        available: options.available,
        base,
        cards: options.cards,
        disk,
        shell: (folder, command, env) =>
          during("command", command, () => shell(folder, command, env)),
        onActivity: this.on.onActivity,
      });
    return await withRoom(disk, once, (one) => !one.passed);
  }

  private red(tested: BoardCard[]): GroupRan {
    const numbers = tested.map((card) => `#${String(card.number)}`);
    this.on.onActivity(
      `Red together (${numbers.join(", ")}): each is tested alone now`,
    );
    this.records.endAll(
      "failed",
      `Red together (${numbers.join(", ")}), now tested alone.`,
      "check-failed",
    );
    return this.alone(tested, true);
  }

  private movedOn(): "moved" {
    this.records.endAll(
      "passed",
      "Main moved on before they were merged: again from the newest main.",
    );
    return "moved";
  }

  private async merge(
    copy: string,
    base: string,
    combined: Combined,
  ): Promise<Round> {
    const { codeHost } = this.parts.options;
    const together = codeHost.together;
    const tested = combined.members.map((one) => one.card);
    if (!together) return this.alone(tested);
    const open = await openRequests(codeHost, combined);
    if (!open) return this.movedOn();
    const { requests, urls } = open;
    this.stopIfAsked();
    this.on.phase("merging");
    // Each card's run says who it shared the tests with.
    for (const card of tested) {
      const shared = `Tested together with ${others(tested, card)}.`;
      this.records.end(card.number, "passed", shared);
    }
    this.each("merge", tested);
    try {
      await together.merge({
        folder: copy,
        base,
        head: combined.head,
        requests,
        check: async () => {
          this.stopIfAsked();
          if (await movedOn(copy, base, combined))
            throw new Error("Main or a card's branch moved on");
        },
        waiting: (waits) => {
          this.on.phase(waits ? "host" : "merging");
        },
      });
    } catch (error) {
      if (error instanceof Held) throw error;
      if (await movedOn(copy, base, combined)) return this.movedOn();
      const why = error instanceof Error ? error.message : String(error);
      this.on.onActivity(`${codeHost.name} did not merge them (${why})`);
      this.records.endAll(
        "failed",
        `${codeHost.name} did not merge them (${why})`,
      );
      return this.alone(tested);
    }
    await this.finished(copy, base, combined, urls);
    return { done: this.done, later: this.later };
  }

  private async finished(
    copy: string,
    base: string,
    combined: Combined,
    urls: Map<number, string>,
  ): Promise<void> {
    this.records.endAll("passed", null);
    await fetch(copy);
    const merged = await shaOf(copy, `origin/${base}`);
    const tested = combined.members.map((one) => one.card);
    for (const card of tested) {
      await noteMerged(this.parts, {
        card,
        url: urls.get(card.number) ?? "",
        together: others(tested, card),
        copy,
        base,
        was: combined.main,
        merged,
      });
      this.done.push(card.number);
    }
  }

  // Main moved every time: each waits in Review, saying so.
  private async leftInReview(members: BoardCard[]): Promise<GroupRan> {
    const why = `Main moved on every time they were tested together, ${String(MERGE_ROUNDS + 1)} times`;
    for (const card of members) {
      await noteLeft(this.parts, card, why);
      this.done.push(card.number);
    }
    return { done: this.done };
  }
}
