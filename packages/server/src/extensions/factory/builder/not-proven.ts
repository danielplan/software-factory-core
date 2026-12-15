// What was not proven for a card, read from what the agents wrote: the
// feature check's Result in the run file (its proof list: one block for each
// promise of the card, each with a verdict, and a "Not proven" section) and
// the builder's pull request description (a "Not proven" section for what it
// did not test and that touches a promise). The lines ride on the card's
// review-ready note (protocol.ts), so Review shows them and Merge asks first.

import type { Card } from "../../../cards/cards.ts";
import type { Message } from "../../../code-host.ts";
import type { BoardCard } from "./decide.ts";
import { limitedCheckOf } from "./limited-check.ts";
import {
  notProvenOf,
  proofOfNote,
  readNote,
  type Proof,
  type ProofPromise,
} from "./protocol.ts";
import { runTexts, sectionAfter } from "./run-sections.ts";
import type { Outcome } from "./walk.ts";

const NOT_PROVEN = /^#{2,4}\s+Not proven\s*$/im;
const NOT_CHECKED = /^#{2,4}\s+Not checked\s*$/im;
const PROOF = /^#{2,4}\s+Proof\s*$/im;
const NOTHING = /^(?:none|nothing|n\/a)\.?$/i;
const BULLET = /^(?:[-*]|\d+[.)])\s(.*)$/;
const PROMISE = /\*\*Promise:?\*?\*?:?\s*/i;
const PICTURE = /!\[([^\]]*)\]\(([^)\s]+)\)/g;

export const NO_WORDS = "It does not say what was not proven.";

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

// One block of the proof list: the text from a "Promise" line to the next.
function promiseOf(
  block: string,
  link: (file: string) => string,
): ProofPromise {
  const lines = block.split("\n");
  const first = lines[0]?.trim() ?? "";
  const verdictLine = lines.find((line) => /\*\*Verdict:?\*?\*?/i.test(line));
  const said = (verdictLine ?? "")
    .replace(/^.*?\*\*Verdict:?\*?\*?:?\s*/i, "")
    .replace(/[*_]/g, "")
    .trim();
  const proven = /^proven\b/i.test(said);
  const why = said.replace(/^(?:not proven|proven)\b[\s:.,—–-]*/i, "").trim();
  const screenshots = [...block.matchAll(PICTURE)].flatMap((found) => {
    const [, name = "", file] = found;
    if (file === undefined) return [];
    return [{ name, url: /^https?:/i.test(file) ? file : link(file) }];
  });
  return {
    promise: first
      .replace(/\*\*/g, "")
      .replace(/^[-*\s]+/, "")
      .trim(),
    verdict: proven ? "proven" : "not-proven",
    why,
    screenshots,
  };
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
    const parts = section.split(new RegExp(PROMISE.source, "i")).slice(1);
    if (parts.length === 0) continue;
    return { promises: parts.map((part) => promiseOf(part, link)) };
  }
  return null;
}

// The promises of a proof list whose verdict is not "Proven", a line each
// (the promise, and why when it says).
export function notProvenInProof(proof: Proof | null): string[] {
  return (proof?.promises ?? [])
    .filter((one) => one.verdict === "not-proven")
    .map((one) => {
      // "Picks twice." and "why" read "Picks twice: why", not "twice.: why".
      const promise = one.promise.trim().replace(/[.:;!?]$/, "");
      return one.why ? `${promise}: ${one.why}` : one.promise;
    });
}

// What was not proven, in one line each: the promises whose verdict says so,
// then what the check's Result lists under "Not proven" or "Not checked" and
// the builder's description under "Not proven", without repeats.
export function notProvenFor(
  copy: string,
  card: number,
  description: string,
  proof: Proof | null = proofFor(copy, card),
): string[] {
  const lines = notProvenInProof(proof);
  const runs = runTexts(copy, card);
  for (const text of [...runs, description])
    lines.push(...(sectionLines(text) ?? []));
  // What the check's Result lists as not checked is read the same way: it is
  // what #571's report hid its main promise under.
  for (const text of runs) {
    const section = sectionAfter(text, NOT_CHECKED);
    if (section !== null) lines.push(...linesOfSection(section));
  }
  return [...new Set(lines)];
}

// The last review-ready note's own marks: what it says was not proven, and
// the proof list it carries.
function lastReviewReady(
  thread: readonly Pick<Message, "body">[],
): Pick<Message, "body"> | undefined {
  return thread.findLast((m) => readNote(m.body) === "review-ready");
}

export function notProvenIn(
  thread: readonly Pick<Message, "body">[],
): string[] {
  const found = lastReviewReady(thread);
  return found ? notProvenOf(found.body) : [];
}

export function proofIn(
  thread: readonly Pick<Message, "body">[],
): Proof | null {
  const found = lastReviewReady(thread);
  return found ? proofOfNote(found.body) : null;
}

// The numbers of the cards in Review whose last note says something was not
// proven.
export function unprovenCards(
  board: readonly {
    number: number;
    stage: string | null;
    thread: readonly Pick<Message, "body">[];
  }[],
): Set<number> {
  return new Set(
    board
      .filter(
        (card) =>
          card.stage === "review" && notProvenIn(card.thread).length > 0,
      )
      .map((card) => card.number),
  );
}

// The same for the listed cards, reading only those in Review: while the
// builder is off the board is not worked, but Review still shows the mark.
export async function unprovenIn(
  listed: Card[],
  read: (cards: Card[]) => Promise<BoardCard[]>,
): Promise<Set<number>> {
  const review = listed.filter((card) => card.stage === "review");
  return unprovenCards(await read(review));
}

// A feature check ends "done" only when every promise of the card was
// proven: the card stops, whatever its last line said, when its Result has no
// Proof, when its proof list says a promise is not proven, or when it lists
// something as not checked (the check-feature skill). A limited check (it
// needs an account or a live AI service the copy lacks) is excused the last
// two: its untried promises are the owner's to try in Review. null: let it
// pass.
export function provenOrStop(copy: string, card: number): Outcome | null {
  const proof = proofFor(copy, card);
  if (proof === null)
    return stopped(
      "its Result has no Proof (a `### Proof` with a block for each promise of the card), so nothing says what was seen",
    );
  if (limitedCheckOf(copy, card) !== null) return null;
  const lines = notProvenFor(copy, card, "", proof);
  if (lines.length === 0) return null;
  const what = lines.length === 1 ? "something" : "things";
  const list = lines.map((line) => `- ${line}`).join("\n");
  return stopped(
    `its Result leaves ${what} not proven or not checked:\n\n${list}`,
  );
}

function stopped(why: string): Outcome {
  return {
    kind: "stop",
    text: `The feature check said it passed, but ${why.replace(/\.$/, "")}.\n\nThe card waits for you: say what to do, or try it by hand.`,
    note: "blocked",
  };
}
