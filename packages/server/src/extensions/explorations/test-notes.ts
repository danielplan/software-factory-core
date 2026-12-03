// A persona's test of a prototype, back where it was asked for: what they
// ran into becomes a look by the test user, with a note on the prototype
// for each finding, which the team fixes or keeps like a reviewer's
// (never a signal: Signals is for the product people use).

import type {
  KobbleStore,
  PersonaTest,
  Review,
  ReviewNote,
} from "@software-factory/core";

import type { NewSignal } from "../../plugs/signals.ts";
import { reviewsOf, saveReviews } from "./review-files.ts";
import { heardWords } from "./review-words.ts";
import { branchParts } from "./routes.ts";
import { prototypeOf } from "./versions.ts";

// At most this many notes from one test: the ones the analyst put first.
const MOST = 8;

export function testLook(
  store: KobbleStore,
  test: PersonaTest,
  findings: NewSignal[],
  name: string,
): { exploration: string; review: Review } | null {
  const parts = test.on ? branchParts(test.on) : null;
  if (!parts) return null;
  const made = prototypeOf(store.board(parts.exploration), parts.key);
  if (!made) return null;
  const all = reviewsOf(store, parts.exploration).reviews;
  const now = new Date().toISOString();
  const fine = test.steps.filter((step) => step.asExpected).length;
  const notes: ReviewNote[] = findings
    .slice(0, MOST)
    .map((finding, at) => noteOf(test, made.id, finding, at + 1));
  return {
    exploration: parts.exploration,
    review: {
      id: `R-${String(all.length + 1)}`,
      by: "test",
      on: made.id,
      asked: null,
      called: "team",
      status: "done",
      started: test.started ?? now,
      finished: test.ended ?? now,
      session: test.id,
      question: null,
      answer: null,
      said: `${name} tried prototype ${parts.key}: ${String(test.steps.length)} steps, ${String(fine)} as expected.`,
      notes,
      problem: null,
      seen: false,
      saw: [],
    },
  };
}

function noteOf(
  test: PersonaTest,
  on: string,
  finding: NewSignal,
  n: number,
): ReviewNote {
  const step = finding.step;
  return {
    n,
    on,
    where: step ? step.did : "",
    what: finding.text,
    suggestion: "",
    why: "",
    sourceKind: "prototype",
    source: step ? `${test.id}, step ${String(step.number)}` : test.id,
    state: "open",
  };
}

// The test user's look kept beside the board, and told to the kobold who
// talks with the team (`tell`), when it has notes.
export function tookTest(
  store: KobbleStore,
  test: PersonaTest,
  of: { findings: NewSignal[]; name: string },
  tell: (exploration: string, words: string) => void,
): void {
  const look = testLook(store, test, of.findings, of.name);
  if (!look) return;
  const now = reviewsOf(store, look.exploration);
  saveReviews(store, look.exploration, {
    ...now,
    reviews: [...now.reviews, look.review],
  });
  if (look.review.notes.length > 0)
    tell(look.exploration, heardWords(look.review));
}
