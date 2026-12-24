// Calls to the code host and the board in the build line (taking a card,
// checking and pushing its work, opening its pull request) and the push of
// Kobble's own upgrade: a passing error
// (a TLS handshake that timed out, a 5xx, GitHub silent for a minute, a wake
// from sleep) is tried again a few times with a growing wait, and only when
// the host is still down it ends as Slow, which pauses the card ten minutes
// (usage-limit.ts) instead of ending the run. Anything else (a refusal, the
// hourly limit) passes through as it is.

import { hiccup, OverLimit, Slow } from "./refused.ts";
import { stopAfter } from "./time-limit.ts";

// How long one call may take, counted from the call itself.
export const CALL_WITHIN_MS = 60_000;

// The waits between tries: four tries in all.
export const RETRY_WAITS_MS: readonly number[] = [5_000, 15_000, 45_000];

export const TRYING_AGAIN = "GitHub did not answer, trying again";

// Runs a call of the code host or the board, tried again while it fails
// in passing.
export type CodeHostCall = <T>(call: () => Promise<T>) => Promise<T>;

// Without retrying: the call as it is.
export const directly: CodeHostCall = (call) => call();

export type CallOptions = {
  onActivity: (line: string) => void;
  // The clock the deadline is read on, in ms; tests move it.
  now?: () => number;
  wait?: (ms: number) => Promise<void>;
  // Null: no limit of its own, for a call that may take long (a push runs
  // the git hooks) or has one already.
  within?: number | null;
  waits?: readonly number[];
};

const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

// Whether the error is GitHub (or the way to it) failing for a moment:
// asking again a little later usually works.
export function passing(error: unknown): boolean {
  if (error instanceof OverLimit) return false;
  if (error instanceof Slow) return true;
  return error instanceof Error && hiccup(error.message);
}

export function codeHostCall(options: CallOptions): CodeHostCall {
  const now = options.now ?? Date.now;
  const wait = options.wait ?? sleep;
  const within = options.within === undefined ? CALL_WITHIN_MS : options.within;
  const waits = options.waits ?? RETRY_WAITS_MS;
  return async (call) => {
    for (let tried = 0; ; tried++) {
      try {
        return within === null
          ? await call()
          : await limited(call, within, now);
      } catch (error) {
        if (!passing(error)) throw error;
        const next = waits[tried];
        if (next === undefined)
          throw error instanceof Slow ? error : new Slow(messageOf(error));
        options.onActivity(TRYING_AGAIN);
        await wait(next);
      }
    }
  };
}

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

// The call's answer, or Slow when it takes longer than `within` from the
// moment it is made (time-limit.ts).
function limited<T>(
  call: () => Promise<T>,
  within: number,
  now: () => number,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const cancel = stopAfter(
      within,
      () => {
        reject(
          new Slow(
            `GitHub didn't answer within ${String(Math.round(within / 1000))} seconds: check the connection and try again.`,
          ),
        );
      },
      now,
    );
    void (async () => call())().then(resolve, reject).finally(cancel);
  });
}
