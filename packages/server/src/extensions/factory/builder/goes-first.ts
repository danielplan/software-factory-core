// The checks of cards being merged go first on this computer (core:
// cores.ts): their run holds the mark and its commands are told, and the
// checks of every other card say on the card that they are held back.

import {
  GOES_FIRST,
  holdFirst,
  logEvent,
  MERGE_GOES_FIRST,
  MERGE_HOLD_OVER,
  whenHeldBack,
} from "@software-factory/core";

import type { Shell } from "../../../checks/shell.ts";

type Said = { card?: number; onActivity: (line: string) => void };

// The shell of a run that goes first: its commands are told so.
export const firstShell =
  (shell: Shell): Shell =>
  (cwd, command, env) =>
    shell(cwd, command, { ...env, [GOES_FIRST]: "1" });

// The work of a run that goes first, with its mark held.
export async function goingFirst<T>(work: () => Promise<T>): Promise<T> {
  const done = holdFirst();
  try {
    return await work();
  } finally {
    done();
  }
}

// The checks of any other card: said on the card for as long as a run that
// goes first holds them back.
export async function sayingWhenHeld<T>(
  { card, onActivity }: Said,
  work: () => Promise<T>,
  everyMs?: number,
): Promise<T> {
  let held = false;
  const stop = whenHeldBack(
    (now) => {
      held = now;
      onActivity(now ? MERGE_GOES_FIRST : MERGE_HOLD_OVER);
      if (now)
        logEvent({
          what: "checks.held-back",
          why: "A card is being merged and goes first: these checks get a small share of the computer",
          ...(card === undefined ? {} : { card }),
        });
    },
    undefined,
    everyMs,
  );
  try {
    return await work();
  } finally {
    stop();
    if (held) onActivity(MERGE_HOLD_OVER);
  }
}

// Checks run in their turn: first when they are a merge's, else saying so
// while one holds them back.
export function inTurn<T>(
  said: Said & { first?: boolean },
  shell: Shell,
  checks: (shell: Shell) => Promise<T>,
): Promise<T> {
  return said.first
    ? goingFirst(() => checks(firstShell(shell)))
    : sayingWhenHeld(said, () => checks(shell));
}
