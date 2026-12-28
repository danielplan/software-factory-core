// What the talk with Doodle has to do with things on the board beside its
// own tools: a change to it, and a thing Doodle names to point at.

import { drawableLook, type KobbleStore } from "@software-factory/core";

import { saveBoardBy } from "../../kobble/logged-store.ts";
import { Refused } from "../../refused.ts";
import { type Act, applyAct } from "./board-acts.ts";
import { completed } from "./board-things.ts";
import { explorationOf } from "./actions.ts";
import type { Makers } from "./makers.ts";
import { checkNewPieces } from "./new-pieces.ts";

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

// A change to the board, by the kobold or a person, saved; what
// it did.
export function boardActed(
  on: {
    store: KobbleStore;
    maker: Makers | null;
  },
  id: string,
  act: Act,
  by: "kobold" | "person",
): string {
  const before = completed(explorationOf(on.store, id), on.store.board(id));
  const done = applyAct(before, act, by);
  if (act.act === "remove") on.maker?.release(id, act.id);
  saveBoardBy(on.store, id, done.board, by);
  return done.said;
}

// A drawing in HTML Doodle makes keeps the product's look with it, so its
// frame shows it as the product looks (design-words.ts). The last gate: every
// token goes through core's rule, so a drawing the board would refuse for a
// token is never saved. A piece marked new (data-new) is held to the product's
// look too, so it fits the real pieces around it (new-pieces.ts).
export function drawnLikeTheProduct(
  act: Act,
  look: Record<string, string>,
): Act {
  const drawing = "drawing" in act ? act.drawing : undefined;
  if (drawing?.form !== "html") return act;
  checkNewPieces(drawing.html, look);
  // The product's look when it has one, else what the drawing came with.
  const tokens = drawableLook(
    Object.keys(look).length > 0 ? look : (drawing.tokens ?? {}),
  );
  if (Object.keys(tokens).length === 0 && !drawing.tokens) return act;
  return { ...act, drawing: { ...drawing, tokens } } as Act;
}

// What puts a new question to the team by being drawn: a table of ways, or a
// sketch with a control of its own (ways side by side are picked together).
export const asksTheTeam = (act: Act) =>
  act.act === "choice" ||
  (act.act === "drawing" &&
    !act.way &&
    act.drawing.form === "html" &&
    act.drawing.interactive === true);
