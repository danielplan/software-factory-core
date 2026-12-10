// Whether the GitHub CLI is on this computer and who is signed in to it,
// remembered: the page asks often, and each answer costs a question to
// GitHub that several factories share. Someone signed in is kept for an
// hour; nobody (or no CLI) for a minute, so signing in elsewhere shows
// soon. Signing in from the factory forgets it at once.

import type { Cli } from "../../github-cli.ts";

export const SIGNED_IN_KEPT_MS = 60 * 60_000;
export const NOBODY_KEPT_MS = 60_000;

export type SignedIn = { cli: boolean; login: string | null };

const kept = new WeakMap<Cli, { at: number; answer: Promise<SignedIn> }>();

export function signedIn(cli: Cli, now = Date.now()): Promise<SignedIn> {
  const there = kept.get(cli);
  if (there) return there.answer.then((answer) => keptOr(answer, there.at));
  return ask(cli, now);

  function keptOr(answer: SignedIn, at: number): Promise<SignedIn> {
    const lasts = answer.login ? SIGNED_IN_KEPT_MS : NOBODY_KEPT_MS;
    return now - at < lasts ? Promise.resolve(answer) : ask(cli, now);
  }
}

function ask(cli: Cli, now: number): Promise<SignedIn> {
  const answer = (async (): Promise<SignedIn> => {
    const [version, user] = await Promise.all([
      cli.run(["--version"]).catch(() => null),
      cli.run(["api", "user", "--jq", ".login"]).catch(() => null),
    ]);
    const login = user?.code === 0 ? user.out.trim() || null : null;
    return { cli: version?.code === 0 || login !== null, login };
  })();
  kept.set(cli, { at: now, answer });
  return answer;
}

// Asked again next time (someone signed in or out).
export function forgetSignedIn(cli: Cli): void {
  kept.delete(cli);
}
