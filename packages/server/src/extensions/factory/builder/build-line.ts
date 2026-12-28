// What each step of the build line does on a card (walk.ts walks them).
// The runner's own steps: take the card, sync it with main, run the checks
// and push, open the pull request, ask whether it can be merged, merge it.
// Build, the clash and the red tests are one Claude Code conversation per
// job; Try it keeps a conversation of its own, which goes on across its
// rounds. Build may take a few sessions in a row (sessions.ts). What the
// agents made of the card is on its one page (page-file.ts).

import { randomUUID } from "node:crypto";

import type { PlacedStep } from "@software-factory/core";

import { headOf } from "../../../push.ts";
import { branchOf } from "../../../cards/cards.ts";
import { leftOf } from "../../../cards/part-left.ts";
import type { CodeHostCall } from "../../../code-host-calls.ts";
import { ALREADY_DONE } from "./answer.ts";
import { ChecksStep } from "./checks-step.ts";
import { startCard } from "./claim.ts";
import { openPullRequest, type Said } from "./hand-over.ts";
import { costsFact } from "./heavy-check.ts";
import { implementSessions } from "./implement-sessions.ts";
import { codeOf, Keeping } from "./kept.ts";
import type { Answer, Conversation, LineTools } from "./line-tools.ts";
import { mergeCard } from "./merge-step.ts";
import { waitForRoom } from "./disk-pause.ts";
import { waitForFolder } from "./folder-busy.ts";
import { TASKS } from "./prompts.ts";
import {
  askIfProven,
  type ProvenTools,
  toReview,
  whyNotMerged,
} from "./proven-step.ts";
import { readyOnMain } from "./ready-on-main.ts";
import { stepMessage } from "./step-message.ts";
import { notKept, timed, timedCodeHost } from "./step-parts.ts";
import type { StepNeeds } from "./step-needs.ts";
import { beforeTaking, doneAlready } from "./take-guards.ts";
import { OwnSteps } from "./try-step.ts";
import { Paused, pauseOf } from "./usage-limit.ts";
import { type Outcome, outcomeOf, setupStop, type StepInput } from "./walk.ts";

export type { Answer, Conversation, LineTools };

const passed = (): Outcome => ({ kind: "pass" });

// The end of the line (hand-over.ts, proven-step.ts, merge-step.ts).
type EndTools = LineTools &
  Pick<
    ProvenTools,
    "tested" | "testedInLine" | "word" | "sentence" | "triedAgain" | "left"
  >;
type EndStep = (
  tools: EndTools,
  said: Said,
  calls: { call: CodeHostCall; open: CodeHostCall },
) => Promise<Outcome>;
const END_STEPS = new Map<string, EndStep>([
  ["pull-request", openPullRequest],
  ["proven", (tools, _said, calls) => askIfProven(tools, calls)],
  ["merge", (tools, _said, calls) => mergeCard(tools, calls)],
]);

// How long opening the pull request may take in all: it asks GitHub a few
// times, a minute each at most.
const OPEN_WITHIN_MS = 4 * 60_000;

export class BuildLine {
  private readonly tools: EndTools;
  // The steps with a conversation of their own (try-step.ts).
  private readonly ownSteps: OwnSteps;
  // What the card's run keeps (kept.ts).
  private readonly keeping: Keeping;
  private readonly conversation: Conversation = {
    id: randomUUID(),
    resume: false,
  };
  // Whether this job handed the card over once: coming again, it only went
  // back for the tests.
  private handedOver = false;
  // The checks, with what their rounds keep (checks-step.ts).
  private readonly checksStep: ChecksStep;
  // Calls to the code host or the board, each tried again when GitHub
  // fails for a moment (code-host-calls.ts).
  private readonly call: CodeHostCall;
  // The same for the calls that make up opening the pull request: each
  // of them may take a minute, so together they get longer.
  private readonly openCall: CodeHostCall;

  constructor(given: LineTools) {
    const tools = timed(given);
    this.keeping = new Keeping(tools.kept, tools.onKeep);
    this.tools = {
      ...tools,
      tested: () => this.keeping.kept.tested,
      word: () => this.keeping.kept.word,
      sentence: () => this.keeping.kept.sentence,
      triedAgain: () => this.keeping.kept.again,
      // What this run built says it; else what the card says.
      left: () =>
        this.keeping.kept.built
          ? (this.keeping.kept.left ?? "")
          : leftOf(tools.card.thread),
    };
    this.tools.testedInLine = async () =>
      Boolean(tools.handOff && tools.codeHost.merge) &&
      (await whyNotMerged(this.tools)) === null;
    this.ownSteps = new OwnSteps(this.tools, this.keeping);
    this.checksStep = new ChecksStep(tools, this.keeping, {
      newestMain: () => this.work(TASKS.newestMain),
      heavier: async (report) =>
        (await this.watched(() => this.work(TASKS.heavier, report)))[0],
    });
    const calls = {
      onActivity: tools.onActivity,
      ...(tools.wait ? { wait: tools.wait } : {}),
    };
    const during = tools.during ?? notKept;
    this.call = timedCodeHost(during, calls);
    this.openCall = timedCodeHost(during, { ...calls, within: OPEN_WITHIN_MS });
  }

  // The step's work, by what it is.
  async run(step: PlacedStep, input: StepInput): Promise<Outcome> {
    this.tools.onActivity(`Step: ${step.name}`);
    if (step.id === "take") return await this.take();
    if (step.id === "sync") return await this.sync();
    if (step.id === "resolve-conflicts") return await this.resolve();
    if (step.id === "implement") {
      await this.ownSteps.building();
      return await this.implement(input);
    }
    if (step.id === "fix-checks") return await this.fixChecks(input);
    if (step.id === "checks") return await this.checksStep.run();
    const atTheEnd = END_STEPS.get(step.id);
    if (atTheEnd)
      return await this.handingOver((said, calls) =>
        atTheEnd(this.tools, said, calls),
      );
    if (step.conversation === "own")
      return await this.ownSteps.run(step, input);
    // A step a team added of its own.
    return outcomeOf(
      await this.work(
        { says: `This step is ${step.name}: ${step.about}` },
        input.report,
      ),
    );
  }

  private async head(): Promise<string> {
    return await headOf((await this.tools.at.build()).path);
  }

  private async turn(
    prompt: string,
    clashes?: string[],
    needs?: StepNeeds,
  ): Promise<Answer> {
    const answer = await this.tools.agent(
      prompt,
      { ...this.conversation },
      clashes,
      needs,
    );
    this.conversation.resume = true;
    return answer;
  }

  // A turn of the shared conversation on one piece of work.
  private async work(
    task: { says: string },
    report: string | null = null,
    clashes?: string[],
  ): Promise<Answer> {
    const copy = (await this.tools.at.build()).path;
    const { card } = this.tools;
    return await this.turn(
      stepMessage({
        step: "build",
        card,
        copy,
        available: this.tools.available,
        task,
        report,
        facts: [costsFact(this.tools.costs)],
      }),
      clashes,
    );
  }

  private async take(): Promise<Outcome> {
    if (await this.tools.byHand()) return { kind: "left" };
    await waitForRoom(this.tools);
    await waitForFolder(this.tools);
    if (this.tools.card.stage === "doing") return passed();
    const { call } = this;
    const ends = await beforeTaking({ ...this.tools, call });
    if (ends) return ends;
    await startCard({ ...this.tools, call });
    return passed();
  }

  // The newest main merged in; files that clash go to the fixer. The
  // copy's packages follow main's lock file, so the agent never works on
  // an old install (an old Kobble, say) after main moved on.
  private async sync(): Promise<Outcome> {
    const copy = await this.tools.at.build();
    try {
      await copy.prepareSharedBranch(branchOf(this.tools.card.number));
    } catch (error) {
      // Opened by hand since the card was taken: left to that person.
      if (await this.tools.byHand()) return { kind: "left" };
      throw error;
    }
    const elsewhere = await this.tools.codeHost.originProblem(copy.path);
    if (elsewhere) return setupStop(elsewhere);
    const clashes = await copy.bringInMain();
    if (clashes.length === 0) return await readyOnMain(this.tools, copy.path);
    this.tools.onActivity(`Bringing main in: ${clashes.join(", ")} clash`);
    return { kind: "fail", report: clashes.join("\n") };
  }

  // The clash settled by the agent; what it left clashing stops the card
  // (turn.ts).
  private async resolve(): Promise<Outcome> {
    this.keeping.changedSinceTried();
    const copy = await this.tools.at.build();
    const files = await copy.clashing();
    this.tools.onFiles?.(files.length);
    return outcomeOf(await this.work(TASKS.clash(files), null, files));
  }

  // A few sessions in a row while it is not finished, each with the copy's
  // products running (implement-products.ts).
  private async implement(input: StepInput): Promise<Outcome> {
    this.keeping.set({ built: undefined, again: undefined });
    const since = await this.head();
    const [{ answer, gaveUp }, changed] = await this.watched(() =>
      implementSessions(this.tools, input.report, (prompt, needs) =>
        this.turn(prompt, undefined, needs),
      ),
    );
    if (gaveUp !== null)
      return { kind: "stop", text: gaveUp.text, note: gaveUp.note };
    if (answer.status === ALREADY_DONE) {
      const ended = await doneAlready(this.tools, answer.text);
      if (ended) return ended;
      answer.status = "done";
    }
    if (answer.status === "done") {
      // What it built now is tried afresh.
      if (changed)
        this.keeping.set({
          tried: undefined,
          word: undefined,
          sentence: undefined,
        });
      this.keeping.set({ built: true, since, left: answer.left });
    }
    return outcomeOf(answer);
  }

  private async fixChecks(input: StepInput): Promise<Outcome> {
    const [answer] = await this.watched(() =>
      this.work(TASKS.redTests, input.report),
    );
    return outcomeOf(answer);
  }

  // Work that may change the product, and whether it did. What was tried
  // counts as changed while it runs, so a job cut off halfway looks again.
  private async watched<T>(work: () => Promise<T>): Promise<[T, boolean]> {
    const { tried } = this.keeping.kept;
    this.keeping.changedSinceTried();
    const before = await this.code();
    const result = await work();
    const changed = (await this.code()) !== before;
    if (!changed) this.keeping.set({ tried });
    return [result, changed];
  }

  private async code(): Promise<string> {
    return await codeOf((await this.tools.at.build()).path);
  }

  // The card in Review, when it could not be merged after all (walk.ts:
  // never tested as it is).
  async leaveInReview(why: string): Promise<void> {
    await toReview(this.tools, this.calls(), why);
  }

  private calls() {
    return { call: this.call, open: this.openCall };
  }

  // GitHub not answering (or its hourly limit) pauses the card; what was
  // built and checked is kept, and the next job only hands it over.
  private async handingOver(
    step: (
      said: Said,
      calls: ReturnType<BuildLine["calls"]>,
    ) => Promise<Outcome>,
  ): Promise<Outcome> {
    try {
      const built =
        !this.tools.catchUp &&
        !this.handedOver &&
        this.keeping.kept.since !== undefined;
      const outcome = await step({ built }, this.calls());
      // In Review the owner sees what the second look found.
      if (outcome.kind === "end" && outcome.to === "review")
        this.keeping.set({ again: undefined });
      // A step sent back (code changed since its tests) handed nothing over.
      if (outcome.kind !== "fail") this.handedOver = true;
      return outcome;
    } catch (error) {
      if (pauseOf(error, new Date()) instanceof Paused)
        this.tools.onlyPullRequestLeft?.({ head: await this.head() });
      throw error;
    }
  }
}
