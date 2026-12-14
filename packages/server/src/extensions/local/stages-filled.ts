// Which stages of a board kept on this computer have a card (the
// environment's check wants every column of the Factory page to show
// something, decision 0083). The cards are this extension's records.

import { existsSync } from "node:fs";
import { join } from "node:path";

import { KobbleStore } from "@software-factory/core";

export function stagesWithCards(factory: string): string[] {
  if (!existsSync(join(factory, "kobble"))) return [];
  return [
    ...new Set(new KobbleStore(factory).all("cards").map((card) => card.stage)),
  ];
}
