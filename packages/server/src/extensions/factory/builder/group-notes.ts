// What a card says once its group is through (merge-group.ts): merged, with
// its own page and Try it's word, or why nothing was merged.

import { run } from "@software-factory/core";

import { readRuns } from "./build-runs.ts";
import type { BoardCard } from "./decide.ts";
import { comparedWithChecked, keptPage } from "./merge-step.ts";
import type { MergeParts } from "./merge-run.ts";
import { builtWords, uncheckedReason } from "./no-checks.ts";
import { markComment } from "./protocol.ts";

type Merged = {
  card: BoardCard;
  url: string;
  // The other cards it was tested with, as words ("#12 and #14").
  together: string;
  // The working copy, still on the commit that was tested.
  copy: string;
  base: string;
  // Main before the group, and after.
  was: string;
  merged: string;
};

export async function noteMerged(parts: MergeParts, done: Merged) {
  const { options } = parts;
  const { card, url, copy } = done;
  const changed = (
    await run("git", ["-C", copy, "diff", "--name-only", done.was, "HEAD"])
  )
    .split("\n")
    .filter((line) => line.trim() !== "");
  const none = uncheckedReason(copy, options.available, changed);
  const { says, advice } = builtWords(none);
  const word = options.runs
    ? readRuns(options.runs).findLast(
        (one) => one.card === card.number && one.kept?.word,
      )?.kept?.word
    : undefined;
  const kept = await keptPage(
    { card, codeHost: options.codeHost, word: () => word },
    copy,
  );
  const note = await comparedWithChecked(
    { cards: options.cards, card },
    copy,
    done.merged,
    url,
  );
  await options.cards.move(card.number, "done");
  await options.cards.comment(
    card.number,
    markComment(
      [
        `${says}. ${url} is merged: Try it says it works, or you pressed Merge.${advice}`,
        `Tested together with ${done.together}.`,
        note,
        kept,
      ]
        .filter(Boolean)
        .join(" "),
      "merged",
    ),
  );
}

export async function noteLeft(
  { options }: MergeParts,
  card: BoardCard,
  why: string,
): Promise<void> {
  if (card.stage === "doing") await options.cards.move(card.number, "review");
  await options.cards.comment(
    card.number,
    markComment(
      `Nothing was merged. ${why}. Press **Merge** to try again.`,
      "failed",
    ),
  );
}

// A card stopped while its group ran. One still in In progress is taken to
// Review by its own stopped job (merge-queue.ts), which says it there.
export async function noteStopped(
  { options }: MergeParts,
  card: BoardCard,
): Promise<void> {
  if (card.stage === "doing") return;
  await options.cards.comment(
    card.number,
    markComment("Stopped, as you asked: nothing was merged.", "held"),
  );
}
