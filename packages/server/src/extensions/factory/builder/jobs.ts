// The jobs on a card: the coach plans it (read-only copy of main), the
// builder builds it, again when the owner asks for a change (the card's branch in a
// copy of its own). After a build the factory runs the checks itself, gives
// the builder up to three rounds to fix what is red, then commits and pushes
// through the repository's own git hooks (what they refuse is fixed in the
// same rounds), and opens the pull request where the code lives (the code
// host, from the `code` slot) once all of it passes. Work whose checks fail
// is never pushed on the branch: when the builder gives up or asks, the card
// goes to Backlog marked stuck with what is wrong, and waits for the owner to
// move it to To do. However a job stops, its work is saved (card-copies.ts),
// so any computer can carry on. A card another factory has is left to it.
// It never takes a card's branch from a copy that is not the factory's: a
// person works on that card by hand.

import { catchUpFlow, type FlowLine } from "@software-factory/core";

import { OneAtATime } from "../../../prototypes/one-at-a-time.ts";

import { BuildLine } from "./build-line.ts";
import { cardLog } from "./card-log.ts";
import type { LineTools } from "./line-tools.ts";
import { recordedIn } from "./step-parts.ts";
import { cardCopyName } from "./card-folders.ts";
import { withJobClaim } from "./job-claims.ts";
import { FACTORY_LINE } from "./factory-line.ts";
import { BuildRun, recordedOf, recordRunResponse } from "./build-runs.ts";
import { earlierRun, openingOnly, withTryIt } from "./only-pull-request.ts";
import { type Walked, walkLine } from "./walk.ts";
import { type BoardCard, onlyCatchesUp } from "./decide.ts";
import { MERGE_ASK, RESOLVE_ASK } from "./pull-requests.ts";
import { resumedAt } from "./resume-at.ts";
import { byHand } from "./by-hand.ts";
import { BACK_ASK, Held, Holds, RESUME_ASK } from "./holds.ts";
import { buildAgent } from "./build-agent.ts";
import { markComment, type Note } from "./protocol.ts";
import { type JobsOptions, passedOn } from "./jobs-options.ts";
import { Owned, TakenOver } from "./owned.ts";
import { type Pause, Paused, pauseOf } from "./usage-limit.ts";
import { StatusKeeper } from "./status-keeper.ts";
import { type Place, Stopping } from "./stopping.ts";
import { lookingAt, waitForTools, withTools } from "./tools-pause.ts";
import type { MergeJob, Ran, GroupRan } from "./merge-queue.ts";
import { runGroup } from "./merge-group.ts";
import { type MergeParts, type MergeWatch, runMerge } from "./merge-run.ts";
import { endStoppedStep, type Waiting, waitedOn } from "./stopped-step.ts";

export type { JobsOptions } from "./jobs-options.ts";

// Built already, and asked only to take in the newest main.
const catchesUp = (card: BoardCard) =>
  onlyCatchesUp(card, [RESOLVE_ASK, MERGE_ASK, RESUME_ASK, BACK_ASK]);

export class Jobs {
  readonly options: JobsOptions;
  // Merges one at a time: the second brings the first in (merge-step.ts).
  private readonly merges = new OneAtATime();
  // The owner's Pause on the cards building here (holds.ts).
  readonly holds = new Holds();
  // Which cards this factory has.
  readonly owned: Owned;
  // Hands a build's merge to the merge queue (board-work.ts).
  handOff?: (number: number, holdsNewestMain: boolean) => boolean;
  // The status kept on each card building here, for the other computers.
  readonly status: StatusKeeper;

  // What a line that did not get through leaves on its card (stopping.ts).
  private readonly stopping: Stopping;

  constructor(options: JobsOptions) {
    this.options = options;
    this.stopping = new Stopping(
      options,
      () => this.now(),
      (number, text, note) => this.say(number, text, note),
    );
    this.owned = new Owned(options.owning);
    this.status = new StatusKeeper({
      cards: options.cards,
      builder: options.builder,
      computer: options.computer ?? (() => "This computer"),
      now: () => this.now(),
    });
  }

  // The job on the card; when Claude's usage limit stops it (or GitHub's),
  // every card waits: onPause hears it before the card's note goes, so no
  // other card starts meanwhile, and the pause is given back too.
  async run(
    card: BoardCard,
    onActivity: (line: string) => void,
    on: {
      // Claude's usage limit stopped the job.
      onPause?: (pause: Pause) => void;
      // The job goes on to its next step: the card may have moved, and
      // its step is another.
      onStep?: (step: string) => void;
    } = {},
  ): Promise<{ pause: Pause | null }> {
    // Looked at before the card's copy is made: that needs git too.
    try {
      await waitForTools(lookingAt(this.options, card, () => this.now()));
    } catch (error) {
      return await this.waited(card, error, { onActivity, ...on });
    }
    const at: Place = {
      build: () => this.options.copies.build(card.number),
      name: cardCopyName(card.number),
    };
    return await withJobClaim(
      {
        folder: this.options.claims,
        card: card.number,
        path: async () => (await at.build()).path,
        onActivity,
        pollMs: this.options.claimPollMs,
      },
      { pause: null },
      () => this.claimedRun(card, at, onActivity, on),
    );
  }

  private async claimedRun(
    card: BoardCard,
    at: Place,
    onActivity: (line: string) => void,
    on: { onPause?: (pause: Pause) => void; onStep?: (step: string) => void },
  ): Promise<{ pause: Pause | null }> {
    const { onPause = () => undefined, onStep = () => undefined } = on;
    this.holds.begin(card.number);
    this.status.begin(card.number);
    try {
      await this.build(card, at, onActivity, onStep);
    } catch (error) {
      return await this.waited(card, error, { onActivity, onPause });
    } finally {
      await this.owned.save(card.number, onActivity);
      this.holds.end(card.number);
      this.status.end(card.number);
    }
    return { pause: null };
  }

  // A merge or Resolve the owner asked for, or one a build handed on
  // (merge-run.ts).
  async merge(job: MergeJob, card: BoardCard, on: MergeWatch): Promise<Ran> {
    return await runMerge(this.mergeParts(), job, card, on);
  }

  // Cards that wait to be merged, tested together (merge-group.ts).
  async mergeGroup(
    jobs: MergeJob[],
    cards: BoardCard[],
    on: MergeWatch,
  ): Promise<GroupRan> {
    return await runGroup(this.mergeParts(), jobs, cards, on);
  }

  private mergeParts(): MergeParts {
    return {
      options: this.options,
      holds: this.holds,
      status: this.status,
      owned: this.owned,
      now: () => this.now(),
      agent: (c, at, onActivity) => this.agentFor(c, at, onActivity),
      inMergeTurn: (work) => this.merges.run("main", work),
    };
  }

  private async waited(card: BoardCard, error: unknown, job: Waiting) {
    return await waitedOn(this.options.cards, card.number, error, job);
  }

  // The cards another factory got a moment ago: not tried here yet.
  justLost(): number[] {
    return this.owned.justLost();
  }

  // The factory closes: the work of every card building here is saved, as it
  // is now.
  async saveAll(): Promise<void> {
    await Promise.all(
      this.holds
        .all()
        .map((number) => this.owned.save(number, () => undefined)),
    );
  }

  // The card made this factory's (TakenOver when another has it), before
  // anything is written or copied. The code host out of reach is a pause;
  // refusing the claim stops the card, stuck, with its words.
  private async taken(card: BoardCard): Promise<boolean> {
    try {
      await this.owned.take(card.number, card.stage === "doing");
      return true;
    } catch (caught) {
      const error = pauseOf(caught, this.now());
      if (error instanceof Paused || error instanceof TakenOver) throw error;
      await this.stopping.onError(card, error);
      return false;
    }
  }

  async handBack(number: number, isDecision: boolean): Promise<void> {
    if (this.options.runs)
      recordRunResponse(
        this.options.runs,
        number,
        isDecision ? "owner-answer" : "retry-requested",
        this.now(),
      );
    await this.options.cards.move(number, "todo");
  }

  private now(): Date {
    return this.options.now?.() ?? new Date();
  }

  // The card's build line, step by step (walk.ts, build-line.ts).
  private async build(
    card: BoardCard,
    at: Place,
    onActivity: (line: string) => void,
    onStep: (step: string) => void,
  ): Promise<void> {
    if (!(await this.taken(card))) return;
    // The run before stopped only at handing the card over, because GitHub
    // did not answer: nothing but that is done now.
    const earlier = await earlierRun(this.options.runs, card, at);
    const flow = this.flow(card);
    const resumeAt = resumedAt(flow, earlier);
    cardLog(this.options.project, card.number).resumedAt(
      resumeAt,
      earlier.passedBefore,
    );
    const record = this.options.runs
      ? new BuildRun(this.options.runs, card.number, () => this.now(), at.name)
      : null;
    const line = new BuildLine({
      card,
      at,
      cards: this.options.cards,
      codeHost: this.options.codeHost,
      available: this.options.available,
      onActivity,
      ...recordedIn(record),
      agent: this.agentFor(card, at, onActivity),
      say: (text, note) => this.say(card.number, text, note),
      onSession: (n, of) => {
        this.status.session(card.number, n, of);
      },
      stillOurs: () => this.owned.still(card.number),
      byHand: () => byHand(card, at, this.options.cards),
      ...(this.options.room ? { room: this.options.room } : {}),
      now: () => this.now(),
      passedBefore: earlier.passedBefore,
      inMergeTurn: (work) => this.merges.run("main", work),
      ...this.handingOff(card.number),
      kept: earlier.kept,
      ...passedOn(this.options, card.number),
      catchUp: catchesUp(card),
      handingOnly: earlier.opening !== null,
    });
    try {
      const walked = await this.walk(card, line, record, {
        flow: earlier.opening ? openingOnly(flow) : flow,
        resumeAt,
        onStep,
      });
      if (walked === null) return;
      record?.finish();
      await this.stopping.ended(card, at, line, walked);
    } catch (error) {
      // However the job ends, its run does too (but for the owner's Pause,
      // which goes on from the run: holds.ts).
      if (!(error instanceof Held)) record?.finish();
      throw error;
    }
  }

  private handingOff(number: number): Pick<LineTools, "handOff"> {
    const { handOff } = this;
    return handOff ? { handOff: (holds) => handOff(number, holds) } : {};
  }

  // An agent's turn on the card (build-agent.ts).
  private agentFor(
    card: BoardCard,
    at: Place,
    onActivity: (line: string) => void,
  ): LineTools["agent"] {
    return (prompt, conversation, clashes, needs, step = "build") =>
      buildAgent(this.options, this.holds, {
        card,
        at,
        prompt,
        onActivity,
        conversation,
        clashes,
        needs,
        step,
      });
  }

  // The card's line, each step kept in its run. A step that throws ends the
  // run too, so its record never stays "now": Claude's usage limit pauses
  // the card (run()), and so does GitHub not answering in time (it carries
  // on by itself a little later); any other error stops it in Backlog,
  // stuck, so it is not taken again at once (null).
  private async walk(
    card: BoardCard,
    line: BuildLine,
    record: BuildRun | null,
    {
      flow,
      resumeAt,
      onStep,
    }: {
      flow: FlowLine;
      resumeAt: string | null;
      onStep: (step: string) => void;
    },
  ): Promise<Walked | null> {
    const log = cardLog(this.options.project, card.number);
    let at: string | undefined;
    try {
      return await walkLine(
        flow,
        async (step, input) => {
          // Paused: before the next step, so no step is cut short.
          this.holds.step(card.number, step.name);
          this.status.step(card.number, step.name);
          at = step.id;
          onStep(step.id);
          record?.begin(step.id);
          log.begun(step.id);
          const run = withTools(
            lookingAt(this.options, card, () => this.now()),
            (s, i) => line.run(s, i),
          );
          const outcome = await run(step, input);
          record?.end(...recordedOf(outcome));
          log.ended(step.id, recordedOf(outcome));
          return outcome;
        },
        resumeAt,
      );
    } catch (caught) {
      const error = pauseOf(caught, this.now());
      const paused =
        error instanceof Paused ||
        error instanceof Held ||
        error instanceof TakenOver;
      endStoppedStep(record, error, caught);
      log.stopped(error, caught, at);
      // Paused by the owner, its run stays open: Resume goes on from it
      // like after a restart.
      if (!(error instanceof Held)) record?.finish();
      if (paused) throw error;
      await this.stopping.onError(card, error);
      return null;
    }
  }

  // The card's line; a card built already that only needs the newest main
  // walks the runner's part of it (catchUpFlow), and Try it.
  private flow(card: BoardCard): FlowLine {
    const flow = this.options.flow?.(card.labels) ?? FACTORY_LINE;
    return catchesUp(card) ? withTryIt(catchUpFlow(flow), flow) : flow;
  }

  // The builder's turn on the card's branch (turn.ts).
  private async say(number: number, text: string, note: Note) {
    await this.options.cards.comment(number, markComment(text, note));
  }
}
