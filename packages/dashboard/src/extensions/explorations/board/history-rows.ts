// A prototype's history, newest first, each version numbered, the current
// one marked, with its picture, and the picture of each variant at a
// version (the lane draws them: lane.ts). Plain rules, so they are checked.

import type { ExplorationPage } from "../../../api/client.ts";

type Thing = ExplorationPage["board"]["things"][number];
export type Made = Extract<Thing, { kind: "prototype" }>;
type Version = NonNullable<Made["history"]>[number];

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

// A version's picture of a variant ("" when it had none to switch
// between), as the server keeps it.
export function pictureOf(
  exploration: string,
  key: string,
  version: Version,
  variant: string,
): string | null {
  if (!version.commit || !version.pictures?.includes(variant)) return null;
  const name = `${key}-${version.commit.slice(0, 12)}-${variant || "base"}.png`;
  return `/api/kobble/explorations/version-picture?id=${encodeURIComponent(exploration)}&name=${name}`;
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
