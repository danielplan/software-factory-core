import assert from "node:assert/strict";
import { test } from "node:test";

import {
  liveAiPromises,
  needsLiveAi,
} from "../src/extensions/factory/builder/live-ai.ts";
import type {
  Proof,
  ProofPromise,
} from "../src/extensions/factory/builder/protocol.ts";
import { decideAnswer } from "../src/extensions/factory/builder/review-answer.ts";

// "Needs a live AI" does not reach the owner when the copy has the real AI
// (#686): the check is asked once more, whatever it wrote.

const promise = (over: Partial<ProofPromise>): ProofPromise => ({
  promise: "Doodle asks the person a question back.",
  verdict: "not-proven",
  why: "",
  short: "Doodle's first answer",
  tryIt: "Open the exploration and send the idea.",
  screenshots: [],
  ...over,
});
const proofOf = (...promises: ProofPromise[]): Proof => ({ promises });
const written = (kind: "try-first" | "safe" | "broken" | "ready") => ({
  kind,
  say: "Words.",
  tryReal: "",
});
const copy = { realAi: ["Kobble's server"], again: false };

test("the reasons that say a live AI is missing are read, and only on a promise not proven", () => {
  for (const why of [
    "Doodle needs a live AI key.",
    "needs live AI",
    "Needs the real AI, which the build copy lacks.",
    "There is no Anthropic API key in the copy.",
    "no AI key",
  ])
    assert.ok(needsLiveAi(promise({ why })), why);
  for (const why of [
    "The picture needs a phone.",
    "No hand-off was made.",
    "The AI answered, and the page shows it.",
  ])
    assert.equal(needsLiveAi(promise({ why })), false, why);
  assert.equal(
    needsLiveAi(promise({ why: "needs a live AI", verdict: "proven" })),
    false,
  );
  assert.equal(
    liveAiPromises(proofOf(promise({ why: "needs live AI" }), promise({})))
      .length,
    1,
  );
});

test("a promise left for want of a live AI becomes Check it again when the copy has the real AI, also when the check wrote Try this first", () => {
  const some = proofOf(promise({ why: "Doodle needs a live AI key." }));
  for (const kind of ["try-first", "safe", "ready"] as const) {
    const answer = decideAnswer(some, written(kind), 1, copy);
    assert.equal(answer?.kind, "check-again", kind);
    assert.match(answer.tryReal, /real AI is there/);
    assert.match(answer.tryReal, /Kobble's server/);
    assert.match(answer.tryReal, /Open the exploration and send the idea/);
    assert.match(answer.say, /real one/);
  }
  // With no answer written at all too (the builder's doubts, copied into
  // the Proof by a check that took its word, are the same Proof).
  assert.equal(decideAnswer(some, null, 1, copy)?.kind, "check-again");
  // What the check wrote to try is kept.
  const kept = decideAnswer(
    some,
    { kind: "check-again", say: "x", tryReal: "Send two ideas." },
    1,
    copy,
  );
  assert.equal(kept?.tryReal, "Send two ideas.");
});

test("it stays Try this first when the copy has no real AI, when it was asked already, for another reason, or for a fault found", () => {
  const some = proofOf(promise({ why: "Doodle needs a live AI key." }));
  const none = { realAi: [], again: false };
  assert.equal(
    decideAnswer(some, written("try-first"), 1, none)?.kind,
    "try-first",
  );
  assert.equal(decideAnswer(some, written("try-first"), 1)?.kind, "try-first");
  assert.equal(
    decideAnswer(some, written("try-first"), 1, { ...copy, again: true })?.kind,
    "try-first",
  );
  const phone = proofOf(promise({ why: "It needs the owner's phone." }));
  assert.equal(
    decideAnswer(phone, written("try-first"), 1, copy)?.kind,
    "try-first",
  );
  assert.equal(decideAnswer(some, written("broken"), 1, copy)?.kind, "broken");
});
