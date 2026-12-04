// The words of a choice's options and of a scale's marks, as the kobold
// writes them: an option's difference is one short line, and none says
// which one is recommended (that is the choice's `recommended`).

import { Refused } from "../../refused.ts";

// An option's difference is one line under its title: what you get or give up
// with it, in plain words. Longer is refused: the trade-offs go in the choice's
// table (its points), so the card stays quick to read.
const MOST_DIFFERENCE = 90;

export function differenceOf(given: string | undefined): string | undefined {
  const written = given?.trim();
  noPickWords(written);
  if (written && written.length > MOST_DIFFERENCE)
    throw new Refused(
      `An option's difference is one short line (at most ${String(MOST_DIFFERENCE)} letters): what you get or give up with it, no examples. “${written.slice(0, MOST_DIFFERENCE)}…” is too long: shorten it, and put the trade-offs in the choice's points.`,
    );
  return written;
}

// Which option or value the kobold recommends is said with `recommended`
// (the card shows its badge), never in the words of an option or a mark.
const PICK_WORDS =
  /\bmy (?:pick|choice|recommendation)\b|\bI(?:'d| would)? recommend\b|\(recommended\)|^\s*recommended\b/iu;

export function noPickWords(words: string | undefined): void {
  if (words && PICK_WORDS.test(words))
    throw new Refused(
      `“${words}” says which one you recommend: leave that out of the words and give it as \`recommended\` (the card shows its badge).`,
    );
}

// The option recommended, by its letter; one the choice has not refused.
export function recommendedOf(
  options: { key: string }[],
  key: string | undefined,
): string | undefined {
  const letter = key?.trim().toUpperCase();
  if (!letter) return undefined;
  if (!options.some((one) => one.key === letter))
    throw new Refused(`There is no option ${letter} to recommend.`);
  return letter;
}
