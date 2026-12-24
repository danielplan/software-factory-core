// What a board still lacks before it can be handed off, the same rules the
// server refuses by (`prototypeToHandOff`): the button says it in words, so
// nobody is left guessing why it is off. Plain rules, so they are checked.
// A prototype never made (its copy could not be made) is left out, as the
// server leaves it out: nothing in it to build from. The plan never holds it
// back: only a choice still open on the board does.

import type { TFunction } from "i18next";

import type { Thing } from "./board/nodes";

export type Missing = "prototype" | "variant" | "choice";

type Made = Extract<Thing, { kind: "prototype" }>;
type Choice = Extract<Thing, { kind: "choice" }>;

// A choice nobody answered yet, in the way it is answered.
export function choiceOpen(choice: Choice): boolean {
  // Settled by the team in the chat, in their own words.
  if (choice.ownWords) return false;
  switch (choice.mode ?? "one") {
    case "several":
      return choice.picked === undefined;
    case "scope":
      return choice.scope === undefined;
    case "order":
      return choice.order === undefined;
    case "amount":
      return !choice.amount || choice.amount.value === null;
    default:
      return choice.chosen === null;
  }
}

// A prototype on the board is handed off agreed (or the only one there
// is), with its variant chosen, or not at all.
function prototypeMissing(made: Made[]): Missing | null {
  const agreed =
    made.find((one) => one.agreed) ?? (made.length === 1 ? made[0] : undefined);
  if (!agreed) return "prototype";
  const several = (agreed.variants?.length ?? 0) > 1;
  return several && !agreed.variant ? "variant" : null;
}

export function handOffMissing(
  things: readonly Thing[],
  unmade: readonly string[] = [],
): Missing | null {
  if (things.some((one) => one.kind === "choice" && choiceOpen(one)))
    return "choice";
  const made = things.filter(
    (one): one is Made => one.kind === "prototype" && !unmade.includes(one.key),
  );
  return made.length > 0 ? prototypeMissing(made) : null;
}

// What the button says while something is missing.
export function missingWords(t: TFunction, missing: Missing): string {
  return t(`explore.handOffMissing.${missing}`);
}
