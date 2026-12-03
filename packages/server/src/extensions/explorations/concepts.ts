// Concepts already explained: the concept cards on the other explorations'
// boards, so the kobold does not explain one twice (a concept card is put on
// the board the first time an idea comes up the team may not know).

import type { Board, KobbleStore } from "@software-factory/core";

import { newId } from "./board-things.ts";

export type ConceptAct = {
  act: "concept";
  title: string;
  what: string;
  here: string;
};

// A new concept card, its words trimmed (who put it there is added by the
// board's acts).
export function newConcept(board: Board, act: ConceptAct) {
  return {
    id: newId(board, "concept"),
    kind: "concept" as const,
    title: act.title.trim(),
    what: act.what.trim(),
    here: act.here.trim(),
  };
}

export function explainedElsewhere(store: KobbleStore, id: string): string[] {
  const titles = store
    .all("explorations")
    .filter((one) => one.id !== id)
    .flatMap((one) =>
      store
        .board(one.id)
        .things.flatMap((thing) =>
          thing.kind === "concept" ? [`${thing.title} (${one.id})`] : [],
        ),
    );
  return [...new Set(titles)];
}

// The line Doodle reads with each turn, or nothing when none was explained.
export function explainedLine(store: KobbleStore, id: string): string[] {
  const titles = explainedElsewhere(store, id);
  return titles.length > 0
    ? [
        `(Concepts already explained in other explorations, not to explain again: ${titles.join("; ")}.)`,
      ]
    : [];
}
