// What came of a round, in a line: added to tickets that were there, new
// tickets and put away.

import type { TFunction } from "i18next";

import type { SortingView } from "@/api/schemas/signals";

export function resultOf(last: SortingView["last"], t: TFunction): string {
  const tickets = new Set(
    last.filter((one) => one.how === "new").map((one) => one.ticket),
  );
  const added = last.filter(
    (one) => one.how === "added" && !tickets.has(one.ticket),
  ).length;
  const away = last.filter((one) => one.how === "away").length;
  const parts = [
    added ? t("signals.sieve.resultAdded", { count: added }) : "",
    tickets.size ? t("signals.sieve.resultNew", { count: tickets.size }) : "",
    away ? t("signals.sieve.resultAway", { count: away }) : "",
  ].filter(Boolean);
  return parts.join(" · ");
}
