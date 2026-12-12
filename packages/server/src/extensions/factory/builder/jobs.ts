// The jobs on a card: the coach plans it (read-only copy of main), the
// builder builds it, again when the owner asks for a change (the card's branch in a
// copy of its own). After a build the factory runs the checks itself, gives
// the builder up to three rounds to fix what is red, then commits and pushes
// through the repository's own git hooks (what they refuse is fixed in the
// same rounds), and opens the pull request where the code lives (the code
// host, from the `code` slot) once all of it passes. Work whose checks fail
// is never pushed: when the builder gives up or asks, it stays in the
// factory's copy, the card goes to Backlog marked stuck with what is wrong,
// and waits for the owner to move it to To do.
// It never takes a card's branch from a copy that is not the factory's: a
// person works on that card by hand.

import {
  type Available,
  catchUpFlow,
  type Claude,
  type FlowLine,
  type KobbleSignal,
} from "@software-factory/core";

import type { NewSignal } from "../../../plugs/signals.ts";

import type { Browser, BrowserWish } from "../../../kobble/browser.ts";
import type { Cards } from "../../../cards/cards.ts";
import { copyName } from "./branches.ts";
import { sessionEnvOf } from "./copy-env.ts";
import { BuildLine, type Conversation } from "./build-line.ts";
import { FACTORY_LINE } from "./factory-line.ts";
import { BuildRun, recordedOf } from "./build-runs.ts";
import { earlierRun, openingOnly } from "./only-pull-request.ts";
import { type Walked, walkLine } from "./walk.ts";
import { branchOf } from "../../../cards/cards.ts";
import type { CodeHost } from "../../../code-host.ts";
import { changedFiles, FIX_ROUNDS, type Shell } from "./checks.ts";
import { failedChecksSection } from "./check-report.ts";
import { type BoardCard, type Job, onlyCatchesUp } from "./decide.ts";
import { MERGE_ASK, RESOLVE_ASK } from "./pull-requests.ts";
import { byHand } from "./by-hand.ts";
import { BACK_ASK, Held, heldText, Holds, RESUME_ASK } from "./holds.ts";
import { guidesFor, withGuides } from "../../../extension-guides.ts";
import { turnBrowser, withScreenshots } from "./copy-products.ts";
import { markComment, type Note, pausedComment } from "./protocol.ts";
import { type BuildCopy, builderTurn } from "./turn.ts";
import { type Pause, Paused, pauseOf } from "./usage-limit.ts";

export type ReadCopy = { path: string; prepareReadOnly: () => Promise<void> };
export type { BuildCopy } from "./turn.ts";
export { copyName } from "./branches.ts";

export type JobsOptions = {
  cards: Cards;
  // Where the code lives: branches and pull requests go there.
  codeHost: CodeHost;
  claude: Claude;
  available: Available;
  // The working copies of each lane; place 1 is "chat" and "build", the
  // others "chat-2", "build-2" … (cards at once, each in a copy of its own).
  copies: {
    chat: (place: number) => Promise<ReadCopy>;
    build: (place: number) => Promise<BuildCopy>;
  };
  shell?: Shell;
  timeLimitMs?: number;
  // The builder's model, read for each job; none: the factory's own.
  model?: () => string | undefined;
  // Whether the team chose merge on green, read for each pull request;
  // none: it waits for review.
  mergeOnGreen?: () => boolean;
  // Signals' report, when it is installed (merge on green's failures).
  signals?: () => { report: (signals: NewSignal[]) => KobbleSignal[] } | null;
  // The build line the card walks, read for each job: the installed
  // extensions' line, or a team's line its labels choose (lines.ts); none:
  // Factory's own.
  flow?: (labels: string[]) => FlowLine | null;
  // A browser of its own for each turn, headless and without a saved
  // profile (Playwright's), to look at what it built, saving its
  // screenshots in the card's copy; without one it gets none, never the
  // person's own browser.
  browser?: (wish?: BrowserWish) => Promise<Browser>;
  // The file each job's run is kept in, step by step (build-runs.ts).
  runs?: string;
  now?: () => Date;
  // This factory's name (claim.ts), written in its starts.
  builder?: string;
  // How a wait is made (the start's settling, the tries again when GitHub
  // fails for a moment) and the clock a call's time is counted on, in ms;
  // none: real ones. Tests give theirs.
  wait?: (ms: number) => Promise<void>;
  clock?: () => number;
};

// Where one job works: its lane's copy, and how many cards there are at once.
type Place = {
  chat: () => Promise<ReadCopy>;
  build: () => Promise<BuildCopy>;
  name: string;
};

const BUILD_TIME_MS = 3 * 60 * 60_000;

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

// How the owner lets the builder try again on a card it gave up on.
const HAND_BACK =
  "The card waits in **Backlog**, marked stuck: write a hint here (or on the Factory page) and move it to **To do** to let the builder try again.";

export class Jobs {
  private readonly options: JobsOptions;
  private readonly reverted = new Set<number>();
  // The owner's Pause on the cards building here (holds.ts).
  readonly holds = new Holds();

  constructor(options: JobsOptions) {
    this.options = options;
  }

  // The job on the card; when Claude's usage limit stops it (or GitHub's),
  // every card waits: onPause hears it before the card's note goes, so no
  // other card starts meanwhile, and the pause is given back too.
  async run(
    job: Job,
    card: BoardCard,
    onActivity: (line: string) => void,
    place = 1,
    onPause: (pause: Pause) => void = () => undefined,
  ): Promise<{ pause: Pause | null }> {
    const at: Place = {
      chat: () => this.options.copies.chat(place),
      build: () => this.options.copies.build(place),
      name: copyName(job.lane, place),
    };
    this.holds.begin(card.number);
    try {
      if (await this.build(card, at, onActivity))
        this.reverted.add(card.number);
    } catch (error) {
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
      await this.options.cards
        .comment(card.number, pausedComment(error.text, error.until))
        .catch(() => undefined);
      return { pause };
    } finally {
      this.holds.end(card.number);
    }
    return { pause: null };
  }

  // Whether the card was merged on green and then taken back out, since
  // the factory started.
  wasReverted(number: number): boolean {
    return this.reverted.has(number);
  }

  private now(): Date {
    return this.options.now?.() ?? new Date();
  }

  // What the build line is given as the jobs were given it, when set.
  private passedOn() {
    const { shell, mergeOnGreen, signals, builder, wait, clock } = this.options;
    return {
      ...(shell ? { shell } : {}),
      ...(mergeOnGreen ? { mergeOnGreen } : {}),
      ...(signals ? { signals } : {}),
      ...(builder ? { me: builder } : {}),
      ...(wait ? { wait } : {}),
      ...(clock ? { clock } : {}),
    };
  }

  // The card's build line, step by step (walk.ts, build-line.ts).
  private async build(
    card: BoardCard,
    at: Place,
    onActivity: (line: string) => void,
  ): Promise<boolean> {
    // The run before stopped only at opening the pull request, because
    // GitHub did not answer: nothing but that is done now.
    const { passedBefore, opening } = await earlierRun(
      this.options.runs,
      card,
      at,
    );
    const record = this.options.runs
      ? new BuildRun(this.options.runs, card.number, () => this.now())
      : null;
    const line = new BuildLine({
      card,
      at,
      cards: this.options.cards,
      codeHost: this.options.codeHost,
      available: this.options.available,
      onActivity,
      agent: (prompt, conversation, clashes) =>
        this.agent(card, at, prompt, onActivity, { conversation, clashes }),
      say: (text, note) => this.say(card.number, text, note),
      byHand: () => byHand(card, at, this.options.cards),
      now: () => this.now(),
      passedBefore,
      ...this.passedOn(),
      ...(opening ? { description: opening.description } : {}),
      onlyPullRequestLeft: (found) => record?.leavePullRequest(found),
    });
    try {
      const walked = await this.walk(card, line, record, opening !== null);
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
    opening: boolean,
  ): Promise<Walked | null> {
    try {
      const flow = this.flow(card);
      return await walkLine(
        opening ? openingOnly(flow) : flow,
        async (step, input) => {
          // Paused: before the next step, so no step is cut short.
          this.holds.step(card.number, step.name);
          record?.begin(step.id);
          const outcome = await line.run(step, input);
          record?.end(...recordedOf(outcome));
          return outcome;
        },
      );
    } catch (caught) {
      const error = pauseOf(caught, this.now());
      const paused = error instanceof Paused || error instanceof Held;
      record?.end(paused ? "stopped" : "failed", messageOf(caught));
      // Paused by the owner, its run stays open: Resume goes on from it
      // like after a restart.
      if (!(error instanceof Held)) record?.finish();
      if (paused) throw error;
      await this.stuck(
        card.number,
        `The builder stopped on an error: ${messageOf(error)}\n\n${HAND_BACK}`,
        "failed",
      );
      return null;
    }
  }

  // The line stopped (a question, or a failure) or a step's rounds ran out:
  // the card waits in Backlog, stuck, with why.
  private async notBuilt(
    card: BoardCard,
    at: Place,
    walked: Exclude<Walked, { kind: "done" } | { kind: "left" }>,
  ): Promise<void> {
    if (walked.kind === "stop") {
      if (walked.note === "blocked")
        await this.stuck(card.number, walked.text, "blocked");
      else await this.giveUp(card, at, walked.text, walked.note, null);
      return;
    }
    const checks =
      walked.step.fixes?.step === "checks" || walked.step.id === "checks";
    const sync = walked.step.id === "sync";
    let text = `${walked.step.name} still finds the work does not do what the card asks, after the rounds it may send it back.`;
    if (checks)
      text = `The work is built, but the checks still fail after ${String(FIX_ROUNDS)} rounds of fixing.`;
    if (sync)
      text = `Bringing main in still clashes after the rounds of settling it (main kept moving, or the clash needs a person):\n\n${walked.report}`;
    const note = checks ? "checks-failed" : "failed";
    await this.giveUp(card, at, text, note, sync ? null : walked.report);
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

  // The builder gave up: what it did so far stays in the factory's copy, on
  // the card's branch, never pushed while its checks fail; the card waits in
  // Backlog, stuck, for the owner, with what is wrong.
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
    const failed = report === null ? "" : `\n\n${failedChecksSection(report)}`;
    const kept = changed
      ? `What it did so far stays in the factory's copy, on the branch \`${branchOf(card.number)}\`: it is not pushed while its checks do not pass.`
      : "It changed nothing yet.";
    await this.stuck(
      card.number,
      `${text}${failed}\n\n${kept}\n\n${HAND_BACK}`,
      note,
    );
  }

  // The builder's turn on the card's branch (turn.ts).
  private async agent(
    card: BoardCard,
    at: Place,
    prompt: string,
    onActivity: (line: string) => void,
    line?: { conversation: Conversation; clashes: string[] | undefined },
  ) {
    const copy = await at.build();
    const browser = await turnBrowser(this.options, copy.path, onActivity);
    // Paused meanwhile: the session ends now, and the turn commits what it
    // left before the job stops.
    const stop = () =>
      line && this.options.claude.interrupt?.(line.conversation.id);
    try {
      return await this.holds.turn(card.number, stop, () =>
        builderTurn({
          claude: this.options.claude,
          copy,
          card,
          prompt: withGuides(
            withScreenshots(prompt, copy.path, card.number, browser),
            guidesFor(copy.path, this.options.available, "builder"),
          ),
          onActivity,
          model: this.options.model?.(),
          timeLimitMs: this.options.timeLimitMs ?? BUILD_TIME_MS,
          host: this.options.codeHost,
          now: this.now(),
          browser: browser
            ? { name: "browser", url: browser.url, headers: {} }
            : null,
          env: sessionEnvOf(copy.path, this.options.available),
          ...(line
            ? {
                conversation: line.conversation,
                prepared: true,
                clashes: line.clashes ?? [],
              }
            : {}),
        }),
      );
    } finally {
      browser?.close();
    }
  }

  private async say(number: number, text: string, note: Note) {
    await this.options.cards.comment(number, markComment(text, note));
  }
}
