// Where a started card is, in words, and whether this computer is building it
// right now (the one card that moves). Kept apart from the component so it is
// checked on its own.

import type { TFunction } from "i18next";

import type { FactoryCard } from "../../api/schemas/factory.ts";
import { whereBuilt } from "./sign-look.ts";

// This factory's own job is on the card (`job`: what it does now, "" before
// its first step; null without one) and the card builds: not held, paused,
// asking or stuck, and not another computer's.
export function buildsHere(card: FactoryCard, job: string | null): boolean {
  if (job === null) return false;
  const sign = card.sign;
  return !sign || (sign.here && sign.state === "building");
}

// The card's line: "On fedora" while in Building, "Started on fedora" back in
// To do, none for a card never started. The hover adds the account.
export function whereLine(
  card: FactoryCard,
  here: boolean,
  t: TFunction,
): { words: string; title: string } | null {
  const started = card.sign ? null : card.startedOn;
  const where =
    card.sign ??
    (here ? { here: true, computer: null, account: null } : started);
  if (!where) return null;
  const computer = where.computer ?? "";
  const elsewhere = computer ? "computer" : "elsewhere";
  const which = where.here ? "here" : elsewhere;
  const key = where === started ? "startedOn" : "on";
  return {
    words: t(`factory.where.${key}.${which}`, { computer }),
    title: whereBuilt(where, t),
  };
}
