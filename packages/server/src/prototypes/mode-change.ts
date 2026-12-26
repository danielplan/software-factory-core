// What a version is after a change: what no longer holds in its new state
// is dropped.

import type { MockList } from "./mock-list.ts";
import type { VersionRun } from "./version-run.ts";

// `seen` with `change` on it; `now` is what it was before, `listed` what is
// mocked in it while it runs.
export function changedRun(
  now: VersionRun,
  seen: VersionRun,
  change: Partial<VersionRun>,
  listed: () => MockList | undefined,
): VersionRun {
  const run = { ...seen, ...change };
  // A switch ends when the version runs (it shows the situation) or not.
  if (change.state === "running" && run.switching !== undefined)
    run.situation = run.switching;
  if (change.state && change.state !== "starting") delete run.switching;
  if (run.state !== "starting") run.start = null;
  if (run.making && !now.making) run.since = new Date().toISOString();
  if (run.state !== "failed") run.output = [];
  const mocked = run.state === "running" && listed();
  if (mocked) run.mocks = mocked;
  else delete run.mocks;
  return run;
}
