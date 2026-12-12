// What a board still lacks before it can be handed off, the same rules the
// server refuses by (`prototypeToHandOff`, `planGap`): the button says it
// in words, so nobody is left guessing why it is off. Plain rules, so they
// are checked. A prototype never made (its copy could not be made) is left
// out, as the server leaves it out: nothing in it to build from.

import type { TFunction } from "i18next";

import type { ExplorationPage } from "@/api/client";

import type { Thing } from "./board/nodes";

export type Missing =
  "prototype" | "variant" | "plan" | "questioned" | "shaping" | "something";

type Card = ExplorationPage["card"];
type Made = Extract<Thing, { kind: "prototype" }>;

// A prototype on the board is handed off agreed (or the only one there
// is), with its variant chosen, or not at all.
function prototypeMissing(made: Made[]): Missing | null {
  const agreed =
    made.find((one) => one.agreed) ?? (made.length === 1 ? made[0] : undefined);
  if (!agreed) return "prototype";
  const several = (agreed.variants?.length ?? 0) > 1;
  return several && !agreed.variant ? "variant" : null;
}

// What the plan still lacks: nothing written at all (an older exploration),
// a part of Product, UI/UX and Tech with nothing in it, or a line the team
// asked about that Doodle has not taken up, or a line that shapes what the
// person gets and is still only proposed: Doodle shows it first (What
// you'll get, decision 0074).
export function planGap(
  card: Card,
): "empty" | "missing" | "questioned" | "shaping" | null {
  const areas = ["product", "uiux", "tech", "testing"] as const;
  if (!card || areas.every((area) => card[area].length === 0)) return "empty";
  if (areas.some((area) => card[area].some((one) => one.questioned)))
    return "questioned";
  if (
    areas
      .slice(0, 3)
      .some((area) => card[area].some((one) => one.shapes && !one.agreed))
  )
    return "shaping";
  return areas.slice(0, 3).some((area) => card[area].length === 0)
    ? "missing"
    : null;
}

export function handOffMissing(
  things: readonly Thing[],
  unmade: readonly string[] = [],
  card: Card = null,
): Missing | null {
  const plan = planGap(card);
  if (plan === "questioned" || plan === "shaping") return plan;
  const made = things.filter(
    (one): one is Made => one.kind === "prototype" && !unmade.includes(one.key),
  );
  if (made.length > 0) return prototypeMissing(made);
  if (plan === "missing") return "plan";
  // An older exploration with no plan: a choice picked on its board.
  const picked = things.some(
    (one) => one.kind === "choice" && one.chosen !== null,
  );
  return plan === null || picked ? null : "something";
}

// What the button says while something is missing (its words are in the
// explore area, but "shaping" is Doodle's quick question: chat.json).
export function missingWords(t: TFunction, missing: Missing): string {
  return missing === "shaping"
    ? t("chat.ask.shapingWaits")
    : t(`explore.handOffMissing.${missing}`);
}
