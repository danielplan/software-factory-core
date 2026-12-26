// Whether anybody can read the project's code, asked of the code host. Not
// knowing counts as public: a folder then waits for a yes.

import type { CodeHost } from "../code-host.ts";

const AGAIN_MS = 60 * 60_000;

export function publicAnswer(
  host: () => CodeHost | null,
  now: () => number = Date.now,
): () => Promise<boolean> {
  let known: { at: number; isPublic: boolean } | null = null;
  return async () => {
    if (known && now() - known.at < AGAIN_MS) return known.isPublic;
    const asked = host()?.isPublic;
    if (!asked) return true;
    try {
      known = { at: now(), isPublic: await asked() };
      return known.isPublic;
    } catch {
      return true;
    }
  };
}
