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

import { BuildLine } from "./build-line.ts";
import { cardCopyName } from "./card-copies.ts";
import { FACTORY_LINE } from "./factory-line.ts";
import {
  BuildRun,
  type PullRequestLeft,
  recordedOf,
  recordRunResponse,
} from "./build-runs.ts";
import { earlierRun, openingOnly } from "./only-pull-request.ts";
import { type Walked, walkLine } from "./walk.ts";
import { giveUpText, HAND_BACK } from "./give-up.ts";
import { whyFailed } from "./why-failed.ts";
import { changedFiles } from "./checks.ts";
import { type BoardCard, onlyCatchesUp } from "./decide.ts";
import { reportFactoryProblem } from "./problem-signal.ts";
import { askedToCheckAgain, MERGE_ASK, RESOLVE_ASK } from "./pull-requests.ts";
import { byHand } from "./by-hand.ts";
import { BACK_ASK, Held, heldText, Holds, RESUME_ASK } from "./holds.ts";
import { buildAgent } from "./build-agent.ts";
import { markComment, type Note } from "./protocol.ts";
import type { BuildCopy } from "./turn.ts";
import type { JobsOptions } from "./jobs-options.ts";
import { Owned, TakenOver } from "./owned.ts";
import { type Pause, Paused, pauseOf } from "./usage-limit.ts";
import { StatusKeeper } from "./status-keeper.ts";

export type { JobsOptions } from "./jobs-options.ts";

// Where one job works: its card's own copy.
type Place = { build: () => Promise<BuildCopy>; name: string };

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

export class Jobs {
  private readonly options: JobsOptions;
  private readonly reverted = new Set<number>();
  // The owner's Pause on the cards building here (holds.ts).
  readonly holds = new Holds();
  // Which cards this factory has.
  private readonly owned: Owned;
  // The status kept on each card building here, for the other computers.
  readonly status: StatusKeeper;

  constructor(options: JobsOptions) {
    this.options = options;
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
      onStep?: () => void;
    } = {},
  ): Promise<{ pause: Pause | null }> {
    const { onPause = () => undefined, onStep = () => undefined } = on;
    const at: Place = {
      build: () => this.options.copies.build(card.number),
      name: cardCopyName(card.number),
    };
    this.holds.begin(card.number);
    this.status.begin(card.number);
    try {
      if (await this.build(card, at, onActivity, onStep))
        this.reverted.add(card.number);
    } catch (error) {
      if (error instanceof TakenOver) {
        onActivity(error.message);
        return { pause: null };
      }
      if (error instanceof Held) {
        await this.say(card.number, heldText(card.number, error.at), "held");
        return { pause: null };
      }
      if (!(error instanceof Paused)) throw error;
      const pause = error.onlyThisCard
        ? null
        : { until: error.until, why: error.why };
      if (pause) onPause(pause);
      // Over GitHub's limit the note may not get through: the card carries
      // on all the same once the pause ends (its last note is "started").
      if (!error.quiet)
        await this.options.cards
          .comment(card.number, error.comment())
          .catch(() => undefined);
      return { pause };
    } finally {
      await this.owned.save(card.number, onActivity);
      this.holds.end(card.number);
      this.status.end(card.number);
    }
    return { pause: null };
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
      await this.stoppedOn(card.number, error);
      return false;
    }
  }

  // Whether the card was merged on green and then taken back out, since
  // the factory started.
  wasReverted(number: number): boolean {
    return this.reverted.has(number);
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

  // What the build line is given as the jobs were given it, when set.
  private passedOn() {
    const { shell, mergeOnGreen, signals, builder, wait } = this.options;
    return {
      ...(shell ? { shell } : {}),
      ...(mergeOnGreen ? { mergeOnGreen } : {}),
      ...(signals ? { signals } : {}),
      ...(builder ? { me: builder } : {}),
      ...(wait ? { wait } : {}),
    };
  }

  // The card's build line, step by step (walk.ts, build-line.ts).
  private async build(
    card: BoardCard,
    at: Place,
    onActivity: (line: string) => void,
    onStep: () => void,
  ): Promise<boolean> {
    if (!(await this.taken(card))) return false;
    // The run before stopped only at opening the pull request, because
    // GitHub did not answer: nothing but that is done now.
    const earlier = await earlierRun(this.options.runs, card, at);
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
      agent: (prompt, conversation, clashes, needs, ending = "task") =>
        buildAgent(this.options, this.holds, {
          card,
          at,
          prompt,
          onActivity,
          conversation,
          clashes,
          needsBrowser: needs?.browser ?? false,
          ...(needs?.env ? { env: needs.env } : {}),
          ending,
        }),
      say: (text, note) => this.say(card.number, text, note),
      onSession: (n, of) => {
        this.status.session(card.number, n, of);
      },
      stillOurs: () => this.owned.still(card.number),
      byHand: () => byHand(card, at, this.options.cards),
      ...(this.options.room ? { room: this.options.room } : {}),
      now: () => this.now(),
      passedBefore: earlier.passedBefore,
      ...this.passedOn(),
      ...descriptionOf(earlier.opening),
      onlyPullRequestLeft: (found) => record?.leavePullRequest(found),
    });
    try {
      const walked = await this.walk(card, line, record, earlier, onStep);
      if (walked === null) return false;
      record?.finish();
      if (walked.kind === "done" || walked.kind === "left")
        return line.reverted;
      await this.notBuilt(card, at, walked);
      return false;
    } catch (error) {
      // However the job ends, its run does too (but for the owner's Pause,
      // which goes on from the run: holds.ts).
      if (!(error instanceof Held)) record?.finish();
      throw error;
    }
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
    earlier: Awaited<ReturnType<typeof earlierRun>>,
    onStep: () => void,
  ): Promise<Walked | null> {
    try {
      const flow = this.flow(card);
      return await walkLine(
        earlier.opening ? openingOnly(flow) : flow,
        async (step, input) => {
          // Paused: before the next step, so no step is cut short.
          this.holds.step(card.number, step.name);
          this.status.step(card.number, step.name);
          onStep();
          record?.begin(step.id);
          const outcome = await line.run(step, input);
          record?.end(...recordedOf(outcome));
          return outcome;
        },
        // Asked to check again: the agent's steps before the feature check
        // did their work already.
        askedToCheckAgain(card) ? "check-feature" : earlier.stoppedAt,
      );
    } catch (caught) {
      const error = pauseOf(caught, this.now());
      const paused =
        error instanceof Paused ||
        error instanceof Held ||
        error instanceof TakenOver;
      endStoppedStep(record, error, caught);
      // Paused by the owner, its run stays open: Resume goes on from it
      // like after a restart.
      if (!(error instanceof Held)) record?.finish();
      if (paused) throw error;
      await this.stoppedOn(card.number, error);
      return null;
    }
  }

  private async stoppedOn(number: number, error: unknown): Promise<void> {
    await this.stuck(
      number,
      `The builder stopped on an error: ${messageOf(error)}\n\n${HAND_BACK}`,
      "failed",
    );
  }

  // The line stopped (a question, or a failure) or a step's rounds ran out:
  // the card waits in Backlog, stuck, with why.
  private async notBuilt(
    card: BoardCard,
    at: Place,
    walked: Exclude<Walked, { kind: "done" } | { kind: "left" }>,
  ): Promise<void> {
    if (walked.kind === "stop") {
      const { signals, toKobble } = this.options;
      const text = await reportFactoryProblem(
        {
          ...(signals ? { signals } : {}),
          ...(toKobble ? { toKobble } : {}),
        },
        card,
        walked,
        this.now(),
      );
      if (walked.note === "blocked")
        await this.stuck(card.number, text, "blocked");
      else await this.giveUp(card, at, text, walked.note, null);
      return;
    }
    const failed = whyFailed(walked);
    await this.giveUp(card, at, failed.text, failed.note, failed.report);
  }

  // The card's line; a card built already that only needs the newest main
  // walks the runner's part of it (catchUpFlow).
  private flow(card: BoardCard): FlowLine {
    const flow = this.options.flow?.(card.labels) ?? FACTORY_LINE;
    return onlyCatchesUp(card, [RESOLVE_ASK, MERGE_ASK, RESUME_ASK, BACK_ASK])
      ? catchUpFlow(flow)
      : flow;
  }

  // The builder is stuck on the card (a question, or it gave up): it says
  // why, and the card waits in Backlog, marked stuck, for the owner.
  private async stuck(number: number, text: string, note: Note) {
    const { cards } = this.options;
    await this.say(number, text, note);
    await cards.markStuck?.(number, true);
    await cards.move(number, "backlog");
  }

  // The builder gave up: what it did so far is saved, never pushed on the
  // card's branch while its checks fail; the card waits in Backlog, stuck,
  // for the owner, with what is wrong.
  private async giveUp(
    card: BoardCard,
    at: Place,
    text: string,
    note: Note,
    report: string | null,
  ) {
    const copy = await at.build();
    const base = await this.options.codeHost.baseBranch();
    const changed = (await changedFiles(copy.path, base)).length > 0;
    await this.stuck(
      card.number,
      giveUpText(card.number, changed, text, report),
      note,
    );
  }

  // The builder's turn on the card's branch (turn.ts).
  private async say(number: number, text: string, note: Note) {
    await this.options.cards.comment(number, markComment(text, note));
  }
}

// What the run before leaves for opening the pull request.
function descriptionOf(left: PullRequestLeft | null) {
  if (left === null) return {};
  const { description, notProven } = left;
  return { description, ...(notProven ? { notProven } : {}) };
}

function endStoppedStep(
  record: BuildRun | null,
  error: unknown,
  caught: unknown,
): void {
  if (error instanceof Held)
    record?.end("stopped", messageOf(caught), "owner-paused");
  else if (error instanceof Paused)
    record?.end("stopped", error.why, "transient");
  else if (error instanceof TakenOver)
    record?.end("stopped", error.message, "interrupted");
  else record?.end("failed", messageOf(caught), "failed");
}
