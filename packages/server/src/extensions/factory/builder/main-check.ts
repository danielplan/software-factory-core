// Before Implement: has a card merged on main since this one was made
// already fixed what it is about? The plain look (this file) reads main's
// history for pull requests made after the card; only when there are some
// does the build line ask the agent to look at them (`check-main` step).
// Pull requests and issues are numbered in one order, so a pull request
// numbered above the card's was made after it. A card taken again (sent back
// to To do) is looked at once more, older pull requests merged since it was
// first taken included.

import { type PlacedStep, run } from "@software-factory/core";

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
// `%H<US>%s<US>%b<US>%cI<RS>`: the pull requests numbered above `card`, and
// every one merged after `since` (when the card was first taken).
export function mergedSinceOf(
  log: string,
  card: number,
  since: Date | null = null,
): MergedLater[] {
  const found: MergedLater[] = [];
  for (const record of log.split(RECORD)) {
    const [hash, subject, body, at] = record.trim().split(FIELD);
    if (!hash || !subject) continue;
    const merged = fromMerge(subject, body ?? "") ?? fromSquash(subject);
    if (!merged || !mayCover(merged, card, since, at)) continue;
    found.push({ hash, ...merged });
    if (found.length === NEWEST) break;
  }
  return found;
}

// Another card's pull request, made after the card or merged after `since`.
function mayCover(
  merged: { pullRequest: number; card: number | null },
  card: number,
  since: Date | null,
  at = "",
): boolean {
  if (merged.card === card) return false;
  return merged.pullRequest > card || (since !== null && new Date(at) > since);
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
// after the card was made (or first taken), newest first.
export async function mergedSince(
  copy: string,
  base: string,
  card: number,
  since: Date | null = null,
): Promise<MergedLater[]> {
  const log = await run("git", [
    "-C",
    copy,
    "log",
    "--first-parent",
    "-n",
    "300",
    `--format=%H${FIELD}%s${FIELD}%b${FIELD}%cI${RECORD}`,
    `origin/${base}`,
  ]);
  return mergedSinceOf(log, card, since);
}

// When the card was first taken; none when it never was. The take step
// writes "started" after the card was read, so this thread holds only what
// came before.
function firstTaken(card: {
  thread: Pick<Message, "body" | "at">[];
}): Date | null {
  const start = card.thread.find((m) => readNote(m.body) === "started");
  return start ? new Date(start.at) : null;
}

// What the card says on stopping: the agent's words (they name the card
// that fixed it), and what the owner can do.
function fixedText(card: number, said: string): string {
  return `${said.trim()}\n\nThe builder looked at what was merged on the newest main since this card was made or first taken, and built nothing. If #${String(card)} still has the problem, say how in a comment and move it to **To do**; if that card covers it, close this one.`;
}

// What the line needs of the card and the copy for this step.
type Looking = {
  card: BoardCard;
  at: { build: () => Promise<{ path: string }> };
  codeHost: Pick<CodeHost, "baseBranch">;
  onActivity: (line: string) => void;
};

// The step: a card taken from To do, with something merged on main since it
// was made (or taken before), gets one short agent look; an interrupted
// build (in progress) goes straight to Implement. A match sends the card back to the
// team, naming the card that fixed it (the same stop as a card merged into
// another); anything else goes on to Implement.
export async function lookAtMain(
  tools: Looking,
  step: PlacedStep,
  ask: (prompt: string) => Promise<{ status: string; text: string }>,
): Promise<Outcome> {
  const { card } = tools;
  if (card.stage === "doing") return { kind: "pass" };
  const copy = (await tools.at.build()).path;
  const base = await tools.codeHost.baseBranch();
  const merged = await mergedSince(copy, base, card.number, firstTaken(card));
  if (merged.length === 0) return { kind: "pass" };
  tools.onActivity(
    `${String(merged.length)} merged on main that may cover this card`,
  );
  const answer = await ask(mainCheckPrompt(card, merged, step));
  if (answer.status === "already-fixed")
    return {
      kind: "stop",
      text: fixedText(card.number, answer.text),
      note: "question",
    };
  return outcomeOf(answer);
}
