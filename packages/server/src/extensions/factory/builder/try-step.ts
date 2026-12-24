// A step with a conversation of its own, Try it (check-feature) above all. It
// is passed by once the product was tried and not changed since, and after
// such a change it looks again at what the change touches.

import { randomUUID } from "node:crypto";

import type { PlacedStep } from "@software-factory/core";

import { headOf } from "../../../push.ts";
import { checkOutcome, nothingToCheck } from "./check-ends.ts";
import { forgetCheck, readCheck } from "./check-file.ts";
import { ownStepTurn } from "./copy-products.ts";
import type { Keeping, Kept } from "./kept.ts";
import type { Conversation, LineTools } from "./line-tools.ts";
import { type Outcome, outcomeOf, type StepInput } from "./walk.ts";

const passed = (): Outcome => ({ kind: "pass" });

export class OwnSteps {
  private readonly tools: LineTools & { doubts: () => string[] };
  private readonly keeping: Keeping;
  // The conversations of their own, by step.
  private readonly own = new Map<string, Conversation>();
  // The checks the last job passed and this one may skip, until one runs.
  private readonly passedBefore: Set<string>;
  // The branch's head when Build started in this job.
  private builtFrom: string | undefined;

  constructor(tools: OwnSteps["tools"], keeping: Keeping) {
    this.tools = tools;
    this.keeping = keeping;
    this.passedBefore = new Set(tools.passedBefore ?? []);
  }

  async building(): Promise<void> {
    this.builtFrom ??= await this.head();
  }

  // A step in its own conversation: started on its first round, gone on in
  // on the next, so it knows what it found before; its copy's products with
  // a screen run while it works (copy-servers.ts).
  async run(step: PlacedStep, input: StepInput): Promise<Outcome> {
    const checking = step.id === "check-feature";
    const done = await this.doneBefore(step);
    if (done !== null) {
      this.tools.onActivity(`${step.name}: ${done}`);
      return passed();
    }
    if (checking && (await nothingToCheck(this.tools))) return passed();
    this.passedBefore.clear();
    if (checking)
      forgetCheck((await this.tools.at.build()).path, this.tools.card.number);
    const conversation = this.own.get(step.id) ?? {
      id: randomUUID(),
      resume: false,
    };
    const turn = await ownStepTurn(
      this.tools,
      step,
      checking ? lookAgain(input, this.keeping.kept) : input,
      conversation,
      checking ? "check" : "step",
    );
    // The products did not start: the agent did not run, and the card says
    // why (the launcher's words and the products' last output).
    const stopped = "stopped" in turn ? turn.stopped : undefined;
    const answer =
      "stopped" in turn ? { status: "setup", text: turn.stopped } : turn.answer;
    if (!("stopped" in turn))
      this.own.set(step.id, { ...conversation, resume: true });
    if (!checking) return outcomeOf(answer, "proof-tooling");
    return await this.tried(await checkOutcome(this.tools, answer, stopped));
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
    if (step.id === "check-feature" && kept.tried) {
      const copy = (await this.tools.at.build()).path;
      return triedAlready(copy, this.tools.card.number, kept)
        ? "tried already, and the product was not changed since"
        : null;
    }
    return (await this.checkedBefore(step))
      ? "passed before the factory restarted, nothing built since"
      : null;
  }

  // Whether the step passed in the job the factory closed on, and this job
  // has built nothing since (Implement and Refactor committed nothing).
  // Only for its first round: one sent back is checked again. A feature
  // check whose result was not kept is made again.
  private async checkedBefore(step: PlacedStep): Promise<boolean> {
    if (!this.passedBefore.has(step.id) || this.builtFrom === undefined)
      return false;
    if ((await this.head()) !== this.builtFrom) return false;
    const copy = (await this.tools.at.build()).path;
    return (
      step.id !== "check-feature" ||
      readCheck(copy, this.tools.card.number) !== null
    );
  }

  private async head(): Promise<string> {
    return await headOf((await this.tools.at.build()).path);
  }
}

function triedAlready(copy: string, card: number, kept: Kept): boolean {
  return (
    kept.tried !== undefined &&
    !kept.tried.stale &&
    readCheck(copy, card) !== null
  );
}

function lookAgain(input: StepInput, kept: Kept): StepInput {
  if (!kept.tried?.stale) return input;
  const { at } = kept.tried;
  const why = [
    `The card was tried at commit ${at}, and the product was changed for it since (red tests fixed, or a clash with main).`,
    `Look again at what that change touches (\`git diff ${at} HEAD\`); a promise it does not touch keeps its verdict from the earlier result (\`git show ${at}\` has its feature check file).`,
  ].join(" ");
  return {
    ...input,
    report: [input.report, why].filter(Boolean).join("\n\n"),
  };
}
