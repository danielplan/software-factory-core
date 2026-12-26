// One merge job (merge-queue.ts): the card's merge line, walked with the
// steps of a build (build-line.ts), so there is no second way to settle, test
// or merge. The card stays where it is and says on it how it ended: merged,
// brought up to date (Resolve), stopped by the owner, or one question.

import type { MergePhase } from "../../../api-merging.ts";
import { branchOf } from "../../../cards/cards.ts";
import { cardCopyName } from "./card-folders.ts";
import { BuildLine } from "./build-line.ts";
import { BuildRun, readRuns, recordedOf } from "./build-runs.ts";
import type { BoardCard } from "./decide.ts";
import { FACTORY_LINE } from "./factory-line.ts";
import { Held, type Holds } from "./holds.ts";
import { claimAll, cardClaim } from "./job-claims.ts";
import type { JobsOptions } from "./jobs-options.ts";
import type { LineTools } from "./line-tools.ts";
import { mergeLine } from "./merge-line.ts";
import { pushed, settling } from "./merge-settle.ts";
import { mergeTools, short } from "./merge-tools.ts";
import type { MergeJob, MergeRun, Ran } from "./merge-queue.ts";
import { type Owned, TakenOver } from "./owned.ts";
import { markComment, type Note, readAsk } from "./protocol.ts";
import type { StatusKeeper } from "./status-keeper.ts";
import { waitedOn } from "./stopped-step.ts";
import { waitForRoom } from "./disk-pause.ts";
import { lookingAt, withTools } from "./tools-pause.ts";
import { type Pause, Paused, pauseOf } from "./usage-limit.ts";
import { type RunStep, type Walked, walkLine } from "./walk.ts";

// What the jobs give a merge job (jobs.ts).
export type MergeParts = {
  options: JobsOptions;
  holds: Holds;
  status: StatusKeeper;
  owned: Owned;
  now: () => Date;
  agent: (
    card: BoardCard,
    at: LineTools["at"],
    onActivity: (line: string) => void,
  ) => LineTools["agent"];
  inMergeTurn: LineTools["inMergeTurn"];
};

export type MergeWatch = MergeRun & {
  // In a group, `only` names the card the line is about.
  onActivity: (line: string, only?: number) => void;
  onPause: (pause: Pause) => void;
};

// The claim on the card where the code lives is told anew, so another
// computer never takes it for one left behind while the job runs.
const CLAIM_EVERY_MS = 5 * 60_000;

const PHASES: Record<string, MergePhase> = {
  sync: "main",
  "resolve-conflicts": "settling",
  checks: "tests",
  "fix-checks": "fixing",
};

export async function runMerge(
  parts: MergeParts,
  job: MergeJob,
  card: BoardCard,
  on: MergeWatch,
): Promise<Ran> {
  const { options, owned, holds, status } = parts;
  const { number } = card;
  const claim = options.claims
    ? await claimAll(
        options.claims,
        [cardClaim(number)],
        () => {
          on.onActivity(`Waiting for another job on #${String(number)}`);
        },
        options.claimPollMs,
      )
    : null;
  let renew: NodeJS.Timeout | undefined;
  try {
    // A job stopped before it began has nothing to do for a card in Review.
    if (on.stopped() && card.stage !== "doing") return {};
    await owned.take(number, false);
    renew = setInterval(() => {
      void owned.take(number, false).catch(() => undefined);
    }, CLAIM_EVERY_MS);
    renew.unref();
    holds.begin(number);
    status.begin(number);
    try {
      return { resolved: await walk(parts, job, card, on) };
    } finally {
      await owned.save(number, on.onActivity);
      holds.end(number);
      status.end(number);
    }
  } catch (error) {
    return await gotStuck(parts, card, on, pauseOf(error, parts.now()));
  } finally {
    if (renew) clearInterval(renew);
    claim?.release();
  }
}

// Another computer has the card (then it is theirs, wherever it is on the
// board), a limit to wait out, or an error.
async function gotStuck(
  { options }: MergeParts,
  card: BoardCard,
  on: MergeWatch,
  error: unknown,
): Promise<Ran> {
  if (error instanceof TakenOver) {
    on.onActivity(error.message);
    return {};
  }
  if (error instanceof Paused) {
    await waitedOn(options.cards, card.number, error, {
      onActivity: on.onActivity,
      onPause: on.onPause,
    });
    return { retryAt: error.until };
  }
  const why = error instanceof Error ? error.message : String(error);
  // Never left in In progress, where the builder would take it up again.
  if (card.stage === "doing") await options.cards.move(card.number, "review");
  await options.cards.comment(
    card.number,
    markComment(
      `Nothing was merged: the merge stopped on an error: ${why}`,
      "failed",
    ),
  );
  return {};
}

// Whether a Resolve got through.
async function walk(
  parts: MergeParts,
  job: MergeJob,
  card: BoardCard,
  on: MergeWatch,
): Promise<boolean> {
  const { options, now } = parts;
  const { number } = card;
  const at = {
    name: cardCopyName(number),
    build: () => options.copies.build(number),
  };
  const { record, ...before } = cardRun(parts, number, at.name);
  const changed: string[] = [];
  const tools = mergeTools(parts, job, card, on, {
    at,
    ...before,
    changed,
    record,
  });
  const line = new BuildLine(tools);
  const whole = mergeLine(
    options.flow?.(card.labels) ?? FACTORY_LINE,
    job.merge,
  );
  // Before a group is tested, only a clash with main is settled.
  const flow = job.settle ? settling(whole) : whole;
  try {
    if (!(await stillOpen(parts, number))) {
      await inReview(card, line, "the merge has nothing to merge");
      return false;
    }
    if (on.stopped()) throw new Held("Merge");
    await waitForRoom(options.room ? { room: options.room, now } : {});
    const walked = await walkLine(
      flow,
      stepRunner(parts, card, on, line, record),
    );
    return await ended({ parts, job, card, line, changed, at }, walked);
  } catch (error) {
    if (error instanceof Held) await stopped(parts, card, line, record);
    else if (!(error instanceof TakenOver) && !(error instanceof Paused)) {
      // gotStuck says why, and moves the card if this cannot.
      await inReview(card, line, "the merge stopped on an error").catch(
        () => undefined,
      );
      throw error;
    } else throw error;
    return false;
  } finally {
    record?.finish();
  }
}

async function stopped(
  parts: MergeParts,
  card: BoardCard,
  line: BuildLine,
  record: BuildRun | null,
): Promise<void> {
  record?.end("stopped", "Stopped by the owner.", "owner-paused");
  await inReview(card, line, "you stopped the merge");
  await say(
    parts,
    card.number,
    "Stopped, as you asked: nothing was merged. What was settled so far is kept; **Merge** carries on from there.",
    "held",
  );
}

// The job's run, and what the card's runs before it left.
function cardRun({ options, now }: MergeParts, number: number, worker: string) {
  const runs = options.runs ? readRuns(options.runs) : [];
  const last = runs.findLast((one) => one.card === number);
  return {
    record: options.runs
      ? new BuildRun(options.runs, number, now, worker, "merge")
      : null,
    kept: { ...last?.kept, again: undefined },
  };
}

// Whether there is still something to merge: not merged already (before a
// restart, say) nor closed meanwhile.
async function stillOpen(parts: MergeParts, number: number): Promise<boolean> {
  const { options } = parts;
  const pr = await options.codeHost.find(branchOf(number));
  if (pr?.state === "OPEN") return true;
  if (pr?.state === "MERGED") await options.cards.move(number, "done");
  else
    await say(
      parts,
      number,
      "Nothing was merged: the card has no open pull request.",
      "failed",
    );
  return false;
}

// One step of the walk: stopped here when asked, kept in the card's run.
function stepRunner(
  parts: MergeParts,
  card: BoardCard,
  on: MergeWatch,
  line: BuildLine,
  record: BuildRun | null,
): RunStep {
  const { options, holds, status, now } = parts;
  return async (step, input) => {
    if (on.stopped()) throw new Held(step.name);
    holds.step(card.number, step.name);
    status.step(card.number, step.name);
    const phase = PHASES[step.id];
    if (phase) on.phase(phase, filesIn(step.id, input.report));
    record?.begin(step.id);
    const run = withTools(
      lookingAt(options, card, now),
      (s, i: Parameters<typeof line.run>[1]) => line.run(s, i),
    );
    const outcome = await run(step, input);
    record?.end(...recordedOf(outcome));
    return outcome;
  };
}

const filesIn = (step: string, report: string | null) =>
  step === "resolve-conflicts" ? report?.split("\n").length : undefined;

type Walk = {
  parts: MergeParts;
  job: MergeJob;
  card: BoardCard;
  line: BuildLine;
  changed: string[];
  at: LineTools["at"];
};

async function ended(
  { parts, job, card, line, changed, at }: Walk,
  walked: Walked,
): Promise<boolean> {
  const { number } = card;
  if (walked.kind === "end" || walked.kind === "left") return false;
  if (walked.kind === "done" && job.settle)
    return await pushed(at, card, async (refused) => {
      await inReview(card, line, "the settled branch could not be pushed");
      await say(parts, number, `Nothing was merged. ${refused}`, "failed");
    });
  if (walked.kind === "done") {
    if (job.merge) return false;
    await inReview(card, line, "main was brought in");
    const words = ["Brought in the newest main; all tests pass on it."];
    await say(
      parts,
      number,
      [...words, short(changed)].filter(Boolean).join(" "),
      "caught-up",
    );
    return true;
  }
  // The merge step's rounds ran out: main moved every time.
  const { fail } = walked.kind === "failed" ? walked.step : {};
  if (walked.kind === "failed" && fail && "then" in fail && fail.then) {
    await line.leaveInReview(
      `${walked.report} It happened ${String(fail.rounds + 1)} times`,
    );
    return false;
  }
  await inReview(card, line, "the merge stopped on a question");
  await say(parts, number, question(walked), "blocked");
  return false;
}

// The one question a merge that did not get through asks.
function question(walked: Exclude<Walked, { kind: "done" | "end" | "left" }>) {
  if (walked.kind === "stop") {
    const then = readAsk(walked.text)
      ? "\n\nAnswer here, then press **Merge** again."
      : "";
    return `Nothing was merged. ${walked.text}${then}`;
  }
  return `Nothing was merged: the tests are still red after one round of fixing. How should they be fixed? Say it on the card, then press **Merge** again, or ask for a change.\n\n${walked.report}`;
}

// A card that merges by itself at the end of its build is still in In
// progress: it goes to Review, as it would have, before it is said why.
async function inReview(
  card: BoardCard,
  line: BuildLine,
  why: string,
): Promise<void> {
  if (card.stage === "doing") await line.leaveInReview(why);
}

async function say(
  { options }: MergeParts,
  number: number,
  text: string,
  note: Note,
): Promise<void> {
  await options.cards.comment(number, markComment(text, note));
}
