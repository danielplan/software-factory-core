// The builder's pull requests, through the code host in the `code` slot:
// opened once the checks pass, or updated when the card is built again, with
// the card's page; and what the owner asks when one clashes (Resolve).

import { AUTO_FIX_LABEL, RECURRING_LABEL } from "../../../cards/cards.ts";
import type { PullRequests } from "../../../code-host.ts";
import { branchOf } from "../../../cards/cards.ts";
import { markComment, readNote } from "./protocol.ts";
import type { BoardCard } from "./decide.ts";

// What the owner says on a card whose pull request clashes (Resolve), as
// the card goes back to To do: the builder takes it into In progress, brings
// in main and settles the clash on the same branch and pull request.
export const RESOLVE_ASK =
  "Please bring in the latest main and resolve the merge conflicts, keeping what both sides meant.";

// What the owner says on a card when they press Merge and its pull request
// clashes (or GitHub will not merge it as it is): the builder brings in
// main, settles the clash, and merges once every check passes.
export const MERGE_ASK =
  "Please bring in the latest main, resolve the merge conflicts keeping what both sides meant, and merge it once every check passes.";

// The owner's last words on the card are the merge ask.
export function askedToMerge(card: Pick<BoardCard, "thread">): boolean {
  const said = card.thread.findLast((m) => readNote(m.body) === null);
  return said?.body.trim() === MERGE_ASK;
}

// What is said when main was only brought in: that the checks pass on it, or
// that none ran.
function caughtUp(none: string | null, tested: boolean): string {
  if (!tested)
    return "Brought in the newest main; all checks run before it is merged.";
  return none === null
    ? "Brought in the newest main; every check passes on it."
    : `Brought in the newest main; no checks ran on it (${none}).`;
}

// Opens the card's pull request, or updates the one there is; its address.
// Only work whose checks pass gets one, so it is never a draft.
export async function openOrUpdate(
  pullRequests: PullRequests,
  card: Pick<BoardCard, "number" | "title"> &
    Partial<Pick<BoardCard, "labels">>,
  // The card's page, and whether this round built something.
  { page, built }: { page: string; built: boolean },
  // Why no check ran on the card's code, when none did (no-checks.ts).
  none: string | null = null,
  // Whether the checks ran on this code already.
  tested = true,
): Promise<string> {
  const branch = branchOf(card.number);
  const found = await pullRequests.find(branch);
  // Built again: the description stays, and what this round made is said on
  // the pull request.
  if (found?.state === "OPEN") {
    await pullRequests.update(found.number, null, false);
    const comment = (built ? page.trim() : "") || caughtUp(none, tested);
    await pullRequests.comment(found.number, markComment(comment, "fixed"));
    return found.url;
  }
  const body =
    page.trim() || `This builds card #${String(card.number)}, “${card.title}”.`;
  const made = await pullRequests.open({
    branch,
    base: await pullRequests.baseBranch(),
    title: card.title,
    body: `${body}\n\nCloses #${String(card.number)}.`,
    draft: false,
    // Nobody pressed a button for it: said on the pull request too.
    labels: (card.labels ?? []).filter(
      (one) => one === AUTO_FIX_LABEL || one === RECURRING_LABEL,
    ),
  });
  return made.url;
}
