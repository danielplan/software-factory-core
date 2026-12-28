// An unreliable test does not stop a card. When a test fails in a file the
// card did not change and that file passes when it runs again alone (the
// rule: checks/alone.ts), the card goes on and the test gets a card in the
// Backlog: one per test, not one per failure.

import type { Cards } from "../../../cards/cards.ts";
import {
  type AloneOptions,
  type InCopy,
  passedAlone,
} from "../../../checks/alone.ts";
import { reportOf } from "./check-report.ts";
import type { CheckOutcome } from "./checks.ts";
import { fileOnce } from "./file-once.ts";

export type UnreliableOptions = AloneOptions & {
  card?: number;
  cards?: Cards;
};

// The outcome without the checks whose failing tests passed alone.
export async function pastUnreliable(
  options: UnreliableOptions,
  outcome: CheckOutcome,
): Promise<CheckOutcome> {
  const passed = new Set<string>();
  for (const result of outcome.results ?? []) {
    if (result.ok) continue;
    const tests = await passedAlone(options, result);
    if (tests === null) continue;
    passed.add(result.name);
    for (const one of tests) await tellOnce(options, one);
  }
  if (passed.size === 0) return outcome;
  const remaining = (outcome.results ?? []).filter(
    (result) => !result.ok && !passed.has(result.name),
  );
  return {
    ...outcome,
    passed: remaining.length === 0,
    report: reportOf(remaining),
    failed: remaining.map((result) => result.name),
  };
}

// The test's card in the Backlog, unless it has one that is open.
async function tellOnce(
  { cards, card, onActivity }: UnreliableOptions,
  test: InCopy,
): Promise<void> {
  if (!cards) return;
  const what = test.name ? `${test.name} (${test.file})` : test.file;
  const title = `Unreliable test: ${what}`.slice(0, 200);
  onActivity(`It passed alone, so the card goes on: ${what}`);
  const named = test.name ? `: ${test.name}` : "";
  const who = card === undefined ? "a card" : `card #${String(card)}`;
  const text = [
    `This test failed while all tests ran for ${who}, which did not change its file, and passed when the file ran again alone:`,
    `\`${test.file}\`${named}`,
    "Make it pass every time.",
  ].join("\n\n");
  await fileOnce(cards, { title, text, stage: "backlog" }, onActivity);
}
