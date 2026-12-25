// What Doodle's `run_app` tool does, for one exploration, each answering with
// where to build and what is next. A card is named by its id.

import { runsApp, type Thing } from "@software-factory/core";

import { Refused } from "../../refused.ts";
import { readyWords } from "./building.ts";
import type { ExpertInChat } from "./expert.ts";
import type { Makers } from "./makers.ts";
import type { RunApp } from "./run-app-tool.ts";

export function runAppTool(
  id: string,
  on: {
    makers: () => Makers;
    expert: ExpertInChat;
    keyOf: (card: string) => string;
  },
): RunApp {
  const { makers, expert, keyOf } = on;
  return {
    start: async (asked) => {
      // Running it the first time is a first drawing: the Expert looks before.
      if (asked.card) keyOf(asked.card);
      else await expert.asks.gate(id, "drawing");
      const started = await makers().start(id, asked);
      return readyWords(started, started.branch);
    },
    addresses: (card, addresses) => {
      makers().addresses(id, keyOf(card), addresses);
      return [
        `The card ${card} now opens ${String(addresses.length)} addresses, one tap each.`,
        "Build the way in to each, then use `check`: the factory opens every one in a fresh browser and gives you its pictures to compare with the names.",
        "One that does not open its moment is fixed; one that looks the same as another is taken out (list the addresses again without it).",
      ].join(" ");
    },
    check: (card) => makers().check(id, keyOf(card)),
    found: (card, address) => {
      const opens = makers().address(id, keyOf(card), address);
      return `The card ${card} now opens at ${opens}.`;
    },
    data: (asked) => makers().data(id, asked),
  };
}

// The key of the copy a thing on the board runs.
export function keyOfRunning(things: readonly Thing[], card: string): string {
  const thing = things.find((one) => one.id === card);
  if (!thing || !runsApp(thing))
    throw new Refused(`The card ${card} does not run the app.`);
  return thing.key;
}

// The same for Doodle: what is from before is only read.
export function appKey(things: readonly Thing[], card: string): string {
  const key = keyOfRunning(things, card);
  if (things.find((one) => one.id === card)?.kind !== "card")
    throw new Refused(
      `${card} is from before and is only read: run the app on a new card.`,
    );
  return key;
}
