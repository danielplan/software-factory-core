// What runs the app on a board: a card with a copy of the code, or a
// prototype of before (read only).

import type { Thing } from "./schemas.ts";

type Card = Extract<Thing, { kind: "card" }>;
type Prototype = Extract<Thing, { kind: "prototype" }>;
// A card has none of a prototype's lanes and variants.
type NoLanes = {
  name?: undefined;
  difference?: undefined;
  variants?: undefined;
  variant?: undefined;
  states?: undefined;
  leftOut?: undefined;
  workedOn?: undefined;
  startsFrom?: undefined;
};

export type Running =
  | Prototype
  | (Card & { key: string; branch: string; tests: string[] } & NoLanes);

export function runsApp(thing: Thing): thing is Running {
  if (thing.kind === "prototype") return true;
  return thing.kind === "card" && Boolean(thing.key && thing.branch);
}

export function runningName(thing: Running): string {
  return thing.kind === "card" ? thing.title : thing.name;
}
