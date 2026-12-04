// A prototype's variants as cards of their own on the board, while there
// are two or more to compare: each its own node (`<prototype id>~<key>`),
// dragged on its own and kept where a person put it (`variantPlaces`).
// Until then they hang under the prototype's card, side by side, a gap
// between them: the layout places the prototype's card with room for them
// below. An arrow into the prototype (from the choice its variants answer)
// leads into each variant's card instead. Plain rules, so they are checked.

import type { Edge } from "@xyflow/react";

import type { ExplorationPage } from "../../../api/client.ts";

import { type Made, VARIANT_WIDTH } from "./variant-cards.ts";
import { trailOf } from "./version-trail.ts";

type Thing = ExplorationPage["board"]["things"][number];
type Point = { x: number; y: number };

// The gap between the prototype's card and its variants' cards, and
// between two variants' cards.
export const BELOW = 40;
export const BESIDE = 24;

export const variantCardId = (prototype: string, key: string) =>
  `${prototype}~${key}`;

// The thing a card is of: the prototype, for a variant's card.
export const thingIdOf = (card: string) => card.replace(/~[A-Z]$/, "");

// The variants that are cards of their own: none with one way only.
export function variantsApart(thing: Thing): { key: string }[] {
  if (thing.kind !== "prototype") return [];
  const variants = thing.variants ?? [];
  return variants.length > 1 ? variants : [];
}

// An arrow into a prototype whose variants are cards: one into each.
export function variantEdges(edges: Edge[], things: Thing[]): Edge[] {
  const apart = new Map(
    things.map((thing) => [thing.id, variantsApart(thing)] as const),
  );
  return edges.flatMap((edge) => {
    const variants = apart.get(edge.target) ?? [];
    if (variants.length === 0) return [edge];
    return variants.map((one) => ({
      ...edge,
      id: `${edge.id}~${one.key}`,
      target: variantCardId(edge.target, one.key),
      label: one.key,
    }));
  });
}

// What the layout places: every card but the variants' cards nobody
// moved, which hang under their prototype's card; that card is as big as
// it and them together, and an arrow into one of them is into it.
type LaidBox = {
  id: string;
  width: number;
  height: number;
  place: Point | null;
};

export function forLayout<B extends LaidBox>(
  boxes: B[],
  arrows: Edge[],
): { boxes: B[]; arrows: Edge[] } {
  const hanging = new Map<string, B[]>();
  for (const box of boxes) {
    const owner = thingIdOf(box.id);
    if (owner === box.id || box.place) continue;
    hanging.set(owner, [...(hanging.get(owner) ?? []), box]);
  }
  const hangs = (id: string) =>
    id !== thingIdOf(id) &&
    (hanging.get(thingIdOf(id)) ?? []).some((box) => box.id === id);
  const laid = boxes
    .filter((box) => !hangs(box.id))
    .map((box) => {
      const under = hanging.get(box.id) ?? [];
      if (under.length === 0) return box;
      const row = under.reduce((sum, one) => sum + one.width + BESIDE, -BESIDE);
      const tallest = Math.max(...under.map((one) => one.height));
      return {
        ...box,
        width: Math.max(box.width, row),
        height: box.height + BELOW + tallest,
      };
    });
  const seen = new Set<string>();
  const moved = arrows
    .map((arrow) => ({
      ...arrow,
      source: hangs(arrow.source) ? thingIdOf(arrow.source) : arrow.source,
      target: hangs(arrow.target) ? thingIdOf(arrow.target) : arrow.target,
    }))
    .filter((arrow) => {
      const key = `${arrow.source}>${arrow.target}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  return { boxes: laid, arrows: moved };
}

// Where a variant's card nobody moved goes: under its prototype's card
// (right of its earlier versions), in the order of the variants.
export function hangingPlace(
  made: Made,
  key: string,
  card: { position: Point; height: number },
): Point {
  const at = Math.max(
    0,
    variantsApart(made).findIndex((one) => one.key === key),
  );
  return {
    x:
      card.position.x + trailOf(made, "").width + at * (VARIANT_WIDTH + BESIDE),
    y: card.position.y + card.height + BELOW,
  };
}
