// What was not proven for a card, from what the agents reported: the feature
// check's result (check-result.ts: each promise of the card with a verdict,
// the builder's `not_proven` lines among them), or, without a check, those
// lines. They ride on the card's review-ready note (protocol.ts), so Review
// shows them and Merge asks first; the note is read back in not-seen.ts.

import { basename } from "node:path";

import type { CheckedPromise, CheckResult } from "./check-result.ts";
import type { Proof, ProofPromise } from "./protocol.ts";
import type { Outcome } from "./walk.ts";

// How the line for a promise the owner said needs no proof begins.
export const OWNER_WAIVED = "The owner said no proof is needed";

function promiseOf(
  one: CheckedPromise,
  link: (file: string) => string,
): ProofPromise {
  // What the check made up around the change, named beside the verdict.
  const mocked = one.mocked ? `Mocked: ${one.mocked}` : "";
  return {
    promise: one.promise,
    verdict: one.verdict,
    why: [one.why ?? "", mocked].filter(Boolean).join(" "),
    short: one.look_at ?? "",
    tryIt: one.try_it ?? "",
    ...(one.should_see ? { see: one.should_see } : {}),
    screenshots: (one.screenshots ?? []).map((path) => ({
      name: basename(path).replace(/\.\w+$/, ""),
      url: link(path),
    })),
  };
}

// The check's proof list as Review shows it; null when it has no promises.
export function proofOf(
  check: CheckResult | null,
  link: (file: string) => string = (file) => file,
): Proof | null {
  if (!check || check.promises.length === 0) return null;
  return { promises: check.promises.map((one) => promiseOf(one, link)) };
}

// What a not-proven promise is about: its short words, else the promise,
// without a closing mark ("Picks twice." and "why" read "Picks twice: why").
export function whatOf(one: ProofPromise): string {
  return (one.short || one.promise).trim().replace(/[.:;!?]$/, "");
}

// The same with why, when it says, as one line.
function promiseLine(one: ProofPromise): string {
  return one.why ? `${whatOf(one)}: ${one.why}` : whatOf(one);
}

const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();

// A bug whose cause was not shown to be corrected: open, whatever else is.
function causeLines(check: CheckResult): string[] {
  const cause = check.cause;
  if (!cause || cause.verdict === "corrected") return [];
  const what =
    cause.verdict === "covered-up"
      ? "The cause is only covered up"
      : "Whether the cause was corrected could not be told";
  return [`${what}: ${oneLine(cause.why ?? "no reason given")}`];
}

// What the check leaves not proven: its promises, or, when no promise says
// it, the owner's word that no proof is needed or why the check was limited
// (neither ever counts as proven).
function promiseLines(check: CheckResult): string[] {
  const lines = (proofOf(check)?.promises ?? [])
    .filter((one) => one.verdict === "not-proven")
    .map(promiseLine);
  if (lines.length > 0) return [...new Set(lines)];
  if (check.waived) return [`${OWNER_WAIVED}: ${oneLine(check.waived)}`];
  return check.limited ? [oneLine(check.limited)] : [];
}

function checkLines(check: CheckResult): string[] {
  return [...causeLines(check), ...promiseLines(check)];
}

// What was not proven, in one line each. With a feature check, only its
// promises decide (the builder's doubts are among them); without one, the
// builder's doubts are what is open.
export function notProvenFor(
  check: CheckResult | null,
  doubts: readonly string[],
): string[] {
  return check ? checkLines(check) : [...new Set(doubts)];
}

// A feature check ends "done" only when every promise of the card was
// proven: one that is not stops the card, unless what is left is the owner's
// to decide in Review: the check was limited (the copy cannot show it), they
// said no proof is needed, or the builder could not fix the fault ("broken",
// review-answer.ts). null: let it pass.
export function provenOrStop(check: CheckResult): Outcome | null {
  if (check.limited || check.waived || check.next_step?.answer === "broken")
    return null;
  // A cause not corrected is the owner's to judge in Review.
  if (causeLines(check).length > 0) return null;
  const lines = promiseLines(check);
  if (lines.length === 0) return null;
  const what = lines.length === 1 ? "something" : "things";
  const list = lines.map((line) => `- ${line}`).join("\n");
  return {
    kind: "stop",
    text: `The feature check ended, but it leaves ${what} not proven:\n\n${list}\n\nThe check remains open until the missing proof is gathered.`,
    note: "failed",
    reason: "proof",
  };
}
