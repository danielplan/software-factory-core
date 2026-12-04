// A prototype's variants as cards of their own, side by side in its frame
// (only while there are two or more to compare: once one is chosen the
// others go), each with its last picture; and its history, newest first,
// each version numbered, the current one marked, with its picture. Plain
// rules, so they are checked.

import type { ExplorationPage } from "../../../api/client.ts";

type Thing = ExplorationPage["board"]["things"][number];
export type Made = Extract<Thing, { kind: "prototype" }>;
type Version = NonNullable<Made["history"]>[number];

export type VariantCard = {
  key: string;
  name: string;
  difference: string;
  // The variant shown on the board's screen now.
  shown: boolean;
  // Its picture at the newest version photographed; none yet.
  picture: string | null;
};

export type HistoryRow = {
  version: Version;
  // Its number among the versions (none for a choice).
  number: number | null;
  // The current version: the newest with code.
  current: boolean;
  // The number of the version it went back to.
  back: number | null;
  picture: string | null;
};

// A variant card's width, the gap between them, and the frame's padding.
const CARD = 232;
const GAP = 10;
const PADDING = 28;
// The prototype's card without variants to compare.
export const PROTOTYPE_WIDTH = 520;

// A version's picture of a variant ("" when it had none to switch
// between), as the server keeps it.
function pictureOf(
  exploration: string,
  key: string,
  version: Version,
  variant: string,
): string | null {
  if (!version.commit || !version.pictures?.includes(variant)) return null;
  const name = `${key}-${version.commit.slice(0, 12)}-${variant || "base"}.png`;
  return `/api/kobble/explorations/version-picture?id=${encodeURIComponent(exploration)}&name=${name}`;
}

// The newest picture of a variant.
function newestPicture(made: Made, exploration: string, variant: string) {
  for (const version of [...(made.history ?? [])].reverse()) {
    const picture = pictureOf(exploration, made.key, version, variant);
    if (picture) return picture;
  }
  return null;
}

// The variants to compare: none while there is one way only.
export function variantCardsOf(
  made: Made,
  exploration: string,
  shown: string,
): VariantCard[] {
  const variants = made.variants ?? [];
  if (variants.length < 2) return [];
  return variants.map((one) => ({
    key: one.key,
    name: one.name,
    difference: one.difference,
    shown: one.key === shown,
    picture: newestPicture(made, exploration, one.key),
  }));
}

// The prototype's card, wide enough for its variant cards side by side.
export function prototypeWidth(made: Made): number {
  const count = (made.variants?.length ?? 0) > 1 ? (made.variants ?? []) : [];
  if (count.length === 0) return PROTOTYPE_WIDTH;
  const width = count.length * CARD + (count.length - 1) * GAP + PADDING;
  return Math.max(PROTOTYPE_WIDTH, width);
}

// The history, newest first.
export function historyOf(made: Made, exploration: string): HistoryRow[] {
  const numbers = new Map<string, number>();
  let count = 0;
  const rows = (made.history ?? []).map((version) => {
    let number: number | null = null;
    if (version.commit) {
      count += 1;
      number = count;
      numbers.set(version.commit, count);
    }
    const back = version.from ? (numbers.get(version.from) ?? null) : null;
    const variant = version.pictures?.includes(version.variant ?? "")
      ? (version.variant ?? "")
      : (version.pictures?.[0] ?? "");
    const picture = pictureOf(exploration, made.key, version, variant);
    return { version, number, current: false, back, picture };
  });
  const current = rows.findLast((row) => row.number !== null);
  if (current) current.current = true;
  return rows.reverse();
}
