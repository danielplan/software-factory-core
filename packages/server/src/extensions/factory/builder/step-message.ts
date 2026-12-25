// The first message of one of a card's steps: the pages from the card's copy
// (the project's own on top), the card and its conversation, the facts.

import { join } from "node:path";

import { FACTORY_FOLDER } from "@software-factory/core";

import { typeOf } from "../../../cards/cards.ts";
import { guideFiles } from "../../../skill-folder.ts";
import type { BoardCard } from "./decide.ts";
import { reviewTimeline } from "./decide.ts";
import { firstMessage } from "./first-message.ts";
import { cardText } from "./prompts.ts";
import { readNote } from "./protocol.ts";
import type { StepKind } from "./step-tools.ts";

// A card built before, its pull request open: what was asked since.
const changeAsked = (card: BoardCard) =>
  card.thread.some((m) => readNote(m.body) === "review-ready")
    ? "The card was built before and its pull request is open: the owner asked for a change (their last words). Make that change on the same branch."
    : "";

export function stepMessage({
  step,
  card,
  copy,
  task,
  report = null,
  facts = [],
}: {
  step: StepKind;
  card: BoardCard;
  copy: string;
  task?: { says: string; page?: string };
  report?: string | null;
  facts?: string[];
}): string {
  const bug =
    typeOf(card.labels) === "bug"
      ? "This card is a bug: `docs/bugs.md` beside your page says what that asks of you."
      : "";
  return firstMessage({
    step,
    card,
    copy,
    guide: guideFiles(
      join(copy, FACTORY_FOLDER),
      step === "try" ? "try-it" : "build",
    ),
    cardText: cardText(card, reviewTimeline(card)),
    facts: [...facts, step === "build" ? changeAsked(card) : "", bug],
    ...(task ? { task } : {}),
    report,
  });
}
