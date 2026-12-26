// What failed checks said, in words for the builder and the card: the lines
// that name what failed, then each check's last lines.

import type { CheckResult } from "./checks.ts";

const TAIL = 30;
const FAILED_LINES = 40;
// A line that tells what failed, in the usual test and check tools' words.
export const FAILING = /✘|✖|×|\bfail(ed|ing|s|ure)?\b|\berror\b|\bnot ok\b/i;

export function reportOf(failed: CheckResult[]): string {
  return failed
    .map((r) => {
      const took =
        r.ms !== undefined && r.ms >= 1000
          ? ` (${String(Math.round(r.ms / 1000))} s)`
          : "";
      return `### ${r.name}: \`${r.command}\` failed${took}\n\n\`\`\`\n${shownOutput(r.output)}\n\`\`\``;
    })
    .join("\n\n");
}

// What a failed check said: the lines that name what failed, then its last
// lines (a test tool's summary), without saying a line twice.
export function shownOutput(output: string): string {
  const lines = output.trimEnd().split("\n");
  const tail = lines.slice(-TAIL);
  const failing = lines
    .slice(0, -TAIL)
    .filter((line) => FAILING.test(line))
    .slice(0, FAILED_LINES);
  return [...failing, ...(failing.length > 0 ? ["…"] : []), ...tail].join("\n");
}

// What fails, said on the card when the builder gives up.
export function failedChecksSection(report: string): string {
  return `## The checks fail

The factory ran the checks on this computer and gave the failures to the builder to fix, three rounds. These still fail, so this pull request is a **draft** until they pass: do not merge it yet.

${report}`;
}
