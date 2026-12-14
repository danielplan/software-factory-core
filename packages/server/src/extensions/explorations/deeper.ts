// Keeping one variant: the team picked a direction, so the prototype keeps
// that variant as its baseline and the other variants go from the board; their
// code is Doodle's to take out of the copy.

import { Refused } from "../../refused.ts";
import type { Made } from "./versions.ts";

export type Way = { name: string; difference: string };

// A way added as a variant, with the things on the board it is built from
// (drawings, ideas, choices: an arrow from each to the prototype).
export type VariantWay = Way & { basedOn?: string[] };

// The prototype with only the kept variant, and the letters that went.
export function keptIn(
  made: Made,
  keep: string,
): { made: Made; gone: string[] } {
  const kept = (made.variants ?? []).find(
    (one) => one.key === keep.trim().toUpperCase(),
  );
  if (!kept) throw new Refused(`Prototype ${made.key} has no variant ${keep}.`);
  const gone = (made.variants ?? [])
    .filter((one) => one.key !== kept.key)
    .map((one) => one.key);
  return { made: { ...made, variants: [kept], variant: kept.key }, gone };
}
