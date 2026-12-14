// The quiet line on the Build page while no new card starts because a new
// Kobble waits for the jobs under way: what it waits for, and what starts
// after. Kept apart from the component so it is checked on its own. The
// card numbers come back as parts, for the component to make links of.

import type { TFunction } from "i18next";

import type { FactoryView } from "@/api/client";
import type { Locale } from "@/i18n/locale";

// A piece of the line: words, or a card by its number.
export type HoldPart = { text: string } | { card: number };

type Hold = NonNullable<FactoryView["hold"]>;

// Card numbers as people in the language write a list ("#1, #2 and #3"),
// each number kept as its own part.
export function cardsIn(locale: Locale, numbers: number[]): HoldPart[] {
  let next = 0;
  return new Intl.ListFormat(locale, {
    style: "long",
    type: "conjunction",
  })
    .formatToParts(numbers.map((number) => `#${String(number)}`))
    .map((part): HoldPart => {
      const number = part.type === "element" ? numbers[next++] : undefined;
      return number === undefined ? { text: part.value } : { card: number };
    });
}

// A sentence with its cards in it: the words around the {{cards}} slot, and
// the cards where it stood.
function sentence(
  t: TFunction,
  locale: Locale,
  key: "factory.hold.waitsFor" | "factory.hold.next",
  numbers: number[],
): HoldPart[] {
  const slot = "\u0001";
  const [before = "", after = ""] = t(key, {
    count: numbers.length,
    cards: slot,
  }).split(slot);
  return [{ text: before }, ...cardsIn(locale, numbers), { text: after }];
}

export function holdParts(
  hold: Hold,
  t: TFunction,
  locale: Locale,
): HoldPart[] {
  const first =
    hold.waitsFor.length > 0
      ? sentence(t, locale, "factory.hold.waitsFor", hold.waitsFor)
      : [{ text: t("factory.hold.waitsForKobolds") }];
  if (hold.next.length === 0) return first;
  return [
    ...first,
    { text: " " },
    ...sentence(t, locale, "factory.hold.next", hold.next),
  ];
}
