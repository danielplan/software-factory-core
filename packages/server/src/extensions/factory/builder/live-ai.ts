// A promise left "not proven" because "it needs a live AI" is no reason when
// the copy has the real AI (a product declares `realAi`, #649): the check
// could have tried it, so the owner is not asked, the check is (#686). The
// check decides what was not seen, never the builder: a doubt the builder
// wrote ("needs a live AI key") only ever reaches the owner as the check's own
// Proof, and here too the check's words are what is read.

import type { Proof, ProofPromise, ReviewAnswer } from "./protocol.ts";

// What "needs a live AI" is said as: a live or real AI, an AI service's key.
const LIVE_AI = [
  /\b(?:live|real)\s+(?:ai|claude|anthropic|llm|model)\b/i,
  /\b(?:ai|claude|anthropic|llm|openai)\s+(?:api\s+)?keys?\b/i,
  /\bapi\s+keys?\b/i,
  /\bneeds?\s+(?:an?\s+)?ai\b/i,
];

export const needsLiveAi = (promise: ProofPromise): boolean =>
  promise.verdict === "not-proven" &&
  LIVE_AI.some((said) => said.test(promise.why));

// The promises the check left not proven for want of a live AI.
export const liveAiPromises = (proof: Proof): ProofPromise[] =>
  proof.promises.filter(needsLiveAi);

// What the second check is to try, in the words of the promises it could not
// try, and where the AI is (the products that declare it).
export function tryWithRealAi(
  promises: readonly ProofPromise[],
  products: readonly string[],
): string {
  const what = promises
    .map((one) => (one.tryIt || one.short || one.promise).replace(/\s+/g, " "))
    .map((line) => line.trim().replace(/\.$/, ""))
    .join("; ");
  const where = products.join(", ");
  return `The real AI is there in this copy (${where}): use it, as the product's guide says, and prove it: ${what}.`;
}

export const LIVE_AI_SAY =
  "The check said this needs a live AI, but its copy has the real one, so it is checked once more, with the real AI, before you are asked.";

// "Check it again" for promises left for want of a live AI, when the copy
// has one (`realAi`: its products' names) and the check was not asked once
// already (`again`); null when it does not apply. A fault found (the check
// wrote "Something is broken") stays what it is.
export function checkWithRealAi(
  proof: Proof,
  written: { kind: string; tryReal: string } | null,
  copy: { realAi: readonly string[]; again: boolean },
): ReviewAnswer | null {
  if (copy.again || copy.realAi.length === 0 || written?.kind === "broken")
    return null;
  const live = liveAiPromises(proof);
  if (live.length === 0) return null;
  return {
    kind: "check-again",
    say: LIVE_AI_SAY,
    tryReal: written?.tryReal || tryWithRealAi(live, copy.realAi),
    tried: false,
  };
}
