// The builder is stuck on a card (a question, or it gave up): it says why,
// and the card waits in Backlog, marked stuck, for the owner. When it gave
// up, what it did so far stays in the factory's copy, on the card's branch,
// never pushed while its checks fail.

import { branchOf, type Cards } from "../../../cards/cards.ts";
import type { CodeHost } from "../../../code-host.ts";
import { changedFiles, failedChecksSection } from "./checks.ts";
import type { BoardCard } from "./decide.ts";
import { markComment, type Note } from "./protocol.ts";

// How the owner lets the builder try again on a card it gave up on.
const HAND_BACK =
  "The card waits in **Backlog**, marked stuck: write a hint here (or on the Factory page) and move it to **To do** to let the builder try again.";

export async function stuckOn(
  cards: Cards,
  number: number,
  text: string,
  note: Note,
): Promise<void> {
  await cards.comment(number, markComment(text, note));
  await cards.markStuck?.(number, true);
  await cards.move(number, "backlog");
}

// The builder gave up, with what is wrong (the failing checks' report, when
// they are why).
export async function giveUp(
  options: { cards: Cards; codeHost: CodeHost },
  card: BoardCard,
  at: { build: () => Promise<{ path: string }> },
  why: { text: string; note: Note; report?: string },
): Promise<void> {
  const { text, note, report } = why;
  const copy = await at.build();
  const base = await options.codeHost.baseBranch();
  const changed = (await changedFiles(copy.path, base)).length > 0;
  const failed =
    report === undefined ? "" : `\n\n${failedChecksSection(report)}`;
  const kept = changed
    ? `What it did so far stays in the factory's copy, on the branch \`${branchOf(card.number)}\`: it is not pushed while its checks do not pass.`
    : "It changed nothing yet.";
  await stuckOn(
    options.cards,
    card.number,
    `${text}${failed}\n\n${kept}\n\n${HAND_BACK}`,
    note,
  );
}
