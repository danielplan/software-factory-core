import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";

import type { PartView } from "@software-factory/launcher";

import {
  copyParts,
  runningOf,
} from "../src/extensions/factory/builder/copy-servers.ts";
import { isScreen } from "../src/extensions/factory/builder/copy-ports.ts";
import { productsSection } from "../src/extensions/factory/builder/copy-products.ts";
import { available } from "./copy-with-shop.ts";

// Kobble's own factory, the card touches Doodle: #671's check was never told
// "The real AI is there", because the server that holds it has no page of its
// own, and only products with a page were told (#686).

const REPO = join(import.meta.dirname, "..", "..", "..");

test("a card that touches Doodle: the check is told the server's real AI and stand-ins, though only the page is opened", () => {
  const parts = copyParts(REPO, available, { standIns: true });
  const screens = parts.filter(isScreen);
  assert.deepEqual(
    screens.map((one) => one.id),
    ["dashboard"],
  );
  const running = parts
    .filter((part) => part.area === "products")
    .map((part) => ({ id: part.id, light: "running" }) as PartView);
  const links = new Map([["dashboard", "http://127.0.0.1:20099/"]]);
  const started = runningOf(REPO, parts, running, links);
  assert.deepEqual(
    started.map((one) => [one.id, one.screen]),
    [
      ["dashboard", true],
      ["server", false],
    ],
  );
  const told = productsSection(REPO, available, started, true);
  assert.match(told, /The AI is made up in your copy/);
  assert.match(told, /factory\/scratch\/real-ai/);
  assert.match(told, /Doodle, the Expert and the builder answer for real/);
  assert.match(told, /Stand-ins are switched on/);
  assert.match(told, /Kobble's server/);
  // And, for Try it, the words its "Try it" situation may use.
  assert.match(told, /`open`/);
  assert.match(told, /`set_up`/);
  assert.match(told, /an exploration with the idea/);
  assert.doesNotMatch(
    productsSection(REPO, available, [
      { id: "dashboard", address: "http://127.0.0.1:20099/", screen: true },
    ]),
    /`set_up`/,
  );
});

test("a server that is not running is not told as running", () => {
  const parts = copyParts(REPO, available, { standIns: true });
  const started = runningOf(
    REPO,
    parts,
    [{ id: "dashboard", light: "running" } as PartView],
    new Map([["dashboard", "http://127.0.0.1:20099/"]]),
  );
  assert.deepEqual(
    started.map((one) => one.id),
    ["dashboard"],
  );
  assert.doesNotMatch(
    productsSection(REPO, available, started),
    /AI is made up/,
  );
});
