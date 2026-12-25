// What a build line that did not get through leaves on its card: in Review
// when its step's rounds ran out and the flow ends it there, else in
// Backlog, marked stuck, with why.

import { changedFiles } from "./checks.ts";
import type { BuildLine } from "./build-line.ts";
import type { BoardCard } from "./decide.ts";
import { giveUpText, HAND_BACK } from "./give-up.ts";
import { exploreQuestion } from "./goal-question.ts";
import type { JobsOptions } from "./jobs-options.ts";
import { reportFactoryProblem } from "./problem-signal.ts";
import type { Note } from "./protocol.ts";
import { tryAgain } from "./retries.ts";
import type { BuildCopy } from "./turn.ts";
import type { Walked } from "./walk.ts";
import { whyFailed } from "./why-failed.ts";

// Where one job works: its card's own copy.
export type Place = { build: () => Promise<BuildCopy>; name: string };

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

export class Stopping {
  private readonly options: JobsOptions;
  private readonly now: () => Date;
  private readonly say: (
    number: number,
    text: string,
    note: Note,
  ) => Promise<void>;

  constructor(
    options: JobsOptions,
    now: Stopping["now"],
    say: Stopping["say"],
  ) {
    this.options = options;
    this.now = now;
    this.say = say;
  }

  // The walk is over: what it leaves to do on the card.
  async ended(
    card: BoardCard,
    at: Place,
    line: Pick<BuildLine, "leaveInReview">,
    walked: Walked,
  ): Promise<void> {
    if (
      walked.kind === "done" ||
      walked.kind === "left" ||
      walked.kind === "end"
    )
      return;
    // Rounds used up on a step that ends the card there: Review, with why.
    const { fail } = walked.kind === "failed" ? walked.step : {};
    if (walked.kind === "failed" && fail && "then" in fail && fail.then)
      await line.leaveInReview(
        `${walked.report} It happened ${String(fail.rounds + 1)} times`,
      );
    else await this.notBuilt(card, at, walked);
  }

  async onError(card: BoardCard, error: unknown): Promise<void> {
    this.tryLater(card, messageOf(error));
    await this.stuck(
      card.number,
      `The builder stopped on an error: ${messageOf(error)}\n\n${HAND_BACK}`,
      "failed",
    );
  }

  // Something that went wrong waits a little and is tried again: the job ends
  // on that pause. Tried often enough, it goes on to a person.
  private tryLater(card: BoardCard, why: string): void {
    const pause = tryAgain(card.thread, why, this.now());
    if (pause) throw pause;
  }

  // The line stopped (a question, or a failure) or a step's rounds ran out:
  // the card waits in Backlog, stuck, with why.
  private async notBuilt(
    card: BoardCard,
    at: Place,
    walked: Exclude<Walked, { kind: "done" | "left" | "end" }>,
  ): Promise<void> {
    if (walked.kind === "stop") {
      if (walked.again) this.tryLater(card, walked.text);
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
      if (walked.note === "blocked" || walked.note === "question")
        await this.stuck(
          card.number,
          exploreQuestion(this.options.ideas?.() ?? null, card, text),
          walked.note,
        );
      else await this.giveUp(card, at, text, walked.note, null);
      return;
    }
    const failed = whyFailed(walked);
    await this.giveUp(card, at, failed.text, failed.note, failed.report);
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
}
