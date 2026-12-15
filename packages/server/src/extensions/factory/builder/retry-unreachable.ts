// Claude out of reach (an address lookup that failed, a connection that
// dropped, as after the computer slept) is no reason to end a build: the run
// is tried again a little later, in the same conversation once it has begun.

import type { ClaudeResult } from "@software-factory/core";

import { unreachable } from "./usage-limit.ts";

// How long to wait before each new try.
export const UNREACHABLE_WAITS_MS = [30_000, 2 * 60_000, 5 * 60_000];

// Told to a conversation that goes on after Claude was out of reach.
const BACK_ONLINE = `The connection to Claude was lost for a moment and is back. If you were already working on what follows, carry on where you stopped.`;

// One run of Claude: its words, whether they go on in the conversation, and
// what to call once Claude answers (the conversation exists from then on).
export type RunOnce = (
  text: string,
  again: boolean,
  answering: () => void,
) => Promise<ClaudeResult>;

// A run that tries again while Claude cannot be reached: the same words, with
// a line first when the conversation has them already. What is still out of
// reach after the last try, or any other error, comes back as it is.
export function retryingUnreachable(
  once: RunOnce,
  begun: boolean,
  onActivity: (line: string) => void,
  waitsMs: number[] = UNREACHABLE_WAITS_MS,
): (text: string, again: boolean) => Promise<ClaudeResult> {
  let exists = begun;
  const answering = () => {
    exists = true;
  };
  return async (text, again) => {
    let result = await once(text, again, answering);
    for (const wait of waitsMs) {
      if (result.ok || !unreachable(result.error)) break;
      onActivity("Claude could not be reached: waiting to try again");
      await new Promise((resolve) => setTimeout(resolve, wait));
      result = await once(
        exists ? `${BACK_ONLINE}\n\n${text}` : text,
        exists || again,
        answering,
      );
    }
    return result;
  };
}
