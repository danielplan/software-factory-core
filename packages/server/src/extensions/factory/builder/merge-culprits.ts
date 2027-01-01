// The card at fault in a red group (merge-group.ts): each card alone on the
// newest main runs only what failed in the group (failed-only.ts). The one
// that fails there is at fault and leaves the line to be mended; a failure
// main has too, or a test that passes alone, is no fault (checks.ts). None
// found, they are at fault only together, or nothing smaller than everything
// can be run: null, and the group goes on as before (merge-halves.ts).

import { keptOf } from "./check-report.ts";
import { type CheckOutcome, checkOnce } from "./checks.ts";
import type { BoardCard } from "./decide.ts";
import { goingFirst } from "./goes-first.ts";
import { checksOfParts, type Red, whatFailed } from "./failed-only.ts";
import { combine } from "./group-copy.ts";
import type { GroupRecords } from "./group-records.ts";
import { keptShell } from "./group-test.ts";
import type { JobsOptions } from "./jobs-options.ts";
import { runChecks } from "./run-checks.ts";

export type AtFault = { number: number; red: Red };

type Group = {
  options: JobsOptions;
  records: GroupRecords;
  copy: string;
  base: string;
  tested: BoardCard[];
  outcome: CheckOutcome;
  onActivity: (line: string) => void;
  stopIfAsked: () => void;
};

export function findCulprits(group: Group): Promise<AtFault[] | null> {
  return goingFirst(() => eachAlone(group));
}

async function eachAlone(group: Group): Promise<AtFault[] | null> {
  const { options, copy, tested } = group;
  const { available } = options;
  const shell = keptShell(options, group.records.during(tested));
  const failed = await whatFailed(
    { copy, available, runIn: (at, checks) => runChecks(at, checks, shell) },
    group.outcome.results ?? [],
  );
  if (!failed.narrow) return null;
  const found: AtFault[] = [];
  for (const card of tested) {
    group.stopIfAsked();
    const red = await alone(group, card, failed.parts);
    if (red) found.push({ number: card.number, red });
  }
  return found.length > 0 ? found : null;
}

// What the card fails on its own, of what the group failed; null when nothing.
async function alone(
  group: Group,
  card: BoardCard,
  parts: Red["parts"],
): Promise<Red | null> {
  const { options, records, copy, base, onActivity } = group;
  const { available, cards } = options;
  const { members } = await combine(copy, base, [card]);
  if (members.length === 0) return null;
  onActivity(`Running what failed on #${String(card.number)} alone`);
  records.begin("checks", [card]);
  const shell = keptShell(options, records.during([card]));
  // Empty when the failed tests are not in this card. checkOnce still runs, for
  // what it looks at in every card (its records, its libraries).
  const only = checksOfParts(copy, available, parts);
  const ran = await checkOnce({
    copy,
    available,
    base,
    cards,
    shell,
    onActivity,
    ...(options.now ? { now: options.now } : {}),
    only,
    first: true,
  });
  if (ran.passed) {
    const none = parts.length > 0 && only.length === 0;
    records.end(
      card.number,
      "passed",
      none
        ? "None of the tests that failed together are in this card."
        : "What failed together passes alone.",
    );
    return null;
  }
  const own = await whatFailed(
    { copy, available, runIn: (at, checks) => runChecks(at, checks, shell) },
    ran.results ?? [],
  );
  const report = [own.what.join("\n"), ran.report].filter(Boolean).join("\n\n");
  records.end(card.number, "failed", report, "check-failed");
  const kept = keptOf(ran.results ?? []);
  return { ...own, report, kept, timedOut: ran.timedOut === true };
}
