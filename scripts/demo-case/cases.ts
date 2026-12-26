// The cases `npm run demo:case` sets up, each with its own files in the
// demo's made-up product (demo.ts: TILL), named after the card so no two
// cards touch the same file. A new case is one more entry here.

import { TILL } from "./demo.ts";

// File paths from the project's top folder, with what they hold.
export type Files = Record<string, string>;

export type Case = {
  name: string;
  // Its line in the list.
  about: string;
  // What the card is called, before the case's name.
  title: string;
} & (
  | {
      // A card in Review with a pull request.
      stage: "review";
      // Its note is one from before pages: a proof list, no page.
      old?: true;
      // On main before the card's branch starts.
      before?: (card: number) => Files;
      // The card's work, on its branch.
      work: (card: number) => Files;
      // Newer work on main than the branch.
      after?: (card: number) => Files;
    }
  | {
      // A card in In progress with its copy on this computer: paused, or
      // cut off in the middle, so the builder carries on with it.
      stage: "doing";
      interrupted?: true;
      // Committed in the copy and not pushed.
      commit: (card: number) => Files;
      // In the copy and not committed.
      leave: (card: number) => Files;
    }
);

const fileOf = (card: number) => `${TILL}/card-${String(card)}.mjs`;
const testOf = (card: number) => `${TILL}/card-${String(card)}.test.mjs`;

const days = (card: number, value: number) => ({
  [fileOf(card)]: `// A made-up change for card #${String(card)}.
export const deliveryDays = () => ${String(value)};
`,
});

const tested = (card: number, expected: number) => ({
  [testOf(card)]: `import assert from "node:assert/strict";
import { test } from "node:test";

import { deliveryDays } from "./card-${String(card)}.mjs";

test("an order arrives in ${String(expected)} days", () => {
  assert.equal(deliveryDays(), ${String(expected)});
});
`,
});

const built = (card: number): Files => ({
  ...days(card, 2),
  ...tested(card, 2),
});

export const CASES: Case[] = [
  {
    name: "ready-to-merge",
    about: "a card in Review with code and a pull request, everything tried",
    title: "Deliver an order in two days",
    stage: "review",
    work: built,
  },
  {
    name: "old-review",
    about: "a card waiting in Review since before pages, with a pull request",
    title: "Deliver an order in two days",
    stage: "review",
    old: true,
    work: built,
  },
  {
    name: "main-moved-on",
    about: "the same, and main has newer work that does not clash",
    title: "Deliver an order in two days",
    stage: "review",
    work: built,
    after: (card) => ({
      [`${TILL}/news-${String(card)}.mjs`]: `export const news = "Added on main after card #${String(card)} was built.";\n`,
    }),
  },
  {
    name: "clashes",
    about: "the same, and main changed the same lines",
    title: "Deliver an order in two days",
    stage: "review",
    before: (card) => days(card, 4),
    work: built,
    after: (card) => days(card, 6),
  },
  {
    name: "red-tests",
    about: "the same as ready to merge, but its tests fail",
    title: "Deliver an order in two days",
    stage: "review",
    work: (card) => ({ ...days(card, 2), ...tested(card, 1) }),
  },
  {
    name: "unfinished-work",
    about:
      "a card with a copy holding a commit not pushed and changes not committed",
    title: "Deliver an order in two days",
    stage: "doing",
    commit: (card) => days(card, 3),
    leave: (card) => ({ ...days(card, 2), ...tested(card, 2) }),
  },
  {
    name: "interrupted",
    about:
      "a card cut off in the middle of its build, which the builder carries on with",
    title: "Deliver an order in two days",
    stage: "doing",
    interrupted: true,
    commit: (card) => days(card, 3),
    leave: (card) => ({ ...days(card, 2), ...tested(card, 2) }),
  },
];
