// Where a started card is, in words, and whether this computer is building it
// right now (the one card that moves). Kept apart from the component so it is
// checked on its own.

import type { TFunction } from "i18next";

import {
  CLAUDE_UNREACHABLE,
  MERGE_GOES_FIRST,
} from "../../../../core/src/agents/activity.ts";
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

// What Bolt says on the card: the newest line. The stream's comes first, since
// the board is not read again for each line; the board's own until it sends.
export function boltWords(
  live: string | null | undefined,
  read: string | null,
  t: TFunction,
): string {
  const line = live ?? read ?? "";
  if (line === CLAUDE_UNREACHABLE) return t("factory.where.unreachable");
  if (line === MERGE_GOES_FIRST) return t("factory.where.mergeFirst");
  return line || t("factory.where.gettingStarted");
}

// The card's line: "On fedora" while in Building, "Started on fedora" back in
// To do, none for a card never started. The hover adds the account.
export function whereLine(
  card: FactoryCard,
  here: boolean,
  t: TFunction,
): { words: string; title: string } | null {
  // Where the card was last started, not the sign's "here": a card nobody
  // started, or one that asks or is stuck, has no start left to read there.
  // This computer's job counts before the board was read again.
  const where = here
    ? { here: true, computer: null, account: null }
    : card.startedOn;
  if (!where) return null;
  const computer = where.computer ?? "";
  const elsewhere = computer ? "computer" : "elsewhere";
  const which = where.here ? "here" : elsewhere;
  const key = here || card.sign ? "on" : "startedOn";
  return {
    words: t(`factory.where.${key}.${which}`, { computer }),
    title: whereBuilt(where, t),
  };
}
