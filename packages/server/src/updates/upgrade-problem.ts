// Why Kobble's upgrade stopped, for the sidebar: in one line (the dropped
// connection, the check that failed, or what was said first), with the full
// output behind it.

import { stripVTControlCharacters } from "node:util";

import { Slow } from "../refused.ts";

export type UpgradeProblem = {
  why: "checks" | "connection" | "other";
  // The checks that failed, or the first line said; "" for the connection.
  what: string;
  full: string;
};

// The checks of the hook before a push failed, with all they said.
export class ChecksFailed extends Error {}

// A failed check as `software-factory verify` lists it, and a failed job as
// lefthook's summary does (the team's own hooks).
const VERIFY_FAILED = /^\s*✗ (.+?) \(in .*\)\s*$/;
const JOB_MARK = "🥊 ";

function failedChecks(output: string): string[] {
  const lines = output.split(/\r?\n/);
  const named = (pattern: RegExp) =>
    lines.flatMap((line) => pattern.exec(line)?.[1] ?? []);
  const products = named(VERIFY_FAILED);
  const failedJobs = lines.flatMap((line) => {
    const said = line.trim();
    if (!said.startsWith(JOB_MARK)) return [];
    // Without how long it took: "🥊 verify (2 seconds)".
    const name = said.slice(JOB_MARK.length).split(" (")[0]?.trim() ?? "";
    return name === "" ? [] : [name];
  });
  // The core's own job is called verify: the products it names say more.
  const jobs = failedJobs.filter(
    (job) => job !== "verify" || products.length === 0,
  );
  return [...new Set([...products, ...jobs])];
}

export function upgradeProblem(error: unknown): UpgradeProblem {
  // Without the colours the hooks print: the page shows the text as it is.
  const full = stripVTControlCharacters(
    error instanceof Error ? error.message : String(error),
  );
  if (error instanceof Slow) return { why: "connection", what: "", full };
  // A check can refuse the commit too, before the hook before a push runs.
  const failed = failedChecks(full);
  if (error instanceof ChecksFailed || failed.length > 0)
    return { why: "checks", what: failed.join(", ") || "pre-push", full };
  // Where git pushed to is not what went wrong.
  const first = full
    .split(/\r?\n/)
    .find((line) => line.trim() !== "" && !line.startsWith("To "));
  return { why: "other", what: first?.trim() ?? "", full };
}
