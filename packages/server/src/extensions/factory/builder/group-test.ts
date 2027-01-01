// All tests, once, on the cards of a group put together (merge-group.ts), and
// what they cost: a check that got heavier gets a card of its own.

import { realShell } from "../../../checks/shell.ts";
import { costsFor } from "./check-costs.ts";
import { type CheckOutcome, checkOnce, type Shell } from "./checks.ts";
import type { BoardCard } from "./decide.ts";
import { withRoom } from "./disk-pause.ts";
import { firstShell } from "./goes-first.ts";
import { weighToCard } from "./heavy-check.ts";
import type { JobsOptions } from "./jobs-options.ts";
import type { During } from "./step-parts.ts";

// The checks' commands of cards being merged, each kept in the runs of the
// cards they are for.
export function keptShell(options: JobsOptions, during: During): Shell {
  const shell = options.shell ?? realShell;
  return firstShell((folder, command, env) =>
    during("command", command, () => shell(folder, command, env)),
  );
}

type Together = {
  copy: string;
  base: string;
  tested: BoardCard[];
  now: () => Date;
  during: During;
  onActivity: (line: string) => void;
};

export async function testGroup(
  options: JobsOptions,
  { copy, base, tested, now, during, onActivity }: Together,
): Promise<CheckOutcome> {
  const { available, cards } = options;
  const disk = options.room ? { room: options.room, now } : {};
  const once = () =>
    checkOnce({
      copy,
      available,
      base,
      cards,
      disk,
      now,
      shell: keptShell(options, during),
      first: true,
      onActivity,
    });
  const outcome = await withRoom(disk, once, (one) => !one.passed);
  // The group is no card: its last one stands for it.
  const { costs } = costsFor(options, tested.at(-1)?.number ?? 0);
  if (costs && outcome.passed)
    await weighToCard(costs, outcome.results ?? [], cards, onActivity);
  return outcome;
}
