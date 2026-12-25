import assert from "node:assert/strict";
import { test } from "node:test";

import {
  commitBefore,
  shownAt,
} from "../src/extensions/explorations/board/card-app-picks.ts";
import { runsApp } from "../src/extensions/explorations/running.ts";

const addresses = [
  { name: "Most days", opens: "/" },
  { name: "Sold out", opens: "/?day=sold-out" },
];

test("the card opens at the address picked, else at its first one", () => {
  assert.equal(shownAt(addresses, "Sold out"), "/?day=sold-out");
  assert.equal(shownAt(addresses, null), "/");
  // A name that is gone (the addresses changed) falls back to the first.
  assert.equal(shownAt(addresses, "First visit"), "/");
  assert.equal(shownAt([], null), undefined);
});

test("the version before is the one the current was made from", () => {
  const made = (commit: string, from?: string) => ({
    at: "2026-12-25T10:00:00Z",
    kind: from ? ("back" as const) : ("made" as const),
    commit,
    what: "x",
    ...(from ? { from } : {}),
  });
  const [one, two] = ["aaaaaaa", "bbbbbbb"] as const;
  assert.equal(commitBefore([]), null);
  assert.equal(commitBefore([made(one)]), null);
  assert.equal(commitBefore([made(one), made(two)]), one);
  // Gone back to the first: nothing is before it.
  assert.equal(
    commitBefore([made(one), made(two), made("ccccccc", one)]),
    null,
  );
});

test("a card with a copy of the code runs the app, a plain card does not", () => {
  const card = { kind: "card", key: "A", branch: "proto/X-1-a" };
  assert.equal(runsApp(card as never), true);
  assert.equal(runsApp({ kind: "card" } as never), false);
  assert.equal(runsApp({ kind: "prototype" } as never), true);
});
