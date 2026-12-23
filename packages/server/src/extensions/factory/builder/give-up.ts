// What a card says when the builder gave up on it and left it in Backlog,
// stuck: why, what happened to the work so far, and how to hand it back.

import { branchOf } from "../../../cards/cards.ts";
import { failedChecksSection } from "./check-report.ts";

// How the owner lets the builder try again on a card it gave up on.
export const HAND_BACK =
  "The card waits in **Backlog**, marked stuck: write a hint here (or on the Factory page) and move it to **To do** to let the builder try again.";

// `changed`: the branch has work of its own; `report`: the failed
// checks' report, kept with the card (none: the text has what failed).
export function giveUpText(
  number: number,
  changed: boolean,
  text: string,
  report: string | null,
): string {
  const failed = report === null ? "" : `\n\n${failedChecksSection(report)}`;
  const kept = changed
    ? `What it did so far is saved, and the next build carries on from it, on any computer. The branch \`${branchOf(number)}\` is not pushed while its checks do not pass.`
    : "It changed nothing yet.";
  return `${text}${failed}\n\n${kept}\n\n${HAND_BACK}`;
}
