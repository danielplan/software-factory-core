// What the talk with Doodle has to do with things on the board beside its
// own tools: a new choice about how it works behind the screens (a moment
// for the Expert), and a thing Doodle names to point at.

import {
  type Board,
  drawableLook,
  type KobbleStore,
} from "@software-factory/core";

import { Refused } from "../../refused.ts";
import { type Act, applyAct } from "./board-acts.ts";
import { completed } from "./board-things.ts";
import { explorationOf } from "./actions.ts";
import type { ExpertInChat } from "./expert.ts";
import type { Makers } from "./makers.ts";

// A tech choice just drawn: one whose options differ in how it works
// behind the screens (data, sign-in, payments, outside services); none
// when no new one was.
export function techChoiceDrawn(before: Board, after: Board): string | null {
  return (
    after.things.find(
      (one) =>
        one.kind === "choice" &&
        one.area === "tech" &&
        !before.things.some((was) => was.id === one.id),
    )?.id ?? null
  );
}

// A thing the kobold names (to point at it): refused when it is not on the
// board.
export function onTheBoard(
  store: KobbleStore,
  exploration: string,
  thing: string,
): void {
  const found = store.get("explorations", exploration);
  if (!found) throw new Refused(`There is no exploration “${exploration}”.`);
  if (
    !completed(found, store.board(exploration)).things.some(
      (one) => one.id === thing,
    )
  )
    throw new Refused(`There is no thing “${thing}” on the board.`);
}

// A change to the board, by the kobold, a person or the Expert, saved; what
// it did. A tech choice drawn by the kobold or a person is a moment for the
// Expert.
export function boardActed(
  on: {
    store: KobbleStore;
    expert: ExpertInChat;
    maker: Makers | null;
  },
  id: string,
  act: Act,
  by: "kobold" | "person" | "expert",
): string {
  const before = completed(explorationOf(on.store, id), on.store.board(id));
  const done = applyAct(before, act, by);
  if (act.act === "remove") on.maker?.release(id, act.id);
  on.store.saveBoard(id, done.board);
  const choice = techChoiceDrawn(before, done.board);
  if (choice && by !== "expert")
    on.expert.moment(id, { kind: "choice", choice }, `choice:${choice}`);
  return done.said;
}

// A drawing in HTML Doodle makes keeps the product's look with it, so its
// frame shows it as the product looks (design-words.ts). The last gate: every
// token goes through core's rule, so a drawing the board would refuse for a
// token is never saved.
export function drawnLikeTheProduct(
  act: Act,
  look: Record<string, string>,
): Act {
  const drawing = "drawing" in act ? act.drawing : undefined;
  if (drawing?.form !== "html") return act;
  // The product's look when it has one, else what the drawing came with.
  const tokens = drawableLook(
    Object.keys(look).length > 0 ? look : (drawing.tokens ?? {}),
  );
  if (Object.keys(tokens).length === 0 && !drawing.tokens) return act;
  return { ...act, drawing: { ...drawing, tokens } } as Act;
}

// Doodle's act that is a drawing for the first time: a new drawing or a
// choice (the ways to pick from). A first prototype is the prototype
// tool's start (prototype-acts.ts); the Expert asks before either.
export function startsDrawing(act: Act): boolean {
  return act.act === "drawing" || act.act === "choice";
}
