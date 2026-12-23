import assert from "node:assert/strict";
import { test } from "node:test";

import { uncheckedResult } from "../src/extensions/factory/builder/check-result.ts";
import {
  notProvenFor,
  proofOf,
  provenOrStop,
} from "../src/extensions/factory/builder/not-proven.ts";
import {
  notProvenIn,
  proofIn,
} from "../src/extensions/factory/builder/not-seen.ts";
import {
  markComment,
  notProvenMark,
  proofMark,
  stripMarker,
} from "../src/extensions/factory/builder/protocol.ts";
import { checkOf, notProven, proven } from "./check-stage.ts";

// What a check or a builder reported as not proven rides on the card's
// review-ready note, so Review can show it and Merge can ask.

const message = (body: string) => ({
  author: "factory",
  body,
  at: "2026-01-01",
  where: "card" as const,
});

test("the mark rides on a review-ready note and is hidden from its text", () => {
  const lines = ["Data changing, 100% sure?", "Phone: <width>"];
  const body = markComment(`Built.\n\n${notProvenMark(lines)}`, "review-ready");
  assert.equal(stripMarker(body), "Built.");
  assert.deepEqual(notProvenIn([message(body)]), lines);
  assert.deepEqual(
    notProvenIn([
      message(body),
      message(markComment("Built.", "review-ready")),
    ]),
    [],
  );
  assert.deepEqual(notProvenIn([message("A person's words")]), []);
  assert.deepEqual(
    notProvenIn([message(markComment(notProvenMark(["x"]), "blocked"))]),
    [],
  );
});

const UNSEEN = checkOf([
  proven("Picking a situation shows its data.", {
    why: "the rows differ.",
    mocked: "the clock",
    screenshots: ["factory/runs/issue-7-before.png"],
  }),
  notProven("Picking it twice shows other data again.", "it never reads it.", {
    try_it: "Pick it twice.",
    should_see: "Other rows.",
  }),
  notProven("A long promise, with many words.", "No phone.", {
    look_at: "The page on a phone.",
  }),
]);

test("the proof list gives each promise with verdict, why, mock and screenshots", () => {
  const proof = proofOf(UNSEEN, (file) => `L/${file}`);
  assert.deepEqual(proof?.promises.slice(0, 2), [
    {
      promise: "Picking a situation shows its data.",
      verdict: "proven",
      why: "the rows differ. Mocked: the clock",
      short: "",
      tryIt: "",
      screenshots: [
        { name: "issue-7-before", url: "L/factory/runs/issue-7-before.png" },
      ],
    },
    {
      promise: "Picking it twice shows other data again.",
      verdict: "not-proven",
      why: "it never reads it.",
      short: "",
      tryIt: "Pick it twice.",
      see: "Other rows.",
      screenshots: [],
    },
  ]);
  assert.equal(proofOf(null), null);
  assert.equal(proofOf(checkOf([])), null);
});

test("the proof list rides on the review-ready note as a hidden mark", () => {
  const proof = proofOf(UNSEEN);
  assert.ok(proof);
  const body = markComment(`Built.\n\n${proofMark(proof)}`, "review-ready");
  assert.equal(stripMarker(body), "Built.");
  assert.deepEqual(proofIn([message(body)]), proof);
  assert.equal(proofIn([message("plain")]), null);
  assert.equal(
    proofIn([message("x <!-- software-factory:proof %7Bnot-json -->")]),
    null,
  );
});

test("with the check's promises only they are what was not proven, never the builder's doubts", () => {
  assert.deepEqual(notProvenFor(UNSEEN, ["A doubt."]), [
    "Picking it twice shows other data again: it never reads it.",
    "The page on a phone: No phone.",
  ]);
  assert.deepEqual(notProvenFor(checkOf([proven("A.")]), ["A doubt."]), []);
  // A card with no feature check keeps the builder's list.
  assert.deepEqual(notProvenFor(null, ["A.", "B.", "A."]), ["A.", "B."]);
});

test("a promise the check did not prove stops the card, saying which", () => {
  const outcome = provenOrStop(UNSEEN);
  assert.ok(outcome?.kind === "stop");
  assert.equal(outcome.note, "failed");
  assert.equal(outcome.reason, "proof");
  assert.match(outcome.text, /leaves things not proven/);
  assert.match(outcome.text, /Picking it twice shows other data again/);
  assert.equal(provenOrStop(checkOf([proven("A.")])), null);
  // What was not covered is no promise of the card.
  assert.equal(
    provenOrStop(checkOf([proven("A.")], { not_checked: ["Safari."] })),
    null,
  );
  // An answer for Review excuses nothing but a fault that is left.
  const next = (answer: "try-first" | "broken") =>
    provenOrStop({ ...UNSEEN, next_step: { answer, say: "Words." } });
  assert.equal(next("try-first")?.kind, "stop");
  assert.equal(next("broken"), null);
});

test("a limited check and a waived proof go on, and never count as proven", () => {
  assert.equal(provenOrStop({ ...UNSEEN, limited: "Needs sign-in." }), null);
  assert.equal(provenOrStop({ ...UNSEEN, waived: "No need." }), null);
  assert.deepEqual(
    notProvenFor(checkOf([proven("A.")], { limited: "Needs\nsign-in." }), []),
    ["Needs sign-in."],
  );
  const waived = checkOf([], { waived: 'They wrote: "no need". All.' });
  assert.equal(provenOrStop(waived), null);
  assert.deepEqual(notProvenFor(waived, []), [
    'The owner said no proof is needed: They wrote: "no need". All.',
  ]);
  const unchecked = uncheckedResult("There is no\ndevice.");
  assert.equal(provenOrStop(unchecked), null);
  assert.match(notProvenFor(unchecked, [])[0] ?? "", /There is no device\./);
});
