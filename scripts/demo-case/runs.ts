// prototype-only: made-up runs, so History in the demo has a long reason, a
// step where no agent started and a question to show.

import {
  type CardRun,
  runsFileIn,
  saveRuns,
  type StepRun,
} from "../../packages/server/src/extensions/factory/builder/build-runs.ts";

export function addRuns(copies: string, now = new Date()): void {
  const ago = (minutes: number) =>
    new Date(now.getTime() - minutes * 60_000).toISOString();
  const step = (
    name: string,
    outcome: StepRun["outcome"],
    from: number,
    to: number,
    more: Partial<StepRun> = {},
  ): StepRun => ({
    step: name,
    outcome,
    at: ago(from),
    ended: ago(to),
    note: null,
    ...more,
  });
  const agent = (name: string, from: number, to: number) => ({
    parts: [{ what: "agent" as const, name, at: ago(from), ended: ago(to) }],
  });
  const run = (card: number, steps: StepRun[]): CardRun => ({
    card,
    id: `made-up-${String(card)}`,
    started: steps[0]?.at ?? ago(0),
    ended: steps.at(-1)?.ended ?? null,
    steps,
    agentsNoted: true,
  });
  saveRuns(
    runsFileIn(copies),
    [
      run(93, [
        step("implement", "stopped", 190, 178, {
          ...agent("build", 190, 178),
          reason: "owner-decision",
          note: "Should the filter stay after signing out? (made-up example)",
        }),
      ]),
      run(92, [
        step("check-feature", "stopped", 95, 94, {
          reason: "environment",
          parts: [{ what: "products", at: ago(95), ended: ago(94) }],
          note: "The app in the card's copy did not start: a package is missing. (made-up example)",
        }),
      ]),
      run(91, [
        step("implement", "passed", 62, 31, agent("build", 62, 31)),
        step("check-feature", "stopped", 30, 12, {
          ...agent("try", 30, 12),
          reason: "proof",
          note: [
            "Something is not proven yet. (made-up example)",
            "Not tried: the basket on a second visit. The app had no saved basket to open, so nobody saw whether it comes back.",
            "Missing: a picture of the phone screen after saving.",
            "To finish: put a saved basket into the made-up data and try the second visit again.",
          ].join("\n\n"),
        }),
      ]),
    ],
    now,
  );
}
