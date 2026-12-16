// Before Implement: has a card merged on main since this one was made
// already fixed what it is about? The plain look (this file) reads main's
// history for pull requests made after the card; only when there are some
// does the build line ask the agent to look at them (`check-main` step).
// Pull requests and issues are numbered in one order, so a pull request
// numbered above the card's was made after it.

import { run } from "@software-factory/core";

import type { PlacedStep } from "@software-factory/core";

import type { CodeHost, Message } from "../../../code-host.ts";
import type { BoardCard } from "./decide.ts";
import { mainCheckPrompt } from "./prompts.ts";
import { readNote } from "./protocol.ts";
import { type Outcome, outcomeOf } from "./walk.ts";

export type MergedLater = {
  hash: string;
  pullRequest: number;
  // The card its branch was made for (`factory/issue-N`), when it was one.
  card: number | null;
  title: string;
};

// The newest ones are looked at: older ones were on main long before most
// cards were taken.
const NEWEST = 30;
const FIELD = "\x1f";
const RECORD = "\x1e";

// Main's first-parent history as `git log` prints it with the format
// `%H<US>%s<US>%b<RS>`: the pull requests numbered above `card`.
export function mergedSinceOf(log: string, card: number): MergedLater[] {
  const found: MergedLater[] = [];
  for (const record of log.split(RECORD)) {
    const [hash, subject, body] = record.trim().split(FIELD);
    if (!hash || !subject) continue;
    const merged = fromMerge(subject, body ?? "") ?? fromSquash(subject);
    if (!merged || merged.pullRequest <= card || merged.card === card) continue;
    found.push({ hash, ...merged });
    if (found.length === NEWEST) break;
  }
  return found;
}

// "Merge pull request #12 from owner/factory/issue-9", the pull request's
// title as the body.
function fromMerge(subject: string, body: string) {
  const made = /^Merge pull request #(\d+) from (\S+)$/.exec(subject);
  if (!made?.[1] || !made[2]) return null;
  const branch = made[2].slice(made[2].indexOf("/") + 1);
  const card = /^factory\/issue-(\d+)$/.exec(branch)?.[1];
  const title = body.trim().split("\n")[0] ?? "";
  return {
    pullRequest: Number(made[1]),
    card: card ? Number(card) : null,
    title: title || branch,
  };
}

// "The title (#12)", a squash merge.
function fromSquash(subject: string) {
  const at = subject.lastIndexOf("(#");
  const number = subject.endsWith(")") ? subject.slice(at + 2, -1) : "";
  if (at < 1 || !/^\d+$/.test(number)) return null;
  return {
    pullRequest: Number(number),
    card: null,
    title: subject.slice(0, at).trim(),
  };
}

// What was merged on the newest main (the copy has just brought it in)
// after the card was made, newest first.
export async function mergedSince(
  copy: string,
  base: string,
  card: number,
): Promise<MergedLater[]> {
  const log = await run("git", [
    "-C",
    copy,
    "log",
    "--first-parent",
    "-n",
    "300",
    `--format=%H${FIELD}%s${FIELD}%b${RECORD}`,
    `origin/${base}`,
  ]);
  return mergedSinceOf(log, card);
}

// A card taken before (started, or sent back to To do after it) goes
// straight to Implement: the look is for the first start only. The take
// step writes "started" after the card was read, so this thread holds only
// what came before.
function startedBefore(card: {
  stage: BoardCard["stage"];
  thread: Pick<Message, "body">[];
}): boolean {
  return (
    card.stage === "doing" ||
    card.thread.some((m) => readNote(m.body) === "started")
  );
}

// What the card says on stopping: the agent's words (they name the card
// that fixed it), and what the owner can do.
function fixedText(card: number, said: string): string {
  return `${said.trim()}\n\nThe builder looked at what was merged on the newest main since this card was made, and built nothing. If #${String(card)} still has the problem, say how in a comment and move it to **To do**; if that card covers it, close this one.`;
}

// What the line needs of the card and the copy for this step.
type Looking = {
  card: BoardCard;
  at: { build: () => Promise<{ path: string }> };
  codeHost: Pick<CodeHost, "baseBranch">;
  onActivity: (line: string) => void;
};

// The step: a card on its first start, with something merged on main since
// it was made, gets one short agent look; a match sends the card back to the
// team, naming the card that fixed it (the same stop as a card merged into
// another); anything else goes on to Implement.
export async function lookAtMain(
  tools: Looking,
  step: PlacedStep,
  ask: (prompt: string) => Promise<{ status: string; text: string }>,
): Promise<Outcome> {
  const { card } = tools;
  if (startedBefore(card)) return { kind: "pass" };
  const copy = (await tools.at.build()).path;
  const base = await tools.codeHost.baseBranch();
  const merged = await mergedSince(copy, base, card.number);
  if (merged.length === 0) return { kind: "pass" };
  tools.onActivity(
    `${String(merged.length)} merged on main since this card was made`,
  );
  const answer = await ask(mainCheckPrompt(card, merged, step));
  if (answer.status === "already-fixed")
    return {
      kind: "stop",
      text: fixedText(card.number, answer.text),
      note: "blocked",
    };
  return outcomeOf(answer);
}
