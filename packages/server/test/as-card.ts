// A test board's prototype of before, made a card that runs the app: what
// Doodle can build on (the old one is only read).

import type { KobbleStore } from "@software-factory/core";

export function asCard(store: KobbleStore, exploration: string, id: string) {
  const board = store.board(exploration);
  store.saveBoard(exploration, {
    ...board,
    things: board.things.map((one) => {
      if (one.id !== id || one.kind !== "prototype") return one;
      const { name, difference, ...app } = one;
      const version = {
        title: name,
        content: difference,
        format: "md" as const,
        at: "2026-12-25T10:00:00Z",
        by: "kobold" as const,
      };
      delete app.variants;
      delete app.variant;
      delete app.states;
      return {
        ...app,
        kind: "card" as const,
        title: name,
        versions: [version],
        shown: 0,
      };
    }),
  });
}
