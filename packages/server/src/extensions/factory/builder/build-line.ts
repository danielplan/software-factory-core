// What each step of the build line does on a card (walk.ts walks them).
// The runner's own steps: take the card, sync it with main, run the checks
// and push, open the pull request. An agent step is a turn of the same
// Claude Code conversation (one per job), told which step it is on and
// which skill to follow, unless it keeps a conversation of its own (the
// feature check), which goes on across its rounds; Implement may take a few
// sessions in a row (sessions.ts). The pull request's description is what Implement said
// when it finished.

import { randomUUID } from "node:crypto";

import type { PlacedStep } from "@software-factory/core";

import { headOf } from "../../../push.ts";
import { keepBuilt, readBuilt } from "./built-file.ts";
import { branchOf } from "../../../cards/cards.ts";
import { ChecksStep } from "./checks-step.ts";
import { ownStepTurn } from "./copy-products.ts";
import { implementSessions } from "./implement-sessions.ts";
import { keepKnowledge } from "./knowledge-kept.ts";
import { lookAtMain } from "./main-check.ts";
import { fixChecksPrompt, resolvePrompt, stepPrompt } from "./prompts.ts";
import type { Answer, Conversation, LineTools } from "./line-tools.ts";
import { startCard } from "./claim.ts";
import { openPullRequest, type Said, saidOf } from "./hand-over.ts";
import { mergeCard } from "./merge-step.ts";
import { askIfProven, toReview } from "./proven-step.ts";
import { type CodeHostCall, codeHostCall } from "../../../code-host-calls.ts";
import { ALREADY_DONE, beforeTaking, doneAlready } from "./take-guards.ts";
import { checkOutcome, nothingToCheck } from "./check-ends.ts";
import { forgetCheck, readCheck } from "./check-file.ts";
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
type EndStep = (
  tools: LineTools,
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
  // The check is given what Implement said it did not prove.
  private readonly tools: LineTools & { doubts: () => string[] };
  private readonly conversation: Conversation = {
    id: randomUUID(),
    resume: false,
  };
  // The steps that keep a conversation of their own, by step.
  private readonly own = new Map<string, Conversation>();
  // What Implement said when it finished: the pull request's description.
  private description: string;
  // What it said it did not prove: the feature check settles each.
  private notProven: string[];
  // The pictures Implement gave; none yet: it has not run in this job.
  private pictures: Picture[] | undefined;
  // The commit this round's Implement started from.
  private since: string | undefined;
  // Whether this job handed the card over once: main then moved before Merge.
  private handedOver = false;
  // The checks, with what their rounds keep (checks-step.ts).
  private readonly checksStep: ChecksStep;
  // The branch's head when Implement started in this job.
  private builtFrom: string | undefined;
  // The checks the last job passed and this one may skip, until one runs.
  private readonly passedBefore: Set<string>;
  // Calls to the code host or the board, each tried again when GitHub
  // fails for a moment (code-host-calls.ts).
  private readonly call: CodeHostCall;
  // The same for the calls that make up opening the pull request: each
  // of them may take a minute, so together they get longer.
  private readonly openCall: CodeHostCall;

  constructor(tools: LineTools) {
    this.tools = { ...tools, doubts: () => this.notProven };
    this.passedBefore = new Set(tools.passedBefore ?? []);
    this.description = tools.description ?? "";
    this.notProven = tools.notProven ?? [];
    this.checksStep = new ChecksStep(tools, (prompt) => this.turn(prompt));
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
      this.builtFrom ??= await this.head();
      return await this.implement(input);
    }
    if (step.id === "fix-checks") return await this.fixChecks(input);
    if (step.id === "record-learnings") return await this.learnings(step);
    if (step.id === "checks") return await this.checksStep.run();
    const atTheEnd = END_STEPS.get(step.id);
    if (atTheEnd)
      return await this.handingOver((said, calls) =>
        atTheEnd(this.tools, said, calls),
      );
    if (step.conversation === "own") return await this.ownTurn(step, input);
    return outcomeOf(await this.stepTurn(step, input));
  }

  // A step of the shared conversation, which may send the work back.
  private async stepTurn(step: PlacedStep, input: StepInput | null) {
    const prompt = stepPrompt(this.tools.card, step, input);
    return await this.turn(prompt, undefined, undefined, "step");
  }

  // A step in its own conversation: started on its first round, gone on in
  // on the next, so it knows what it found before; its copy's products with
  // a screen run while it works (copy-servers.ts).
  private async ownTurn(step: PlacedStep, input: StepInput): Promise<Outcome> {
    await this.restore();
    if (await this.checkedBefore(step)) {
      this.tools.onActivity(
        `${step.name}: passed before the factory restarted, nothing built since`,
      );
      return passed();
    }
    const checking = step.id === "check-feature";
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
      input,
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
    return checking
      ? await checkOutcome(this.tools, answer, stopped)
      : outcomeOf(answer, "proof-tooling");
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
    const copy = await this.tools.at.build();
    const files = await copy.clashing();
    const answer = await this.turn(
      resolvePrompt(this.tools.card, files),
      files,
    );
    // The pull request's words when nothing is built after it.
    if (answer.status === "done") this.description = answer.text;
    return outcomeOf(answer);
  }

  // A few sessions in a row while it is not finished, each with the copy's
  // products running (implement-products.ts); what it says when it
  // is becomes the pull request's description.
  private async implement(input: StepInput): Promise<Outcome> {
    const { answer, gaveUp } = await implementSessions(
      this.tools,
      input.report,
      (prompt, needs) => this.turn(prompt, undefined, needs, "build"),
    );
    if (gaveUp !== null)
      return { kind: "stop", text: gaveUp.text, note: gaveUp.note };
    if (answer.status === ALREADY_DONE) {
      const ended = await doneAlready(this.tools, answer.text);
      if (ended) return ended;
      answer.status = "done";
    }
    if (answer.status === "done") {
      this.description = answer.text;
      // Every doubt said on the card stays open until the check answers it.
      this.notProven = [
        ...new Set([...this.notProven, ...(answer.notProven ?? [])]),
      ];
      this.tools.onDoubts?.(this.notProven);
      this.pictures = answer.pictures ?? this.pictures ?? [];
      this.since = this.builtFrom;
      this.builtFrom = await keepBuilt(
        this.tools,
        {
          description: this.description,
          notProven: this.notProven,
          pictures: this.pictures,
          since: this.since,
        },
        this.builtFrom,
      );
    }
    return outcomeOf(answer);
  }

  // What an earlier job built, when this one did not run Implement.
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
    return outcomeOf(
      await this.turn(
        fixChecksPrompt(card, input.report ?? "", input.round, rounds),
      ),
    );
  }

  // The learnings, and one more round when the branch still owes the
  // knowledge base (knowledge-kept.ts).
  private async learnings(step: PlacedStep): Promise<Outcome> {
    const outcome = outcomeOf(await this.stepTurn(step, null));
    if (outcome.kind === "pass")
      await keepKnowledge(
        this.tools.card,
        this.tools.at,
        this.tools.codeHost.baseBranch,
        (prompt) => this.turn(prompt),
      );
    return outcome;
  }

  // The card in Review, when it could not be merged after all (walk.ts:
  // main moved every time).
  async leaveInReview(why: string): Promise<void> {
    await toReview(this.tools, this.notProven, this.calls(), why);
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
      // What this job's own steps said, before what an earlier one kept.
      const own = this.description;
      await this.restore();
      const said = saidOf({
        own,
        description: this.description,
        doubts: this.notProven,
        pictures: this.pictures ?? [],
        since: this.since,
        handedOver: this.handedOver,
        caughtUp: this.tools.catchUp ?? false,
      });
      const outcome = await step(said, this.calls());
      this.handedOver = true;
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
