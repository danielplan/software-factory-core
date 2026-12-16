// What a card in Review should do next: the one answer on top of the card
// (Ready to merge, Safe to merge and look at one thing after, Try this first,
// Check it again, Something is broken). The feature check writes it in its
// Result, under "Next step", since it knows what it tried; the factory reads
// it beside the Proof and corrects an answer that cannot be right: a card
// whose Proof leaves a promise not proven is never "Ready to merge", and
// "Check it again" says nothing without what to try for real. A card in
// Review from before has no answer: it is worked out from its kept proof. The
// answer rides on the review-ready note (protocol.ts); the owner's "I tried
// it, it works" is a note after it.

import type { Message } from "../../../code-host.ts";
import {
  type AnswerKind,
  type Proof,
  type ReviewAnswer,
  readNote,
} from "./protocol.ts";
import { liveAiPromises, LIVE_AI_SAY, tryWithRealAi } from "./live-ai.ts";
import { bulletText, runTexts, sectionAfter } from "./run-sections.ts";

const NEXT_STEP = /^#{2,4}\s+Next step\s*$/im;

// What the owner's note and the ask for a second check say, and how the
// check's ask is told from any other word of the owner's.
export const TRIED_WORDS =
  "I tried what was not seen and it works. It can be merged.";
export const CHECK_AGAIN_ASK =
  "Please check the feature again. Change nothing unless the check finds a fault.";
export const SEND_BACK_ASK =
  "The feature check found a fault that is still there. Please fix it:";

export const checkAgainText = (tryReal: string) =>
  `${CHECK_AGAIN_ASK}\n\nThis time, try for real: ${tryReal}`;
export const isCheckAgain = (body: string) =>
  body.trim().startsWith(CHECK_AGAIN_ASK);

// The words the check may use for each answer ("check-again", "Check it
// again" and "Check again" all mean one).
function kindOf(words: string): AnswerKind | null {
  const said = words.toLowerCase();
  if (/again/.test(said)) return "check-again";
  if (/first/.test(said)) return "try-first";
  if (/broken/.test(said)) return "broken";
  if (/safe/.test(said)) return "safe";
  if (/ready/.test(said)) return "ready";
  return null;
}

type Written = { kind: AnswerKind; say: string; tryReal: string };

// The answer the check wrote in its Result, as it wrote it; null when it
// wrote none (or one with a word that is none of the five).
export function answerFor(copy: string, card: number): Written | null {
  for (const text of runTexts(copy, card)) {
    const section = sectionAfter(text, NEXT_STEP);
    if (!section) continue;
    const lines = section.split("\n");
    const kind = kindOf(bulletText(lines, "Answer") ?? "");
    if (kind === null) continue;
    return {
      kind,
      say: (bulletText(lines, "Say") ?? "").replace(/[*_]/g, "").trim(),
      tryReal: (bulletText(lines, "Try for real") ?? "")
        .replace(/[*_]/g, "")
        .trim(),
    };
  }
  return null;
}

// The answer, corrected. Only a card with a feature check (a Proof) has one.
// `unseen`: how many things were not seen (promises not proven, or the
// owner's word that no proof is needed). Nothing unseen is "Ready to merge",
// whatever was written; something unseen is never "Ready to merge" (it is
// "Try this first", the careful answer), and "Check it again" needs the
// words for what to try for real. `realAi`: the products whose copy has the
// real AI; a promise left unseen because it "needs a live AI" is then
// "Check it again" whatever was written, once (`again`: it was asked already).
export function decideAnswer(
  proof: Proof | null,
  written: Written | null,
  unseen: number,
  copy: { realAi: readonly string[]; again: boolean } = {
    realAi: [],
    again: false,
  },
): ReviewAnswer | null {
  if (proof === null) return null;
  const said = (kind: AnswerKind, keep: boolean): ReviewAnswer => ({
    kind,
    say: keep ? (written?.say ?? "") : "",
    tryReal: kind === "check-again" ? (written?.tryReal ?? "") : "",
    tried: false,
  });
  if (unseen === 0) return said("ready", written?.kind === "ready");
  const live =
    copy.again || copy.realAi.length === 0 ? [] : liveAiPromises(proof);
  if (live.length > 0 && written?.kind !== "broken")
    return {
      kind: "check-again",
      say: LIVE_AI_SAY,
      tryReal: written?.tryReal || tryWithRealAi(live, copy.realAi),
      tried: false,
    };
  const kind = written?.kind ?? "ready";
  if (kind === "ready") return said("try-first", false);
  if (kind === "check-again" && !written?.tryReal)
    return said("try-first", true);
  return said(kind, true);
}

// The same, once the owner said they tried it and it works.
export const triedAnswer = (): ReviewAnswer => ({
  kind: "ready",
  say: "",
  tryReal: "",
  tried: true,
});

// Whether the owner's word came after the last review-ready note.
export function ownerTried(thread: readonly Pick<Message, "body">[]): boolean {
  const at = thread.findLastIndex((m) => readNote(m.body) === "review-ready");
  return thread.slice(at + 1).some((m) => readNote(m.body) === "tried");
}

// What Merge asks before it merges: nothing for an answer that is Merge's own
// (ready, safe); else the answer's sentence, or the lines of what was not seen.
export function mergeAsk(
  answer: ReviewAnswer | null,
  lines: string[],
): string[] {
  if (answer?.kind === "ready" || answer?.kind === "safe") return [];
  return answer?.say ? [answer.say] : lines;
}
