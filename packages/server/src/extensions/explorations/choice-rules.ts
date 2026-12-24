// What a table of ways must be (table-draw.ts, board-acts.ts): two or three ways
// with really different results, each with one line on what it means for the
// product, and only one open at a time. The tools refuse the rest with why,
// so the guide does not have to say it twice.

import type { Board, Thing } from "@software-factory/core";

import { Refused } from "../../refused.ts";
import { answerWords } from "./choice-modes.ts";
import { type Option, withOptions } from "./board-things.ts";

type Choice = Extract<Thing, { kind: "choice" }>;

export const WAYS = { min: 2, max: 3 };

// The choice nobody answered yet, on the board or in their own words, if
// there is one.
export function openChoice(board: Board): Choice | undefined {
  return board.things.find(
    (one): one is Choice =>
      one.kind === "choice" && !one.ownWords && answerWords(one) === null,
  );
}

// A new choice waits for the open one to be decided.
export function refuseSecondOpen(board: Board): void {
  const open = openChoice(board);
  if (open)
    throw new Refused(
      `${open.id} is still open: one choice at a time. Wait for the team's answer to it (or take it off with remove).`,
    );
}

// Two or three ways, each saying what it means for the product.
export function refuseBadWays(options: Option[]): void {
  const { min, max } = WAYS;
  if (options.length < min || options.length > max)
    throw new Refused(
      `A choice has ${String(min)} or ${String(max)} ways, not ${String(options.length)}. One sensible way is no choice: say which and why. More than three: keep the ones with really different results.`,
    );
  const bare = options.find((one) => !one.difference.trim());
  if (bare)
    throw new Refused(
      `Way ${bare.key} (${bare.name}) needs one line of what it means for the product (means).`,
    );
}

// A choice's ways, changed: the ones to take off (not one with a prototype),
// then the ones added or changed; a change leaves two or three.
export function waysChanged(
  board: Board,
  options: Option[],
  change: { options?: Partial<Option>[]; removeOptions?: string[] },
): Option[] {
  const off = change.removeOptions ?? [];
  if (
    board.things.some(
      (one) => one.kind === "prototype" && off.includes(one.key),
    )
  )
    throw new Refused("An option with a prototype stays.");
  const ways = withOptions(
    options.filter((one) => !off.includes(one.key)),
    change.options ?? [],
  );
  if (change.options || change.removeOptions) refuseBadWays(ways);
  return ways;
}
