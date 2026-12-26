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

// One try: a person says first that they wait; an agent keeps off while one
// does.
function tryOnce(folder: string, person: boolean) {
  const personFile = join(folder, "person");
  let waiting: (() => void) | null = null;
  return {
    claim: (): Turn | null => {
      if (person) waiting ??= claimFile(personFile)?.release ?? null;
      const mayTry = person ? waiting !== null : !claimed(personFile);
      const claim = mayTry ? claimFile(join(folder, "turn")) : null;
      return claim
        ? {
            release: claim.release,
            wanted: () => !person && claimed(personFile),
          }
        : null;
    },
    stopWaiting: () => waiting?.(),
  };
}

// The turn, once it is free; null when given up waiting.
export async function takeTurn(asked: TurnAsked): Promise<Turn | null> {
  const { folder, person, pollMs = 500 } = asked;
  const attempt = tryOnce(folder, person);
  let told = false;
  try {
    while (!asked.cancelled?.()) {
      const turn = attempt.claim();
      if (turn) return turn;
      if (!told) asked.onWait?.();
      told = true;
      await new Promise((done) => setTimeout(done, pollMs));
    }
    return null;
  } finally {
    attempt.stopWaiting();
  }
}
