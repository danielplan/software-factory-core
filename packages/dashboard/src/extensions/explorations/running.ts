// What runs the app on a board: a card with a copy of the code, or a
// prototype of before (the server's same rule: core's kobble/running.ts).

import type { ExplorationPage } from "@/api/client";

type Thing = ExplorationPage["board"]["things"][number];
type Card = Extract<Thing, { kind: "card" }>;
type Prototype = Extract<Thing, { kind: "prototype" }>;

// A card has none of a prototype's lanes and variants.
export type AppCard = Card & {
  key: string;
  branch: string;
  name?: undefined;
  variants?: undefined;
  variant?: undefined;
};
export type Running = Prototype | AppCard;

export function isAppCard(thing: Thing): thing is AppCard {
  return thing.kind === "card" && Boolean(thing.key && thing.branch);
}

export function runsApp(thing: Thing): thing is Running {
  return thing.kind === "prototype" || isAppCard(thing);
}
