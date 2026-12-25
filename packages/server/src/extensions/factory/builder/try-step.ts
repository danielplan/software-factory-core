// A step with a conversation of its own, Try it (check-feature) above all. It
// is passed by once the product was tried and not changed since, and after
// such a change it looks again at what the change touches. It ends with one
// word, and leaves what it saw on the card's page.

import { randomUUID } from "node:crypto";
import { existsSync, statSync } from "node:fs";

import type { PlacedStep } from "@software-factory/core";

import { VERDICTS } from "../../../page-view.ts";
import { headOf } from "../../../push.ts";
import { changedFiles } from "./checks.ts";
import type { Keeping } from "./kept.ts";
import type { Answer, Conversation, LineTools } from "./line-tools.ts";
import {
  emptyPage,
  pageFileOf,
  pageText,
  tryWithOf,
  withoutTryMark,
} from "./page-file.ts";
import { builtFiles } from "./run-folder.ts";
import { ownTurn } from "./try-turn.ts";
import { type Outcome, outcomeOf, type StepInput } from "./walk.ts";

const passed = (): Outcome => ({ kind: "pass" });

// When the file was last written; null when there is none.
const writtenAt = (file: string): bigint | null =>
  existsSync(file) ? statSync(file, { bigint: true }).mtimeNs : null;

const NO_PAGE =
  "The card's page does not yet say what you saw. Write it with `note`, then call `done` with your word again.";

export class OwnSteps {
  private readonly tools: LineTools;
  private readonly keeping: Keeping;
  // The conversations of their own, by step.
  private readonly own = new Map<string, Conversation>();
  // The checks the last job passed and this one may skip, until one runs.
  private readonly passedBefore: Set<string>;
  // The branch's head when Build started in this job.
  private builtFrom: string | undefined;

  constructor(tools: LineTools, keeping: Keeping) {
    this.tools = tools;
    this.keeping = keeping;
    this.passedBefore = new Set(tools.passedBefore ?? []);
  }

  async building(): Promise<void> {
    this.builtFrom ??= await this.head();
  }

  // A step in its own conversation: started on its first round, gone on in
  // on the next, so it knows what it found before.
  async run(step: PlacedStep, input: StepInput): Promise<Outcome> {
    const trying = step.id === "check-feature";
    const done = await this.doneBefore(step);
    if (done !== null) {
      this.tools.onActivity(`${step.name}: ${done}`);
      return passed();
    }
    if (trying && (await this.nothingBuilt())) return passed();
    this.passedBefore.clear();
    const conversation = this.own.get(step.id) ?? {
      id: randomUUID(),
      resume: false,
    };
    this.own.set(step.id, { ...conversation, resume: true });
    if (!trying)
      return outcomeOf(
        await ownTurn(
          this.tools,
          {
            step: "build",
            task: { says: `This step is ${step.name}: ${step.about}` },
            report: input.report,
            facts: [],
          },
          conversation,
        ),
      );
    const outcome = outcomeOf(
      await this.tryIt(input, conversation),
      "environment",
    );
    return this.buildsNothing()
      ? await this.triedAgain(outcome)
      : await this.tried(outcome);
  }

  private async tryIt(
    input: StepInput,
    conversation: Conversation,
  ): Promise<Answer> {
    const copy = (await this.tools.at.build()).path;
    const { number } = this.tools.card;
    const page = () => withoutTryMark(pageText(copy, number));
    const before = page();
    const written = writtenAt(pageFileOf(copy, number));
    const turn = (report: string | null, from: Conversation) =>
      ownTurn(
        this.tools,
        {
          step: "try",
          report,
          facts: before
            ? [
                `The card's page holds this now; replace it with your own:\n\n${before}`,
              ]
            : [],
        },
        from,
      );
    const mark = JSON.stringify(tryWithOf(copy, number));
    // `done` writes its Try it mark into the file too: that is no page.
    const missing = () =>
      !page() ||
      writtenAt(pageFileOf(copy, number)) === written ||
      (page() === before && JSON.stringify(tryWithOf(copy, number)) !== mark);
    let answer = await turn(await this.lookAgain(input), conversation);
    // A page not written is asked for once; then the card goes on without:
    // what was there before is not Try it's, so its ticks prove nothing.
    if (answer.word && missing()) {
      answer = await turn(NO_PAGE, { ...conversation, resume: true });
      if (answer.word && missing()) emptyPage(copy, number);
    }
    const word = VERDICTS.find((one) => one === answer.word);
    if (word) this.keeping.set({ word });
    return answer;
  }

  // Whether the branch changes nothing from main.
  private async nothingBuilt(): Promise<boolean> {
    const base = await this.tools.codeHost.baseBranch();
    const copy = (await this.tools.at.build()).path;
    const changed = await changedFiles(copy, base);
    const nothing = builtFiles(changed, this.tools.card.number).length === 0;
    if (nothing) this.tools.onActivity("Nothing was built, so nothing to try");
    return nothing;
  }

  // Whether the job only takes in main or hands the card over.
  private buildsNothing(): boolean {
    return Boolean(this.tools.catchUp || this.tools.handingOnly);
  }

  // Nothing is built in such a job, so a broken card goes to the owner: it is
  // handed over, and "Can it be merged?" leaves it in Review.
  private async triedAgain(outcome: Outcome): Promise<Outcome> {
    if (outcome.kind !== "pass" && outcome.kind !== "fail") return outcome;
    this.keeping.set({
      tried: { at: await this.head(), stale: false },
      again: outcome.kind === "fail" ? { changes: outcome.report } : {},
    });
    return passed();
  }

  // Passed: not tried again while the product stays as it is. Sent back:
  // Build has work again.
  private async tried(outcome: Outcome): Promise<Outcome> {
    if (outcome.kind === "pass")
      this.keeping.set({ tried: { at: await this.head(), stale: false } });
    if (outcome.kind === "fail")
      this.keeping.set({ built: undefined, tried: undefined });
    return outcome;
  }

  // Why a step with a conversation of its own is not run again; null: it is.
  private async doneBefore(step: PlacedStep): Promise<string | null> {
    const { kept } = this.keeping;
    const trying = step.id === "check-feature";
    // A job that builds nothing only looks again at a product changed since.
    if (trying && this.buildsNothing() && !kept.tried?.stale)
      return "the product was not changed since it was tried";
    if (trying && kept.tried)
      return !kept.tried.stale && kept.word !== undefined
        ? "tried already, and the product was not changed since"
        : null;
    return (await this.checkedBefore(step))
      ? "passed before the factory restarted, nothing built since"
      : null;
  }

  // Whether the step passed in the job the factory closed on, and this job
  // has built nothing since (Build committed nothing).
  // Only for its first round: one sent back is checked again. Try it whose
  // word was not kept is run again.
  private async checkedBefore(step: PlacedStep): Promise<boolean> {
    if (!this.passedBefore.has(step.id) || this.builtFrom === undefined)
      return false;
    if ((await this.head()) !== this.builtFrom) return false;
    return step.id !== "check-feature" || this.keeping.kept.word !== undefined;
  }

  // After the product changed for the card, what Try it is told besides:
  // where to see the change.
  private async lookAgain(input: StepInput): Promise<string | null> {
    const { tried } = this.keeping.kept;
    if (!tried?.stale) return input.report;
    const why = `You are asked again: the card was tried at commit ${tried.at}, and the product was changed for it since (red tests fixed, or a clash with main). Look again at what that change touches (\`git diff ${tried.at} HEAD\`); what it does not touch keeps what your page said.`;
    return [input.report, why].filter(Boolean).join("\n\n");
  }

  private async head(): Promise<string> {
    return await headOf((await this.tools.at.build()).path);
  }
}
