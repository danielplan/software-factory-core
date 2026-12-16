import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import type { Claude, RunOptions } from "@software-factory/core";

// The feature check ends "done" only with a Proof in its run file (the
// factory stops it otherwise): a pretend check that wrote no run file of its
// own for the card gets the proof of a card with one promise, proven.
export function leaveProof(options: RunOptions, text: string | null): void {
  const step = /## Your step: Check the feature, card #(\d+)/.exec(
    options.prompt,
  );
  if (!step || !text?.includes("STATUS: done")) return;
  const runs = join(options.cwd, "factory", "runs");
  const own = existsSync(runs)
    ? readdirSync(runs).some((name) => name.startsWith(`issue-${step[1]}-`))
    : false;
  if (own) return;
  mkdirSync(runs, { recursive: true });
  writeFileSync(
    join(runs, `issue-${step[1]}-pretend-check.md`),
    "## Result\n\n### Proof\n\nIt works as intended: all 1 promise proven.\n\n1. **Promise:** The card does what it says.\n   - **Verdict:** Proven, seen.\n",
  );
}

// A Claude whose feature check also leaves a Proof (see leaveProof), for
// tests that answer their own turns.
export function withProof(claude: Claude): Claude {
  return {
    ...claude,
    run: async (options) => {
      const done = await claude.run(options);
      if (done.ok) leaveProof(options, done.text);
      return done;
    },
  };
}
