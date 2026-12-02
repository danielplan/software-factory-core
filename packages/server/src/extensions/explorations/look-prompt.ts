// A look's guide and first words: the exploration as the store has it now, the
// reviewer's own notes before (to build on, never to repeat) and what it
// the team's house rules and what it kept as it is before, with why
// (review-prompt.ts says how they are put).

import { readFileSync } from "node:fs";
import { join } from "node:path";

import type {
  KobbleStore,
  Review,
  ReviewBy,
  Reviewer,
} from "@software-factory/core";
import { guidesFolder } from "@software-factory/skills";

import { explorationOf } from "./actions.ts";
import { productPicture } from "./product-picture.ts";
import { changedSince, reviewPrompt } from "./review-prompt.ts";
import { decisionsOf, houseRulesOf, reviewsOf } from "./review-files.ts";

// The notes kept for a reason it is told about: the latest ones.
const TURNED_DOWN = 10;

export function lookPrompt(
  on: { store: () => KobbleStore; root: string; project: string },
  exploration: string,
  review: Review,
): string {
  const store = on.store();
  const others = reviewsOf(store, exploration).reviews.filter(
    (one) => one.id !== review.id && one.by === review.by,
  );
  const before = others.filter((one) => one.notes.length > 0);
  const board = store.board(exploration);
  return reviewPrompt({
    exploration: explorationOf(store, exploration),
    board,
    changed: changedSince(board, others.at(-1)?.saw ?? null),
    card: store.card(exploration),
    review,
    root: on.root,
    before,
    rules: houseRulesOf(store)
      .rules.filter(
        (rule) =>
          rule.state === "confirmed" &&
          (rule.by === review.by || rule.by === "all"),
      )
      .map((rule) => rule.text),
    turnedDown: decisionsOf(store)
      .decisions.filter(
        (one) => one.by === review.by && one.act === "kept" && one.reason,
      )
      .slice(-TURNED_DOWN)
      .map((one) => `${one.what} (why: ${one.reason ?? ""})`),
    products: productPicture(on.root, on.project),
  });
}

// Its guide: how it thinks and answers, and for the UI expert its rulebook
// (rules from published sources, cited by id).
const GUIDES: Record<Reviewer, string[]> = {
  ui: ["ui-expert.md", "ui-rulebook.md"],
  tech: ["tech-expert.md"],
  product: ["product-expert.md"],
};

export function lookGuide(by: ReviewBy): string {
  return (by === "test" ? [] : GUIDES[by])
    .map((name) => readFileSync(join(guidesFolder, name), "utf8"))
    .join("\n\n");
}

// It reads the product, the prototype's branch (git show, git diff) and
// the web for what the product cannot tell it; it changes nothing.
export const LOOK_RIGHTS = {
  readOnly: true,
  tools: ["Read", "Grep", "Glob", "Bash", "WebSearch", "WebFetch"],
  deny: [
    "Read(**/.env*)",
    "Bash(git push:*)",
    "Bash(git commit:*)",
    "Bash(git checkout:*)",
    "Bash(git switch:*)",
    "Bash(git reset:*)",
    "Bash(git merge:*)",
    "Bash(rm:*)",
    "Bash(mv:*)",
    "Bash(npm:*)",
    "Bash(npx:*)",
  ],
};
