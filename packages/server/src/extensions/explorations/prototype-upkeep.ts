// The prototype setup the factory keeps (decision 0055): the start command,
// the demo every prototype starts from, the reset command behind Start over,
// and that the board can show a
// prototype (signed in, in its frame, on the page the change is on). What is
// missing or in the way becomes one card for the builder, in To do: the
// factory keeps its own setup working, through a pull request like any card.
// One at a time: while one is open, nothing more is filed.

import { findProducts } from "@software-factory/core";
import { allKits } from "@software-factory/kits";

import type { Cards } from "../../cards/cards.ts";
import { companyOf } from "../../prototypes/copies.ts";

export const UPKEEP_TITLE = "Keep the prototype setup working";

// What the setup lacks, in plain words; null when nothing is missing or the
// project has nothing to show in a prototype (no product with a screen).
export function setupMissing(root: string): string | null {
  const withScreen = findProducts(root).products.some(
    (product) =>
      product.screen ??
      allKits.some((kit) => kit.kind === product.kind && kit.screen),
  );
  if (!withScreen) return null;
  const prototype = companyOf(root).prototype;
  if (!prototype?.start)
    return "The project has no prototype start command yet.";
  if (!prototype.demo)
    return "The project names no demo every prototype starts from (`prototype.demo`).";
  if (!prototype.reset)
    return "The project has no prototype reset command yet (`prototype.reset`), so a prototype cannot start over.";
  return null;
}

// The card's text: what the setup must do, and why it is filed now.
export function upkeepText(why: string): string {
  return [
    `The factory keeps a prototype setup for this project (decision 0055), and it needs work: ${why}`,
    "What it must do, for every product with a screen:",
    "- **Start**: `prototype.start` in `factory/factory.json` starts a prototype in its own copy, on a free port, and prints `FACTORY_URL=<address>` once the page answers (Kobble's guide: `prototype-start.md`).",
    "- **Demo**: `prototype.demo` names where the project keeps the demo every prototype starts from: every part people see set up, a few made-up rows each (saying they are made up), a made-up person signed in. The start command builds the prototype's data from it.",
    [
      "- **Reset**: `prototype.reset` in `factory/factory.json` starts a prototype again with its data made again from the demo (a fresh database, the demo's rows made again),",
      "exactly as `start` does otherwise, printing `FACTORY_URL=<address>` too.",
      "Start over on the board stops the prototype and runs it in the place of `start`, so a team can watch a flow again from its first second.",
    ].join(" "),
    "- **Signed in on every page**: the board opens a prototype on the page the change is on, with no cookies of its own: no sign-in page on the way.",
    '- **Shown in the board**: the board shows the prototype in a frame of another address; a "never in a frame" rule (`X-Frame-Options`, `frame-ancestors`) is left out, for prototypes only.',
    "Only for prototypes: the app's own code keeps its sign-in and its frame rule. Done when a prototype started from main opens on a page behind the sign-in, signed in, and shows in the board.",
  ].join("\n\n");
}

// What filing knows between calls: the filing under way, so two reasons
// heard at once (two prototypes failing as the factory starts) are filed
// one after the other, and the card it filed last, open until the board
// lists it done (the board's list can lag a moment behind a new card).
// One factory got two cards for one failure, two seconds apart.
export type UpkeepMemory = { queue: Promise<unknown>; filed: number | null };

export const newUpkeepMemory = (): UpkeepMemory => ({
  queue: Promise.resolve(),
  filed: null,
});

const shared = newUpkeepMemory();

// Files the card, unless one is open already; its number, or null.
export function fileUpkeep(
  cards: Cards,
  why: string,
  memory: UpkeepMemory = shared,
): Promise<number | null> {
  const filing = memory.queue.then(async () => {
    const listed = await cards.list();
    const open = listed.find(
      (card) => card.title === UPKEEP_TITLE && card.stage !== "done",
    );
    if (open) return null;
    const filed = memory.filed;
    if (filed !== null && !listed.some((card) => card.number === filed))
      return null;
    const card = await cards.create(UPKEEP_TITLE, upkeepText(why), "todo");
    memory.filed = card.number;
    return card.number;
  });
  memory.queue = filing.catch(() => undefined);
  return filing;
}

// What is in the way of the prototype setup, as a card for the builder.
// Nothing, without a board, or while none is connected yet (a demo project
// a prototype runs on has none): asking for the board must never stop the
// factory that asks.
export function upkeepOf(
  cards?: () => Cards,
  memory: UpkeepMemory = shared,
): (why: string) => void {
  return (why) => {
    if (cards)
      void Promise.resolve()
        .then(() => fileUpkeep(cards(), why, memory))
        .catch(() => undefined);
  };
}

// Once the factory runs, a setup that lacks its start or its demo is a card
// too: made at setup, kept after.
export function checkSetup(options: {
  root: string;
  cards: () => Cards;
  memory?: UpkeepMemory;
}) {
  const why = setupMissing(options.root);
  if (why) upkeepOf(options.cards, options.memory)(why);
}
