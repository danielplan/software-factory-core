// The plan in the conversation (plan-text.ts): the kobold's plan tool
// (card-tools.ts), writing a passage and answering with the plan as the
// kobold reads it, and what a person writes in it.

import { askOverMinutes, type KobbleStore } from "@software-factory/core";

import type { PastBuild } from "../../plugs/work.ts";
import { cardRefs, planReading, withEstimate } from "./card.ts";
import { Refused } from "../../refused.ts";
import { thingOf } from "./board-things.ts";
import type { CardTools } from "./card-tools.ts";
import { pastBuildsText } from "./estimate.ts";
import {
  type Change,
  changed,
  NO_PLAN_CARD,
  personsLines,
  planNow,
  quoted,
  savePlan,
} from "./plan-text.ts";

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
    plan: async ({ change, theyAsked, estimate, parts }) => {
      on.beforeAsk();
      const store = on.store();
      if (change) writeInPlan(store, id, change, theyAsked === true);
      const estimating = estimate !== undefined || parts !== undefined;
      if (estimating) {
        const card = store.card(id) ?? NO_PLAN_CARD;
        store.saveCard(
          id,
          withEstimate(
            card,
            estimate === undefined ? (card.estimate ?? null) : estimate,
            parts ?? card.parts ?? [],
          ),
        );
      }
      on.onChange();
      // What to estimate by comes with the answer until there is an estimate.
      const known = store.card(id)?.estimate;
      const by = estimating || !known ? [await pastBuilds()] : [];
      return [planReading(store, id), ...by].join("\n\n");
    },
  };
}

// Doodle's change of a passage, refused when it would take out what a person
// wrote without their say, quote what somebody said, or point at no card.
function writeInPlan(
  store: KobbleStore,
  id: string,
  change: Change,
  theyAsked: boolean,
): void {
  const before = planNow(store, id);
  const next = changed(before, change);
  const theirs = personsLines(store.card(id)?.history ?? [], before);
  const gone = theirs.filter((line) => !next.includes(line));
  if (gone.length > 0 && !theyAsked)
    throw new Refused(
      `A person wrote “${gone.join("”, “")}” in the plan: ask them in the talk, and change it only after they said so (theyAsked).`,
    );
  const said = store.get("explorations", id)?.heard.map((one) => one.text);
  const quote = quoted(change.text, said ?? []);
  if (quote)
    throw new Refused(
      `“${quote}” is word for word what somebody said, and the plan may be read by anybody: say it in your own words.`,
    );
  const board = store.board(id);
  for (const card of cardRefs(change.text)) thingOf(board, card);
  savePlan(store, id, next, "kobold");
}

// A person wrote in the plan: saved as theirs, and what the kobold hears.
export function personWrotePlan(
  store: KobbleStore,
  id: string,
  text: string,
): string {
  savePlan(store, id, text, "person");
  return "they changed the plan themselves: read it";
}
