// When GitHub refuses because the account asked too much for now, when it
// will answer again: its own word on when the used-up limit fills up (one
// REST question, which counts apart from the GraphQL points the board
// uses), else when the board's last reading said it would, else a quarter
// of an hour, so the factory waits instead of asking every minute.

import type { Cli } from "../../github-cli.ts";
import { OverLimit } from "../../refused.ts";

// The work, or, when GitHub refused it for now, the refusal with when it
// opens again.
export async function limited<T>(
  cli: Cli,
  last: { resets: Date } | null,
  work: Promise<T>,
): Promise<T> {
  try {
    return await work;
  } catch (error) {
    throw await withReset(cli, error, last);
  }
}

// How long to wait when GitHub does not say.
export const WAIT_UNSAID_MS = 15 * 60_000;

type Limits = {
  resources?: Record<
    string,
    { limit?: number; remaining?: number; reset?: number }
  >;
};

export async function withReset(
  cli: Cli,
  error: unknown,
  last: { resets: Date } | null,
  now = new Date(),
): Promise<unknown> {
  if (!(error instanceof OverLimit) || error.until) return error;
  const said = await resetSaid(cli);
  const known = last && last.resets > now ? last.resets : null;
  const until =
    said && said > now
      ? said
      : (known ?? new Date(now.getTime() + WAIT_UNSAID_MS));
  return new OverLimit(error.message, until);
}

// Refused with this share left counts as used up: one question costs many
// points, and the last few are not enough for it.
const USED_UP = 0.02;

// The latest time a used-up limit fills up again, as GitHub's rate_limit
// answer says; null when none is used up or it did not answer.
async function resetSaid(cli: Cli): Promise<Date | null> {
  const ran = await cli.run(["api", "rate_limit"]).catch(() => null);
  if (ran?.code !== 0) return null;
  let limits: Limits;
  try {
    limits = JSON.parse(ran.out) as Limits;
  } catch {
    return null;
  }
  const resets = Object.values(limits.resources ?? {})
    .filter(
      ({ limit = 0, remaining, reset }) =>
        remaining !== undefined &&
        remaining <= limit * USED_UP &&
        reset !== undefined,
    )
    .map((one) => (one.reset ?? 0) * 1000);
  return resets.length > 0 ? new Date(Math.max(...resets)) : null;
}
