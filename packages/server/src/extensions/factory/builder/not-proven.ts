// What was not proven for a card, read from what the agents wrote: the
// feature check's Result in the run file (its proof list: one block for each
// promise of the card, each with a verdict, and a "Not proven" section) and
// the builder's pull request description (a "Not proven" section for what it
// did not test and that touches a promise). The lines ride on the card's
// review-ready note (protocol.ts), so Review shows them and Merge asks first.
// With the check's Proof, only it decides the mark (the builder's doubts are
// given to the check to settle, in its prompt); a card with no feature check
// keeps the builder's list. The note is read back in not-seen.ts.

import { limitedCheckOf } from "./limited-check.ts";
import type { Proof, ProofPromise } from "./protocol.ts";
import { answerFor } from "./review-answer.ts";
import {
  bulletText,
  NUMBERED,
  runTexts,
  sectionAfter,
  SUB_BULLET,
} from "./run-sections.ts";
import type { Outcome } from "./walk.ts";

const NOT_PROVEN = /^#{2,4}\s+Not proven\s*$/im;
const NOT_CHECKED = /^#{2,4}\s+Not checked\s*$/im;
const PROOF = /^#{2,4}\s+Proof\s*$/im;
const NOTHING = /^(?:none|nothing|n\/a)\.?$/i;
const BULLET = /^(?:[-*]|\d+[.)])\s(.*)$/;
const PROMISE = /\*\*Promise:?\*?\*?:?\s*/i;
const VERDICT = /\*\*Verdict:?\*?\*?/i;
const WAIVED = /^#{2,4}\s+Proof waived by the owner\s*$/im;
const PICTURE = /!\[([^\]]*)\]\(([^)\s]+)\)/g;

export const NO_WORDS = "It does not say what was not proven.";
// How the line for a promise the owner said needs no proof begins.
export const OWNER_WAIVED = "The owner said no proof is needed";

// The lines a section holds: each item of a list, else the paragraph as one
// line; "None." and the like hold nothing.
export function linesOfSection(section: string): string[] {
  const items: string[] = [];
  const paragraph: string[] = [];
  for (const raw of section.split("\n")) {
    const line = raw.trim();
    if (line === "") continue;
    const bullet = BULLET.exec(line)?.[1];
    const last = items.length - 1;
    if (bullet !== undefined) items.push(bullet.trim());
    else if (last >= 0) items[last] = `${items[last] ?? ""} ${line}`;
    else paragraph.push(line);
  }
  const lines = items.length > 0 ? items : [paragraph.join(" ")];
  return lines.filter((line) => line !== "" && !NOTHING.test(line));
}

// What a Markdown page says under its "Not proven" heading: null without the
// heading, a line saying it names nothing when the heading is empty.
function sectionLines(text: string): string[] | null {
  const section = sectionAfter(text, NOT_PROVEN);
  if (section === null) return null;
  return section === "" ? [NO_WORDS] : linesOfSection(section);
}

// The promise a block opens with: its lines up to the first bullet (the
// Did, the Saw) or the next item, as one line, without its number.
function promiseText(lines: string[]): string {
  const end = lines.findIndex(
    (line, at) => at > 0 && (SUB_BULLET.test(line) || NUMBERED.test(line)),
  );
  const count = end === -1 ? lines.length : end;
  return lines
    .slice(0, count)
    .map((line) => line.trim())
    .filter((line) => line !== "")
    .join(" ")
    .replace(/\*\*/g, "")
    .replace(/^[-*\s]+/, "")
    .replace(NUMBERED, "")
    .trim();
}

const plain = (text: string | null) => (text ?? "").replace(/[*_]/g, "").trim();

// One block of the proof list: the text from a "Promise" line (or a numbered
// item) to the next. Every part is read whole, however many lines it wraps
// over.
function promiseOf(
  block: string,
  link: (file: string) => string,
): ProofPromise {
  const lines = block.split("\n");
  const said = plain(bulletText(lines, "Verdict"));
  const proven = /^proven\b/i.test(said);
  const verdictWhy = said
    .replace(/^(?:not proven|proven)\b[\s:.,—–-]*/i, "")
    .trim();
  // What the check made up around the change, named beside the verdict.
  const mock = bulletText(lines, "Mocked");
  const why = mock ? `${verdictWhy} Mocked: ${mock}`.trim() : verdictWhy;
  const see = plain(bulletText(lines, "Should see"));
  const screenshots = [...block.matchAll(PICTURE)].flatMap((found) => {
    const [, name = "", file] = found;
    if (file === undefined) return [];
    return [{ name, url: /^https?:/i.test(file) ? file : link(file) }];
  });
  return {
    promise: promiseText(lines),
    verdict: proven ? "proven" : "not-proven",
    why,
    short: plain(bulletText(lines, "Look at")),
    tryIt: plain(bulletText(lines, "Try it")),
    ...(see ? { see } : {}),
    screenshots,
  };
}

// The blocks of a Proof section: after each "**Promise:**" label, else each
// item of a numbered list that has a Verdict (a check that left the label
// out wrote the same list).
function blocksOf(section: string): string[] {
  const labelled = section.split(new RegExp(PROMISE.source, "i")).slice(1);
  if (labelled.length > 0) return labelled;
  const items: string[][] = [];
  for (const line of section.split("\n")) {
    if (NUMBERED.test(line)) items.push([line]);
    else items.at(-1)?.push(line);
  }
  return items
    .map((lines) => lines.join("\n"))
    .filter((item) => VERDICT.test(item));
}

// The check's proof list in the run file: its promises with verdicts and
// screenshots; null when the Result has none. A verdict that does not say
// "Proven" counts as not proven.
export function proofFor(
  copy: string,
  card: number,
  link: (file: string) => string = (file) => file,
): Proof | null {
  for (const text of runTexts(copy, card)) {
    const section = sectionAfter(text, PROOF);
    if (section === null) continue;
    const parts = blocksOf(section);
    if (parts.length === 0) continue;
    return { promises: parts.map((part) => promiseOf(part, link)) };
  }
  return null;
}

// Why a Result's proof cannot be read: it has none ("none": no Proof
// heading, or nothing under it), or it has words the factory cannot read
// as promises with verdicts ("unreadable", with what is wrong, said to the
// checker). null when the proof list is read.
export type ProofProblem =
  { kind: "none" } | { kind: "unreadable"; why: string };

export function proofProblemOf(
  copy: string,
  card: number,
): ProofProblem | null {
  if (proofFor(copy, card) !== null) return null;
  const said = runTexts(copy, card).some(
    (text) => (sectionAfter(text, PROOF) ?? "") !== "",
  );
  if (!said) return { kind: "none" };
  return {
    kind: "unreadable",
    why: "under `### Proof` there is no numbered item with a `**Verdict:**` line; each promise is an item of a numbered list (the promise, then its Did, Saw and a `- **Verdict:** Proven …` or `- **Verdict:** Not proven …` line), with no heading between the items",
  };
}

// What the owner said about the proof, as the check wrote it under "Proof
// waived by the owner" (the owner wrote on the card that a proof is not
// needed, for all promises or for some); null when it did not.
export function waivedOf(copy: string, card: number): string | null {
  for (const text of runTexts(copy, card)) {
    const section = sectionAfter(text, WAIVED);
    if (section !== null) return section === "" ? NO_WORDS : section;
  }
  return null;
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

// The promises of a proof list whose verdict is not "Proven", a line each.
export function notProvenInProof(proof: Proof | null): string[] {
  return (proof?.promises ?? [])
    .filter((one) => one.verdict === "not-proven")
    .map(promiseLine);
}

const waivedLine = (waived: string) =>
  `${OWNER_WAIVED}: ${waived.replace(/\s+/g, " ")}`;

// What the check itself wrote under "Not proven": what stands under its last
// "Proof" heading. What stands above it was written before the check, by the
// builder, and the check settled it in its Proof.
function checksOwnNotProven(text: string): string[] {
  const proofs = [...text.matchAll(new RegExp(PROOF.source, "gim"))];
  const at = proofs.at(-1)?.index;
  return at === undefined ? [] : (sectionLines(text.slice(at)) ?? []);
}

function notCheckedLines(runs: string[]): string[] {
  return runs.flatMap((text) => {
    const section = sectionAfter(text, NOT_CHECKED);
    return section === null ? [] : linesOfSection(section);
  });
}

// What a check with a Proof lists as not checked: shown in Review and never
// merged by itself, but no reason to stop the card. Without a Proof these
// lines are part of what was not proven (notProvenFor).
export function notCheckedFor(
  copy: string,
  card: number,
  proof: Proof | null,
): string[] {
  if (proof === null) return [];
  return [...new Set(notCheckedLines(runTexts(copy, card)))];
}

// What the Proof and the owner's word give: the promises whose verdict says
// not proven, and, when no promise says it, that the owner waived the proof,
// said once for the card.
function proofLines(copy: string, card: number, proof: Proof | null): string[] {
  const lines = notProvenInProof(proof);
  const waived = waivedOf(copy, card);
  if (waived !== null && lines.length === 0) lines.push(waivedLine(waived));
  // A check that could only look at part of the card never counts as proven,
  // also when it got to no promise.
  const limited = limitedCheckOf(copy, card);
  if (limited !== null && lines.length === 0)
    lines.push(limited.replace(/\s+/g, " "));
  return lines;
}

// What the run files list as not proven. With a Proof, only what the check
// wrote itself. Without one, every "Not proven" and "Not checked" list (what
// #571's report hid its main promise under).
function listedLines(runs: string[], proof: Proof | null): string[] {
  if (proof !== null) return runs.flatMap(checksOwnNotProven);
  const notProven = runs.flatMap((text) => sectionLines(text) ?? []);
  return [...notProven, ...notCheckedLines(runs)];
}

// Both, a line each, without repeats.
function checkLines(copy: string, card: number, proof: Proof | null): string[] {
  const listed = listedLines(runTexts(copy, card), proof);
  return [...new Set([...proofLines(copy, card, proof), ...listed])];
}

// What the builder wrote under "Not proven" in the pull request's
// description: its doubts, which the check settles (checks' prompt).
export function doubtsIn(description: string): string[] {
  const lines = sectionLines(description) ?? [];
  return lines.filter((line) => line !== NO_WORDS);
}

// What was not proven, in one line each. With the check's Proof it alone
// decides: its not-proven promises (and the owner's word), never the
// builder's doubts, which the check proved or listed as not proven. A card
// with no feature check keeps the builder's list.
export function notProvenFor(
  copy: string,
  card: number,
  description: string,
  proof: Proof | null = proofFor(copy, card),
): string[] {
  if (proof !== null) return [...new Set(proofLines(copy, card, proof))];
  const lines = checkLines(copy, card, proof);
  return [...new Set([...lines, ...(sectionLines(description) ?? [])])];
}

// A feature check ends "done" only when every promise of the card was
// proven: the card stops, whatever its last line said, when its Result has no
// Proof, when its proof list says a promise is not proven, or when it lists
// something under "Not proven" after its Proof (the check-feature skill). A
// list of what was not checked does not stop it (notCheckedFor). A limited
// check (it needs an account or a live AI service the copy lacks) still needs
// its Proof, but what that leaves not proven does not stop it: the owner
// tries it in Review. The same goes for a check whose Result says the owner
// wrote that a proof is not needed ("Proof waived by the owner"), which needs
// no Proof either, and for a Result whose answer for Review is "Something is
// broken": a fault the builder could not fix, which the owner sends back or
// merges anyway. A Proof the factory cannot read is sent back to the checker
// once before it gets here (check-ends.ts), so it stops the card only when
// that did not help. null: let it pass.
export function provenOrStop(copy: string, card: number): Outcome | null {
  const proof = proofFor(copy, card);
  if (proof === null) {
    const problem = proofProblemOf(copy, card);
    if (waivedOf(copy, card) !== null && problem?.kind === "none") return null;
    return stopped(
      problem?.kind === "unreadable"
        ? `its Proof could not be read: ${problem.why}`
        : "its Result has no Proof, so nothing says what was seen: it does not list the promises of the card with a verdict for each (a `### Proof` section, one block per promise with a `**Verdict:**` line)",
    );
  }
  if (leftToTheOwner(copy, card)) return null;
  const lines = checkLines(copy, card, proof);
  if (lines.length === 0) return null;
  const what = lines.length === 1 ? "something" : "things";
  const list = lines.map((line) => `- ${line}`).join("\n");
  return stopped(`its Result leaves ${what} not proven:\n\n${list}`);
}

// The owner decides in Review what the check leaves not proven: they said a
// proof is not needed, the check was limited, or the check found a fault the
// builder could not fix ("Something is broken", review-answer.ts).
function leftToTheOwner(copy: string, card: number): boolean {
  return (
    waivedOf(copy, card) !== null ||
    limitedCheckOf(copy, card) !== null ||
    answerFor(copy, card)?.kind === "broken"
  );
}

function stopped(why: string): Outcome {
  return {
    kind: "stop",
    text: `The feature check said it passed, but ${why.replace(/\.$/, "")}.\n\nThe check remains open until the missing proof is gathered.`,
    note: "failed",
    reason: "proof",
  };
}
