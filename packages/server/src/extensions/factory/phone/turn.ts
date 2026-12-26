// One simulator at a time on this computer, between every Kobble here: a
// claim file names who holds it. A person goes first: while one waits, no
// agent takes it, and an agent that holds it hears so and gives it up.

import { join } from "node:path";

import { claimed, claimFile } from "../builder/job-claims.ts";

export type Turn = {
  release: () => void;
  // A person is waiting for it: an agent gives it up.
  wanted: () => boolean;
};

export type TurnAsked = {
  // Where the claims are: this computer's.
  folder: string;
  person: boolean;
  onWait?: () => void;
  // Given up waiting.
  cancelled?: () => boolean;
  pollMs?: number;
};

// The turn, once it is free; null when given up waiting.
export async function takeTurn(asked: TurnAsked): Promise<Turn | null> {
  const { folder, person, pollMs = 500 } = asked;
  const turnFile = join(folder, "turn");
  const personFile = join(folder, "person");
  let waiting: (() => void) | null = null;
  let told = false;
  try {
    for (;;) {
      if (asked.cancelled?.()) return null;
      if (person) waiting ??= claimFile(personFile)?.release ?? null;
      const mayTry = person ? waiting !== null : !claimed(personFile);
      const claim = mayTry ? claimFile(turnFile) : null;
      if (claim)
        return {
          release: claim.release,
          wanted: () => !person && claimed(personFile),
        };
      if (!told) asked.onWait?.();
      told = true;
      await new Promise((done) => setTimeout(done, pollMs));
    }
  } finally {
    waiting?.();
  }
}
