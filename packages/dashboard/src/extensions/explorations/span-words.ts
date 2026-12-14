// The builder's estimate in words: "40–70 min", "1–2 h", "2 h".

import type { TFunction } from "i18next";

type Estimate = { low: number; high: number };

// Hours from 90 minutes, to the half hour.
export function spanWords(estimate: Estimate, t: TFunction): string {
  if (estimate.high < 90)
    return t("explore.span.minutes", {
      low: estimate.low,
      high: estimate.high,
    });
  const hours = (minutes: number) => Math.round((minutes / 60) * 2) / 2;
  const [low, high] = [hours(estimate.low), hours(estimate.high)];
  // Both ends round to the same: "2 h", never "2–2 h".
  if (low === high) return t("explore.span.hour", { n: high });
  return t("explore.span.hours", { low, high });
}
