// What each step of the build line does on a card (walk.ts walks them).
// The runner's own steps: take the card, sync it with main, run the checks
// and push, open the pull request. An agent step is a turn of the same
// Claude Code conversation (one per job), told which step it is on and
// which skill to follow, unless it keeps a conversation of its own (the
// feature check), which goes on across its rounds; Implement may take a few
// sessions in a row (sessions.ts). The pull request's description is what Implement said
// when it finished.

import { randomUUID } from "node:crypto";

import type { Available, PlacedStep } from "@software-factory/core";

import type { Cards } from "../../../cards/cards.ts";
import type { CodeHost } from "../../../code-host.ts";
import { headOf, publishBranch } from "./branches.ts";
import { branchOf } from "../../../cards/cards.ts";
import { checkOnce, type Earlier, type Shell } from "./checks.ts";
import { installProblem } from "./install.ts";
import { readyCopy } from "./shared-builds.ts";
import { ownStepTurn } from "./copy-products.ts";
import { doubtsIn } from "./not-proven.ts";
import type { BoardCard } from "./decide.ts";
import { keepKnowledge } from "./knowledge-kept.ts";
import type { MergeTools } from "./merge-on-green.ts";
import { lookAtMain } from "./main-check.ts";
import { onNewestMain } from "./newest-main.ts";
import {
  buildPrompt,
  fixChecksPrompt,
  resolvePrompt,
  stepPrompt,
} from "./prompts.ts";
import { startCard } from "./claim.ts";
import { handOver } from "./hand-over.ts";
import { type CodeHostCall, codeHostCall } from "./code-host-calls.ts";
import { ALREADY_DONE, beforeTaking, doneAlready } from "./take-guards.ts";
import { nothingToCheck, provenOr } from "./check-ends.ts";
import { type Note, readNote } from "./protocol.ts";
import { upgradeDoneAlready } from "./upgrade-card.ts";
import { diskFullPause } from "./disk-pause.ts";
import { Paused, pauseOf } from "./usage-limit.ts";
import type { PullRequestLeft } from "./build-runs.ts";
import { CONTINUE_SESSIONS, runSessions } from "./sessions.ts";
import type { BuildCopy } from "./turn.ts";
import { type Outcome, outcomeOf, type StepInput } from "./walk.ts";

export type Answer = { status: string; text: string };

// One conversation for the whole job: the first turn starts it, every
// later one goes on in it.
export type Conversation = { id: string; resume: boolean };

export type LineTools = {
  card: BoardCard;
  at: { name: string; build: () => Promise<BuildCopy> };
  cards: Cards;
  codeHost: CodeHost;
  available: Available;
  shell?: Shell;
  onActivity: (line: string) => void;
  // An agent's turn on the card's branch, in the job's conversation; one
  // that `needs` a browser is not run without it, and answers blocked.
  agent: (
    prompt: string,
    conversation: Conversation,
    clashes?: string[],
    needs?: { browser: boolean },
  ) => Promise<Answer>;
  say: (text: string, note: Note) => Promise<void>;
  // A long step goes on in its next session (the second, the third).
  onSession?: (n: number, of: number) => void;
  // Whether a person works on the card by hand (said on the card).
  byHand: () => Promise<boolean>;
  // The free bytes when the disk has too little room for a copy and its
  // packages, after tidying (the job then waits); null: there is room.
  room?: () => Promise<number | null>;
  // Whether the team chose to merge on green (merge-on-green.ts), read
  // when the pull request is open; none: it waits for review.
  mergeOnGreen?: () => boolean;
  signals?: NonNullable<MergeTools["signals"]>;
  now?: () => Date;
  // The steps the card's last job passed before the factory closed on it
  // (build-runs.ts): a check in a conversation of its own that passed then
  // is not run again when nothing was built since.
  passedBefore?: string[];
  me?: string; // this factory's name and its wait after a start (claim.ts)
  // Takes the factory's status line off the card, when it leaves it to
  // another factory.
  dropStatus?: () => Promise<void>;
  wait?: (ms: number) => Promise<void>;
  // The pull request's description when the run before built and checked
  // everything and stopped only at opening it (build-runs.ts): the line
  // that follows opens it and does nothing else.
  description?: string;
  // Hears that GitHub did not answer while the pull request was opened:
  // the checks passed on this commit, and only the pull request is left.
  onlyPullRequestLeft?: (left: PullRequestLeft) => void;
};

const passed = (): Outcome => ({ kind: "pass" });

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
  // The checks round before, while the checks are red: the next round runs
  // only what failed and what changed since.
  private earlier: Earlier | undefined;
  // Merged on green, then taken back out because main failed after it.
  reverted = false;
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
    this.tools = { ...tools, doubts: () => doubtsIn(this.description) };
    this.passedBefore = new Set(tools.passedBefore ?? []);
    this.description = tools.description ?? "";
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
      return await lookAtMain(this.tools, step, (prompt) => this.turn(prompt));
    if (step.id === "implement") {
      this.builtFrom ??= await this.head();
      return await this.implement(input);
    }
    if (step.id === "fix-checks") return await this.fixChecks(input);
    if (step.id === "record-learnings") return await this.learnings(step);
    if (step.id === "checks") return await this.checks();
    if (step.id === "pull-request") {
      await this.pullRequest();
      return passed();
    }
    if (step.conversation === "own") return await this.ownTurn(step, input);
    return outcomeOf(await this.turn(stepPrompt(this.tools.card, step, input)));
  }

  // A step in its own conversation: started on its first round, gone on in
  // on the next, so it knows what it found before; its copy's products with
  // a screen run while it works (copy-servers.ts).
  private async ownTurn(step: PlacedStep, input: StepInput): Promise<Outcome> {
    if (await this.checkedBefore(step)) {
      this.tools.onActivity(
        `${step.name}: passed before the factory restarted, nothing built since`,
      );
      return passed();
    }
    if (step.id === "check-feature" && (await nothingToCheck(this.tools)))
      return passed();
    this.passedBefore.clear();
    const conversation = this.own.get(step.id) ?? {
      id: randomUUID(),
      resume: false,
    };
    const turn = await ownStepTurn(this.tools, step, input, conversation);
    // The products did not start: the agent did not run, and the card says
    // why (the launcher's words and the products' last output).
    if ("stopped" in turn)
      return { kind: "stop", text: turn.stopped, note: "failed" };
    this.own.set(step.id, { ...conversation, resume: true });
    const outcome = outcomeOf(turn.answer);
    return step.id === "check-feature"
      ? await provenOr(this.tools, outcome, conversation)
      : outcome;
  }

  // Whether the step passed in the job the factory closed on, and this job
  // has built nothing since (Implement and Refactor committed nothing).
  // Only for its first round: one sent back is checked again.
  private async checkedBefore(step: PlacedStep): Promise<boolean> {
    if (!this.passedBefore.has(step.id) || this.builtFrom === undefined)
      return false;
    return (await this.head()) === this.builtFrom;
  }

  private async head(): Promise<string> {
    return await headOf((await this.tools.at.build()).path);
  }

  private async turn(prompt: string, clashes?: string[]): Promise<Answer> {
    const answer = await this.tools.agent(
      prompt,
      { ...this.conversation },
      clashes,
    );
    this.conversation.resume = true;
    return answer;
  }

  private async take(): Promise<Outcome> {
    if (await this.tools.byHand()) return { kind: "left" };
    await this.waitForRoom();
    if (this.tools.card.stage === "doing") return passed();
    const { call } = this;
    const ends = await beforeTaking({ ...this.tools, call });
    if (ends) return ends;
    const left = await startCard({ ...this.tools, call });
    return left ? { kind: "left", why: left } : passed();
  }

  // The card waits (in To do, when it is not taken yet) while the disk has
  // too little room for its copy and packages.
  private async waitForRoom(): Promise<void> {
    const free = await this.tools.room?.();
    if (free === null || free === undefined) return;
    throw diskFullPause(
      free,
      this.tools.now?.() ?? new Date(),
      this.tools.card.thread,
    );
  }

  // The newest main merged in; files that clash go to the fixer. The
  // copy's packages follow main's lock file, so the agent never works on
  // an old install (an old Kobble, say) after main moved on.
  private async sync(): Promise<Outcome> {
    const copy = await this.tools.at.build();
    await copy.prepareSharedBranch(branchOf(this.tools.card.number));
    const elsewhere = await this.tools.codeHost.originProblem(copy.path);
    if (elsewhere) return { kind: "stop", text: elsewhere, note: "blocked" };
    const clashes = await copy.bringInMain();
    if (clashes.length === 0) return await this.ready(copy.path);
    this.tools.onActivity(`Bringing main in: ${clashes.join(", ")} clash`);
    return { kind: "fail", report: clashes.join("\n") };
  }

  // On the newest main, before any work: an earlier Kobble's upgrade card
  // main has already is done; otherwise the packages follow main's lock
  // file (install.ts) and the products' prepare commands run (shared-builds.ts).
  private async ready(copy: string): Promise<Outcome> {
    const { card, cards, say } = this.tools;
    const done = upgradeDoneAlready(card.title, copy);
    if (done !== null) {
      await say(done, "nothing-to-change");
      await cards.move(card.number, "done");
      return { kind: "left", why: done };
    }
    const installed = await readyCopy(copy, this.tools);
    if (installed.ok) return passed();
    return {
      kind: "stop",
      text: `Installing the packages of the newest main failed:\n\n${installProblem(installed.output)}`,
      note: "failed",
    };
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

  // A few sessions in a row while it is not finished; what it says when it
  // is becomes the pull request's description.
  private async implement(input: StepInput): Promise<Outcome> {
    const { card } = this.tools;
    const continued =
      card.stage === "doing" ||
      card.thread.some((m) => readNote(m.body) === "started");
    let sessions = 0;
    const { answer, gaveUp } = await runSessions(continued, {
      session: (earlier) => {
        sessions += 1;
        if (sessions > 1) this.tools.onSession?.(sessions, CONTINUE_SESSIONS);
        return this.turn(
          buildPrompt(card, earlier, this.tools.at.name, input.report),
        );
      },
      head: async () => headOf((await this.tools.at.build()).path),
      progress: (n, of, text) =>
        this.tools.say(
          `Session ${String(n)} of ${String(of)} done:\n\n${text}`,
          "progress",
        ),
    });
    if (gaveUp !== null)
      return { kind: "stop", text: gaveUp.text, note: gaveUp.note };
    if (answer.status === ALREADY_DONE) {
      const ended = await doneAlready(this.tools, answer.text);
      if (ended) return ended;
      answer.status = "done";
    }
    if (answer.status === "done") this.description = answer.text;
    return outcomeOf(answer);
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
    const outcome = outcomeOf(
      await this.turn(stepPrompt(this.tools.card, step, null)),
    );
    if (outcome.kind === "pass")
      await keepKnowledge(
        this.tools.card,
        this.tools.at,
        this.tools.codeHost.baseBranch,
        (prompt) => this.turn(prompt),
      );
    return outcome;
  }

  // On the newest main, the checks, then the push through the git hooks.
  private async checks(): Promise<Outcome> {
    const { card, at, codeHost, onActivity } = this.tools;
    const copy = await at.build();
    const clashed = await onNewestMain(
      copy,
      (prompt) => this.turn(prompt),
      card,
      onActivity,
    );
    if (clashed)
      return { kind: "stop", text: clashed.blocked, note: "blocked" };
    const checked = await checkOnce({
      copy: copy.path,
      available: this.tools.available,
      base: await codeHost.baseBranch(),
      card: card.number,
      cards: this.tools.cards,
      ...(this.tools.shell ? { shell: this.tools.shell } : {}),
      onActivity,
      publish: () => publishBranch(copy.path, card),
      ...(this.earlier ? { earlier: this.earlier } : {}),
    });
    this.earlier =
      !checked.passed && checked.failed && checked.head
        ? { failed: checked.failed, head: checked.head }
        : undefined;
    return checked.passed ? passed() : { kind: "fail", report: checked.report };
  }

  // The pull request opened (hand-over.ts). GitHub not answering (or its
  // hourly limit) pauses the card; what was built and checked is kept, and
  // the next job only opens it.
  private async pullRequest(): Promise<void> {
    try {
      this.reverted = await handOver(this.tools, this.description, {
        call: this.call,
        open: this.openCall,
      });
    } catch (error) {
      if (pauseOf(error, new Date()) instanceof Paused)
        this.tools.onlyPullRequestLeft?.({
          head: await this.head(),
          description: this.description,
        });
      throw error;
    }
  }
}
