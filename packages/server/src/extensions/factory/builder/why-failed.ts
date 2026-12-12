// Why a build line ended on a step that failed for good (its rounds of
// fixing or sending back ran out), in the words the card gets when the
// builder gives up on it.

import type { PlacedStep } from "@software-factory/core";

import { FIX_ROUNDS } from "./checks.ts";
import type { Note } from "./protocol.ts";

export function whyFailed(walked: { step: PlacedStep; report: string }): {
  text: string;
  note: Note;
  // The failed checks' report, kept with the card; none when the text has it.
  report: string | null;
} {
  const { step, report } = walked;
  const checks = step.fixes?.step === "checks" || step.id === "checks";
  if (step.id === "sync")
    return {
      text: `Bringing main in still clashes after the rounds of settling it (main kept moving, or the clash needs a person):\n\n${report}`,
      note: "failed",
      report: null,
    };
  if (checks)
    return {
      text: `The work is built, but the checks still fail after ${String(FIX_ROUNDS)} rounds of fixing.`,
      note: "checks-failed",
      report,
    };
  return {
    text: `${step.name} still finds the work does not do what the card asks, after the rounds it may send it back.`,
    note: "failed",
    report,
  };
}
