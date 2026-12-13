// The plan card in the conversation (card.ts): the kobold's plan tool
// (card-tools.ts), saving the card and answering with it as the kobold
// reads it, and what a person does to a line of it.

import {
  askOverMinutes,
  type KobbleStore,
  type PlanCard,
} from "@software-factory/core";

import type { PastBuild } from "../../plugs/work.ts";
import {
  cardText,
  EMPTY_CARD,
  type LineAct,
  lineAct,
  lineWords,
  withEstimate,
  writeLines,
} from "./card.ts";
import type { CardTools } from "./card-tools.ts";
import { pastBuildsText } from "./estimate.ts";

// What the card tools read besides the store: the last cards the builder
// built (the Factory's plug), to estimate by.
export type CardSources = { pastBuilds?: () => Promise<PastBuild[]> };

export function cardTools(
  on: CardSources & {
    id: string;
    root?: string;
    store: () => KobbleStore;
    onChange: () => void;
    // Refused after the question box was used in the same answer.
    beforeAsk: () => void;
  },
): CardTools {
  const { id } = on;
  const card = () => on.store().card(id) ?? EMPTY_CARD;
  const pastBuilds = async () => {
    const past = await (on.pastBuilds?.() ?? Promise.resolve([]));
    const limit = askOverMinutes(on.root ?? "");
    return [
      pastBuildsText(past),
      limit > 0
        ? `The team's limit for one card: ${String(limit)} minutes.`
        : "The team set no limit for one card.",
    ].join("\n");
  };
  return {
    plan: async ({ area, lines, remove, estimate, parts }) => {
      on.beforeAsk();
      let next = area ? writeLines(card(), area, lines, remove) : card();
      const estimating = estimate !== undefined || parts !== undefined;
      if (estimating)
        next = withEstimate(
          next,
          estimate === undefined ? (next.estimate ?? null) : estimate,
          parts ?? next.parts ?? [],
        );
      on.store().saveCard(id, next);
      on.onChange();
      // What to estimate by comes with the answer until there is an estimate.
      const by = estimating || !next.estimate ? [await pastBuilds()] : [];
      return [cardText(next), ...by].join("\n\n");
    },
  };
}

// A person agreed to lines or questioned one: the card saved, and what
// they did in words the kobold hears.
export function cardActDone(
  store: KobbleStore,
  id: string,
  act: LineAct,
): string {
  const card = store.card(id) ?? EMPTY_CARD;
  store.saveCard(id, lineAct(card, act));
  return lineWords(card, act);
}
