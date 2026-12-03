// A persona's test of a prototype, back where it was asked for: what they
// ran into is told to Doodle, with the team's next words (never a signal:
// Signals is for the product people use). The test itself shows on the
// prototype's card.

import type { KobbleStore, PersonaTest } from "@software-factory/core";

import type { NewSignal } from "../../plugs/signals.ts";
import { branchParts } from "./routes.ts";
import { prototypeOf } from "./versions.ts";

// At most this many findings from one test: the ones the analyst put first.
const MOST = 8;

// What Doodle hears of a test, or none when it is not a prototype's.
function testWords(
  store: KobbleStore,
  test: PersonaTest,
  findings: NewSignal[],
  name: string,
): { exploration: string; words: string } | null {
  const parts = test.on ? branchParts(test.on) : null;
  if (!parts) return null;
  if (!prototypeOf(store.board(parts.exploration), parts.key)) return null;
  const fine = test.steps.filter((step) => step.asExpected).length;
  const ran = findings
    .slice(0, MOST)
    .map((finding, at) => `${String(at + 1)}. ${finding.text}`)
    .join(" ");
  const tried = `${name} tried prototype ${parts.key}: ${String(test.steps.length)} steps, ${String(fine)} as expected.`;
  return {
    exploration: parts.exploration,
    words: `got a persona's test of prototype ${parts.key} (${test.id}): ${tried} What they ran into: ${ran} When the topic at hand is settled, take up the first one in a line, and let the team decide`,
  };
}

// Told to the kobold who talks with the team (`tell`), when they ran into
// something.
export function tookTest(
  store: KobbleStore,
  test: PersonaTest,
  of: { findings: NewSignal[]; name: string },
  tell: (exploration: string, words: string) => void,
): void {
  if (of.findings.length === 0) return;
  const told = testWords(store, test, of.findings, of.name);
  if (told) tell(told.exploration, told.words);
}
