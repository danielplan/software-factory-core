import assert from "node:assert/strict";
import { test } from "node:test";

import { type Board, runsApp } from "@software-factory/core";

import { appCard } from "../src/extensions/explorations/app-card.ts";
import { withAddresses } from "../src/extensions/explorations/addresses.ts";
import { StatesHeld } from "../src/extensions/explorations/states-held.ts";
import { Refused } from "../src/refused.ts";

const EMPTY: Board = { things: [], links: [] };
const ASKED = { title: " Sold out on the page ", about: "What it shows." };

test("the running app is a card with a copy of the code, nothing else", () => {
  const made = appCard(EMPTY, "X-3", ASKED);
  assert.equal(made.key, "A");
  const [card] = made.board.things;
  assert.ok(card?.kind === "card" && runsApp(card));
  assert.equal(card.title, "Sold out on the page");
  assert.equal(card.branch, "proto/X-3-a");
  assert.equal(card.versions.length, 1);
  assert.deepEqual(made.board.links, []);
});

test("an exploration has one card with the running app", () => {
  const { board } = appCard(EMPTY, "X-3", ASKED);
  assert.throws(
    () => appCard(board, "X-3", ASKED),
    (error: unknown) =>
      error instanceof Refused && /card-a|already/.test(error.message),
  );
});

test("its states are addresses, each with a plain name", () => {
  const { board, key } = appCard(EMPTY, "X-3", ASKED);
  const next = withAddresses(board, key, [
    { name: " Most days ", opens: "/" },
    { name: "Sold out", opens: "/?day=sold-out" },
  ]);
  const [card] = next.things;
  assert.ok(card && runsApp(card));
  assert.deepEqual(card.moments, [
    { name: "Most days", opens: "/" },
    { name: "Sold out", opens: "/?day=sold-out" },
  ]);
});

test("an address that cannot open, or a name twice, is refused with why", () => {
  const { board, key } = appCard(EMPTY, "X-3", ASKED);
  assert.throws(() => withAddresses(board, key, []), /address/);
  assert.throws(
    () => withAddresses(board, key, [{ name: "A", opens: "https://x.test" }]),
    /inside the app/,
  );
  assert.throws(
    () =>
      withAddresses(board, key, [
        { name: "Sold out", opens: "/a" },
        { name: "sold out", opens: "/b" },
      ]),
    /named/,
  );
});

test("a card with no address is not ready: every address it lists is opened", async () => {
  const { board } = appCard(EMPTY, "X-3", ASKED);
  const held = new StatesHeld({
    root: "/nowhere",
    store: () => ({ board: () => board }) as never,
    mode: { runOf: () => ({ url: "http://127.0.0.1:1/" }) } as never,
    data: {} as never,
  });
  const checked = await held.opened("X-3", "A");
  assert.match(checked?.problems.join(" ") ?? "", /lists no address/);
});
