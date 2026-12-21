import assert from "node:assert/strict";
import { test } from "node:test";

import {
  cardPath,
  noPageWhy,
  PAGES,
  personaPath,
  placeOf,
  placeShown,
  testingPath,
} from "../src/lib/routes.ts";

// Every page has a normal address (/explore/X-17), the one the address bar
// shows; the page reads it from the path, never from a #.

test("a persona has its own address", () => {
  assert.deepEqual(placeOf("/personas/mia"), { page: "personas", open: "mia" });
  assert.equal(personaPath(), "/personas");
  assert.equal(personaPath("gift buyer"), "/personas/gift%20buyer");
});

test("Testing has its tests and a new test at their own addresses", () => {
  assert.deepEqual(placeOf("/testing/T-0001"), {
    page: "testing",
    open: "T-0001",
  });
  assert.equal(testingPath(), "/testing");
  assert.equal(testingPath({ test: "T-0001" }), "/testing/T-0001");
  assert.equal(testingPath({ new: null }), "/testing/new");
  assert.equal(testingPath({ new: "gift buyer" }), "/testing/new/gift%20buyer");
});

test("each page's normal address opens that page, with what is open in it", () => {
  for (const page of PAGES)
    assert.deepEqual(placeOf(`/${page}`), { page, open: null });
  assert.deepEqual(placeOf("/explore/X-17"), { page: "explore", open: "X-17" });
  assert.deepEqual(placeOf("/build"), { page: "build", open: null });
  assert.deepEqual(placeOf("/explore/"), { page: "explore", open: null });
  assert.deepEqual(placeOf("/connect"), { page: "connect", open: null });
});

test("the first address is Home", () => {
  assert.deepEqual(placeOf("/"), { page: "home", open: null });
  assert.deepEqual(placeOf(""), { page: "home", open: null });
});

test("an old # address is not forwarded: it opens Home", () => {
  // The browser asks the server for "/" and keeps the # to itself.
  assert.deepEqual(placeOf("/#/explore/X-17"), { page: "home", open: null });
  assert.deepEqual(placeOf("/#board"), { page: "home", open: null });
  assert.deepEqual(placeOf("/#ideas/abc"), { page: "home", open: null });
  assert.deepEqual(placeOf("#explore/X-17"), { page: "home", open: null });
});

test("the old page names are no pages any more", () => {
  for (const old of ["board", "ideas", "workshop", "add-ons", "today"])
    assert.equal(placeOf(`/${old}`), null);
});

test("an address no page knows has no place", () => {
  assert.equal(placeOf("/nowhere/1"), null);
  assert.equal(placeOf("/constructor"), null);
  assert.equal(placeOf("/api/state"), null);
});

test("the page of an extension that is not installed has no place", () => {
  const pages = [{ id: "explore" }];
  const shown = (path: string) => placeShown(placeOf(path), pages, []);
  assert.deepEqual(shown("/explore/X-1"), { page: "explore", open: "X-1" });
  assert.equal(shown("/personas/mia"), null);
  assert.deepEqual(shown("/settings/updates"), {
    page: "settings",
    open: "updates",
  });
  assert.equal(shown("/team/board"), null);
  assert.equal(shown("/nowhere"), null);
  assert.deepEqual(shown("/"), { page: "home", open: null });
});

test("a missing page says why: its extension is gone, or the link may be wrong", () => {
  const pages = [{ id: "explore" }];
  assert.equal(noPageWhy("/personas/mia", pages), "extension");
  assert.equal(noPageWhy("/team/board", pages), "extension");
  assert.equal(noPageWhy("/nowhere", pages), "link");
  assert.equal(noPageWhy("/explore/X-999", pages), "link");
  assert.equal(noPageWhy("/board", pages), "link");
});

test("an address is the page's name in the sidebar, and the old one still finds it", () => {
  for (const [address, page] of [
    ["/factory", "build"],
    ["/explorations", "explore"],
    ["/marketplace", "extensions"],
    ["/build", "build"],
  ] as const)
    assert.equal(placeOf(address)?.page, page);
  assert.equal(cardPath(12), "/factory?open=12");
});
