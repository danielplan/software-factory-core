// The checks of cards being merged go first on this computer (core:
// cores.ts): their run holds the mark and its commands are told, and the
// checks of every other card say on the card that they are held back.

import {
  GOES_FIRST,
  holdFirst,
  logEvent,
  MERGE_GOES_FIRST,
  whenHeldBack,
} from "@software-factory/core";

import type { Shell } from "../../../checks/shell.ts";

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

// The checks of any other card: said on the card while a run goes first.
export async function sayingWhenHeld<T>(
  { card, onActivity }: { card?: number; onActivity: (line: string) => void },
  work: () => Promise<T>,
): Promise<T> {
  const stop = whenHeldBack(() => {
    onActivity(MERGE_GOES_FIRST);
    logEvent({
      what: "checks.held-back",
      why: "A card is being merged and goes first: these checks get a small share of the computer",
      ...(card === undefined ? {} : { card }),
    });
  });
  try {
    return await work();
  } finally {
    stop();
  }
}
