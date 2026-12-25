// What each step of the build line does on a card (walk.ts walks them).
// The runner's own steps: take the card, sync it with main, run the checks
// and push, open the pull request. An agent step is a turn of the same
// Claude Code conversation (one per job), told which step it is on and
// which skill to follow, unless it keeps a conversation of its own (the
// feature check), which goes on across its rounds; Build may take a few
// sessions in a row (sessions.ts). The pull request's description is what Build said
// when it finished.

import { randomUUID } from "node:crypto";

import type { PlacedStep } from "@software-factory/core";

import { headOf } from "../../../push.ts";
import { keepBuilt, readBuilt } from "./built-file.ts";
import { branchOf } from "../../../cards/cards.ts";
import { ChecksStep } from "./checks-step.ts";
import { implementSessions } from "./implement-sessions.ts";
import { codeOf, type Kept, Keeping } from "./kept.ts";
import { keepKnowledge } from "./knowledge-kept.ts";
import { lookAtMain } from "./main-check.ts";
import { fixChecksPrompt, resolvePrompt, stepPrompt } from "./prompts.ts";
import type { Answer, Conversation, LineTools } from "./line-tools.ts";
import { startCard } from "./claim.ts";
import { openPullRequest, type Said, saidOf } from "./hand-over.ts";
import { mergeCard } from "./merge-step.ts";
import { OwnSteps } from "./try-step.ts";
import { askIfProven, toReview } from "./proven-step.ts";
import { type CodeHostCall, codeHostCall } from "../../../code-host-calls.ts";
import { ALREADY_DONE, beforeTaking, doneAlready } from "./take-guards.ts";
import type { Ending } from "./endings.ts";
import type { Picture } from "./pictures.ts";
import { readyOnMain } from "./ready-on-main.ts";
import { waitForRoom } from "./disk-pause.ts";
import { waitForFolder } from "./folder-busy.ts";
import { Paused, pauseOf } from "./usage-limit.ts";
import { type Outcome, outcomeOf, setupStop, type StepInput } from "./walk.ts";

export type { Answer, Conversation, LineTools };

const passed = (): Outcome => ({ kind: "pass" });

// The end of the line (hand-over.ts, proven-step.ts, merge-step.ts).
type EndTools = LineTools & {
  tested: () => string | undefined;
  triedAgain: () => Kept["again"];
};
type EndStep = (
  tools: EndTools,
  said: Said,
  calls: { call: CodeHostCall; open: CodeHostCall },
) => Promise<Outcome>;
const END_STEPS = new Map<string, EndStep>([
  ["pull-request", openPullRequest],
  ["proven", (tools, said, calls) => askIfProven(tools, said.doubts, calls)],
  ["merge", (tools, said, calls) => mergeCard(tools, said.doubts, calls)],
]);

// How long opening the pull request may take in all: it asks GitHub a few
// times, a minute each at most.
const OPEN_WITHIN_MS = 4 * 60_000;

export class BuildLine {
  // The check is given what Build said it did not prove.
  private readonly tools: EndTools & { doubts: () => string[] };
  // The steps with a conversation of their own (try-step.ts).
  private readonly ownSteps: OwnSteps;
  // What the card's run keeps (kept.ts).
  private readonly keeping: Keeping;
  private readonly conversation: Conversation = {
    id: randomUUID(),
    resume: false,
  };
  // What Build said when it finished: the pull request's description.
  private description: string;
  // What it said it did not prove: the feature check settles each.
  private notProven: string[];
  // What this job's own steps said, before what an earlier one kept.
  private own: string;
  // The pictures Build gave; none yet: it has not run in this job.
  private pictures: Picture[] | undefined;
  // The commit this round's Build started from.
  private since: string | undefined;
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

  constructor(tools: LineTools) {
    this.keeping = new Keeping(tools.kept, tools.onKeep);
    this.tools = {
      ...tools,
      doubts: () => this.notProven,
      tested: () => this.keeping.kept.tested,
      triedAgain: () => this.keeping.kept.again,
    };
    this.ownSteps = new OwnSteps(this.tools, this.keeping);
    this.description = tools.description ?? "";
    this.own = this.description;
    this.notProven = tools.notProven ?? [];
    this.checksStep = new ChecksStep(tools, this.keeping, (prompt) =>
      this.turn(prompt),
    );
    const calls = {
      onActivity: tools.onActivity,
      ...(tools.wait ? { wait: tools.wait } : {}),
    };
    this.call = codeHostCall(calls);
    this.openCall = codeHostCall({ ...calls, within: OPEN_WITHIN_MS });
  }

  // The step's work, by what it is.
  async run(step: PlacedStep, input: StepInput): Promise<Outcome> {
    this.tools.onActivity(`Step: ${step.name}`);
    if (step.id === "take") return await this.take();
    if (step.id === "sync") return await this.sync();
    if (step.id === "resolve-conflicts") return await this.resolve();
    if (step.id === "check-main")
      return await lookAtMain(this.tools, step, (prompt) =>
        this.turn(prompt, undefined, undefined, "main"),
      );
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
    if (step.conversation === "own") {
      await this.restore();
      return await this.ownSteps.run(step, input);
    }
    return outcomeOf(await this.stepTurn(step, input));
  }

  // A step of the shared conversation, which may send the work back.
  private async stepTurn(step: PlacedStep, input: StepInput | null) {
    const prompt = stepPrompt(this.tools.card, step, input);
    return await this.turn(prompt, undefined, undefined, "step");
  }

  private async head(): Promise<string> {
    return await headOf((await this.tools.at.build()).path);
  }

  private async turn(
    prompt: string,
    clashes?: string[],
    needs?: Parameters<LineTools["agent"]>[3],
    ending: Ending = "task",
  ): Promise<Answer> {
    const answer = await this.tools.agent(
      prompt,
      { ...this.conversation },
      clashes,
      needs,
      ending,
    );
    this.conversation.resume = true;
    return answer;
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
    const answer = await this.turn(
      resolvePrompt(this.tools.card, files),
      files,
    );
    // The pull request's words when nothing is built after it.
    if (answer.status === "done") this.description = this.own = answer.text;
    return outcomeOf(answer);
  }

  // A few sessions in a row while it is not finished, each with the copy's
  // products running (implement-products.ts); what it says when it
  // is becomes the pull request's description.
  private async implement(input: StepInput): Promise<Outcome> {
    this.keeping.set({ built: undefined, again: undefined });
    const [{ answer, gaveUp }, changed] = await this.watched(() =>
      implementSessions(this.tools, input.report, (prompt, needs) =>
        this.turn(prompt, undefined, needs, "build"),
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
      this.description = this.own = answer.text;
      // Every doubt said on the card stays open until the check answers it.
      this.notProven = [
        ...new Set([...this.notProven, ...(answer.notProven ?? [])]),
      ];
      this.tools.onDoubts?.(this.notProven);
      const [, keptMore] = await this.watched(() => this.keepKnowledge());
      // What it built now is tried afresh.
      if (changed || keptMore) this.keeping.set({ tried: undefined });
      this.keeping.set({ built: true });
      this.pictures = answer.pictures ?? this.pictures ?? [];
      this.since = this.ownSteps.builtFrom;
      this.ownSteps.builtFrom = await keepBuilt(
        this.tools,
        {
          description: this.description,
          notProven: this.notProven,
          pictures: this.pictures,
          since: this.since,
        },
        this.ownSteps.builtFrom,
      );
    }
    return outcomeOf(answer);
  }

  // What an earlier job built, when this one did not run Build.
  private async restore(): Promise<void> {
    if (this.pictures !== undefined) return;
    const copy = (await this.tools.at.build()).path;
    const kept = readBuilt(copy, this.tools.card.number);
    if (!kept) return;
    this.description = kept.description;
    this.notProven = [...new Set([...this.notProven, ...kept.notProven])];
    this.pictures = kept.pictures;
    this.since = kept.since;
  }

  private async fixChecks(input: StepInput): Promise<Outcome> {
    const { card } = this.tools;
    const rounds = 3;
    const [answer] = await this.watched(() =>
      this.turn(fixChecksPrompt(card, input.report ?? "", input.round, rounds)),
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

  // One more round when the branch still owes the knowledge base
  // (knowledge-kept.ts).
  private async keepKnowledge(): Promise<void> {
    await keepKnowledge(
      this.tools.card,
      this.tools.at,
      this.tools.codeHost.baseBranch,
      (prompt) => this.turn(prompt),
    );
  }

  private async code(): Promise<string> {
    return await codeOf((await this.tools.at.build()).path);
  }

  // The card in Review, when it could not be merged after all (walk.ts:
  // never tested as it is).
  async leaveInReview(why: string): Promise<void> {
    await toReview(this.tools, this.notProven, this.calls(), { why });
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
      await this.restore();
      const said = saidOf({
        own: this.own,
        description: this.description,
        doubts: this.notProven,
        pictures: this.pictures ?? [],
        since: this.since,
        handedOver: this.handedOver,
        caughtUp: this.tools.catchUp ?? false,
      });
      const outcome = await step(said, this.calls());
      // In Review the owner sees what the second look found.
      if (outcome.kind === "end" && outcome.to === "review")
        this.keeping.set({ again: undefined });
      // A step sent back (code changed since its tests) handed nothing over.
      if (outcome.kind !== "fail") this.handedOver = true;
      return outcome;
    } catch (error) {
      if (pauseOf(error, new Date()) instanceof Paused)
        this.tools.onlyPullRequestLeft?.({
          head: await this.head(),
          description: this.description,
          notProven: this.notProven,
        });
      throw error;
    }
  }
}
