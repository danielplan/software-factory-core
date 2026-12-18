// The moments of a prototype: the states of the feature, each an address in
// the running prototype that opens exactly that moment. Doodle lists them
// with the `prototype` tool (`states`), builds the way in to each, and the
// frame's State row opens one at a click. The made-up data sets worth
// showing for this feature are named beside them (`data`, kept as the
// prototype's `states`); none named, none shown.

import type { Board } from "@software-factory/core";

import { Refused } from "../../refused.ts";
import { withThing } from "./board-things.ts";
import { type Made, prototypeOf } from "./versions.ts";

export type MomentsAsked = {
  moments?: NonNullable<Made["moments"]>;
  // The keys of the data sets (situations) this feature looks different with.
  data?: string[];
  // Every screen the plan names, and the ones among them no moment shows,
  // each with why not.
  screens?: string[];
  leftOut?: NonNullable<Made["leftOut"]>;
};

const MOST = 8;

// The prototype with its moments set (and its named data sets, when given):
// refused, saying why, when one cannot be opened or two share a name.
export function withMoments(
  board: Board,
  key: string,
  asked: MomentsAsked,
  // The plan has UI/UX lines: the screens it names must be given.
  planShowsScreens = false,
  // The situation the prototype shows now: the data a moment Doodle gave
  // none for is made with (null: the product has no data sets).
  situation: string | null = null,
): Board {
  const made = prototypeOf(board, key);
  if (!made) throw new Refused(`There is no prototype ${key} on the board.`);
  const next: Made = { ...made };
  const { moments, data } = asked;
  if (moments) {
    checked(moments);
    covered(moments, asked, planShowsScreens);
    next.moments = moments.map(({ name, opens, screen, data: own }) => {
      const shows = own?.trim() || situation;
      return {
        name: name.trim(),
        opens,
        ...(screen ? { screen: screen.trim() } : {}),
        ...(shows ? { data: shows } : {}),
      };
    });
    const left = asked.leftOut ?? [];
    if (left.length > 0)
      next.leftOut = left.map((one) => ({
        screen: one.screen.trim(),
        why: one.why.trim(),
      }));
    else delete next.leftOut;
  }
  if (data) {
    if (data.length > 0) next.states = [...new Set(data)].slice(0, MOST);
    else delete next.states;
  }
  return withThing(board, next);
}

function checked(moments: NonNullable<Made["moments"]>): void {
  if (moments.length === 0)
    throw new Refused(
      "Give the states of the feature: each a name and where it opens.",
    );
  if (moments.length > MOST)
    throw new Refused(
      `At most ${String(MOST)} states: keep the ones that look or behave differently.`,
    );
  const seen = new Set<string>();
  for (const { name, opens } of moments) {
    if (!/^[/#?][^\s]*$/.test(opens))
      throw new Refused(
        `“${name}” opens at ${opens}: give an address inside the prototype (/path?what=it-needs, or #page).`,
      );
    const same = name.trim().toLowerCase();
    if (seen.has(same))
      throw new Refused(`Two states are named “${name}”: name each moment.`);
    seen.add(same);
  }
}

const same = (one: string, other: string) =>
  one.trim().toLowerCase() === other.trim().toLowerCase();

// Every screen the plan names has a moment that shows it (`screen`), or is
// left out with why: refused, naming the ones missing.
function covered(
  moments: NonNullable<Made["moments"]>,
  asked: MomentsAsked,
  needed: boolean,
): void {
  const { screens, leftOut = [] } = asked;
  if (!screens) {
    if (needed)
      throw new Refused(
        "Name the screens the plan names (`screens`), then give each a state (`screen` on the moment) or say why it has none (`leftOut`).",
      );
    return;
  }
  for (const one of leftOut)
    if (!screens.some((screen) => same(screen, one.screen)))
      throw new Refused(
        `“${one.screen}” is left out but is not one of the screens: add it to \`screens\`, or take it out of \`leftOut\`.`,
      );
  const missing = screens.filter(
    (screen) =>
      !moments.some((one) => one.screen && same(one.screen, screen)) &&
      !leftOut.some((one) => same(one.screen, screen)),
  );
  if (missing.length === 0) return;
  const named = missing.map((one) => `“${one}”`).join(", ");
  const [it, each] = missing.length === 1 ? ["it", "it"] : ["them", "each"];
  throw new Refused(
    `The plan names ${named}, and no state shows ${it}: add a state for ${each} (\`screen\` on the moment), or say why not in \`leftOut\` (screen and why).`,
  );
}
