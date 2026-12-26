// The first message of one of a card's steps: the pages from the card's copy
// (the project's own on top), the card and its conversation, the facts.

import { join } from "node:path";

import { type Available, FACTORY_FOLDER } from "@software-factory/core";

import { typeOf } from "../../../cards/cards.ts";
import { guideFiles } from "../../../skill-folder.ts";
import type { BoardCard } from "./decide.ts";
import { reviewTimeline } from "./decide.ts";
import { firstMessage, guideFolderOf } from "./first-message.ts";
import { productsBuilt } from "./products-built.ts";
import { cardText } from "./prompts.ts";
import { readNote } from "./protocol.ts";
import type { StepKind } from "./step-tools.ts";

// A card built before, its pull request open: what was asked since.
const changeAsked = (card: BoardCard) =>
  card.thread.some((m) => readNote(m.body) === "review-ready")
    ? "The card was built before and its pull request is open: the owner asked for a change (their last words)."
    : "";

export function stepMessage({
  step,
  card,
  copy,
  available,
  task,
  report = null,
  facts = [],
}: {
  step: StepKind;
  card: BoardCard;
  copy: string;
  // The kits the factory knows, for the products' pages.
  available: Available;
  task?: { says: string };
  report?: string | null;
  facts?: string[];
}): string {
  const bug = typeOf(card.labels) === "bug" ? "This card is a bug." : "";
  const built = productsBuilt(copy, available, guideFolderOf(copy, step));
  return firstMessage({
    step,
    card,
    copy,
    guide: guideFiles(
      join(copy, FACTORY_FOLDER),
      step === "try" ? "try-it" : "build",
    ),
    cardText: cardText(card, reviewTimeline(card)),
    facts: [
      built.fact,
      ...facts,
      step === "build" ? changeAsked(card) : "",
      bug,
    ],
    beside: built.beside,
    ...(task ? { task } : {}),
    report,
  });
}
