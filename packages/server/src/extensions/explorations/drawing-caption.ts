// The caption under a drawing, above all under each of a few ways side by
// side: two or three short lines, what happens and the trade-off. The limit
// is kept here, where Doodle writes it: a line too long is refused with why,
// never cut on the board.

import { Refused } from "../../refused.ts";

export const CAPTION_LIMITS = { min: 2, max: 3, letters: 80 };

// The caption's lines, trimmed; refused with why when they are not two or
// three short lines.
export function checkCaption(lines: unknown): string[] {
  const { min, max, letters } = CAPTION_LIMITS;
  const found = Array.isArray(lines)
    ? lines.map((one) => (typeof one === "string" ? one.trim() : ""))
    : [];
  if (found.length < min || found.length > max || found.some((one) => !one))
    throw new Refused(
      "A caption is two or three short lines: what happens, and the trade-off.",
    );
  const long = found.find((one) => one.length > letters);
  if (long)
    throw new Refused(
      `A caption line is at most ${String(letters)} letters: “${long.slice(0, 40)}” is too long. Say it shorter.`,
    );
  return found;
}
