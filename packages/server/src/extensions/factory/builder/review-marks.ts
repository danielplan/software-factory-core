// The hidden marks a review-ready note carries beside its words, so a card in
// Review shows what its feature check found: what was not proven, what was
// not checked, the proof list and the answer (protocol.ts offers them).

import {
  ANSWER_KINDS,
  type AnswerKind,
  type ReviewAnswer,
} from "../../../not-seen-view.ts";
import type { Proof, ProofPromise } from "./proof-types.ts";

export { ANSWER_KINDS, type AnswerKind, type ReviewAnswer };
export type { NotSeenSummary } from "../../../not-seen-view.ts";

// What a review-ready note says was not proven, written in its comment:
// <!-- software-factory:not-proven <JSON list, URI-encoded> -->
// (not-proven.ts).
const NOT_PROVEN = /<!-- software-factory:not-proven (\S+) -->/;

export function notProvenMark(lines: readonly string[]): string {
  return `<!-- software-factory:not-proven ${encodeURIComponent(JSON.stringify(lines))} -->`;
}

export function notProvenOf(body: string): string[] {
  return listMark(NOT_PROVEN, body);
}

// The same for what the feature check lists as not checked (hand-over.ts).
const NOT_CHECKED = /<!-- software-factory:not-checked (\S+) -->/;

export function notCheckedMark(lines: readonly string[]): string {
  return `<!-- software-factory:not-checked ${encodeURIComponent(JSON.stringify(lines))} -->`;
}

export function notCheckedOf(body: string): string[] {
  return listMark(NOT_CHECKED, body);
}

function listMark(mark: RegExp, body: string): string[] {
  const read = readMark(mark, body);
  return Array.isArray(read)
    ? read.filter((one): one is string => typeof one === "string")
    : [];
}

// The same for the design rules the run learned (learned.ts).
const LEARNED = /<!-- software-factory:learned (\S+) -->/;

export function learnedMark(rules: readonly string[]): string {
  return `<!-- software-factory:learned ${encodeURIComponent(JSON.stringify(rules))} -->`;
}

export function learnedOf(body: string): string[] {
  return listMark(LEARNED, body);
}

// What a card in Review should do next, as the feature check said it and the
// factory corrected it (review-answer.ts), written in the same note:
// <!-- software-factory:answer <JSON, URI-encoded> -->.
const ANSWER = /<!-- software-factory:answer (\S+) -->/;

export function answerMark(answer: ReviewAnswer): string {
  return `<!-- software-factory:answer ${encodeURIComponent(JSON.stringify(answer))} -->`;
}

export function answerOfNote(body: string): ReviewAnswer | null {
  const read = readMark(ANSWER, body) as Partial<ReviewAnswer> | null;
  const kind = (ANSWER_KINDS as readonly unknown[]).find(
    (one) => one === read?.kind,
  ) as AnswerKind | undefined;
  if (!read || !kind) return null;
  return {
    kind,
    say: typeof read.say === "string" ? read.say : "",
    tryReal: typeof read.tryReal === "string" ? read.tryReal : "",
    tried: read.tried === true,
  };
}

const PROOF_MARK = /<!-- software-factory:proof (\S+) -->/;

export function proofMark(proof: Proof): string {
  return `<!-- software-factory:proof ${encodeURIComponent(JSON.stringify(proof))} -->`;
}

export function proofOfNote(body: string): Proof | null {
  const read = readMark(PROOF_MARK, body);
  if (typeof read !== "object" || read === null) return null;
  const promises = (read as { promises?: unknown }).promises;
  if (!Array.isArray(promises)) return null;
  const kept = promises.flatMap((one): ProofPromise[] => {
    const p = one as Partial<ProofPromise> | null;
    if (!p || typeof p.promise !== "string") return [];
    const shots = Array.isArray(p.screenshots) ? p.screenshots : [];
    return [
      {
        promise: p.promise,
        verdict: p.verdict === "proven" ? "proven" : "not-proven",
        why: typeof p.why === "string" ? p.why : "",
        short: typeof p.short === "string" ? p.short : "",
        tryIt: typeof p.tryIt === "string" ? p.tryIt : "",
        ...(typeof p.see === "string" && p.see ? { see: p.see } : {}),
        screenshots: shots.flatMap((s: unknown) => {
          const shot = s as { name?: unknown; url?: unknown } | null;
          return typeof shot?.url === "string"
            ? [
                {
                  name: typeof shot.name === "string" ? shot.name : "",
                  url: shot.url,
                },
              ]
            : [];
        }),
      },
    ];
  });
  return kept.length > 0 ? { promises: kept } : null;
}

// What a hidden mark holds (its JSON, URI-encoded); nothing when it is
// missing or damaged.
function readMark(mark: RegExp, body: string): unknown {
  const found = mark.exec(body)?.[1];
  try {
    return found ? JSON.parse(decodeURIComponent(found)) : null;
  } catch {
    return null;
  }
}

export function stripReviewMarks(text: string): string {
  return text
    .replace(NOT_PROVEN, "")
    .replace(NOT_CHECKED, "")
    .replace(LEARNED, "")
    .replace(PROOF_MARK, "")
    .replace(ANSWER, "");
}
