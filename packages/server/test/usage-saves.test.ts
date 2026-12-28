import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { KobbleStore } from "@software-factory/core";

import { LoggedStore } from "../src/kobble/logged-store.ts";

// Nothing of an exploration is saved past the usage log. A new way of saving
// is either logged (logged-store.ts) or named here with why not.

// Not an exploration's.
const NOT_LOGGED = new Set([
  // Where this computer last read the live app, and Sieve's suggestions.
  "saveSync",
  "saveSorting",
  // The made-up rows the running app is used with, not what the team did.
  "saveWorld",
]);

// The files of the explorations extension that write files themselves.
const WRITES_ITSELF = new Set([
  // The Expert's decisions and house rules, logged there.
  "expert-files.ts",
  // What the Expert found; each finding is logged there (expert-finding).
  "expert-state.ts",
  // Pictures drawn from a drawing on the board (scratch), then saveOwn.
  "drawing-pictures.ts",
  // When a prototype was last used, to stop an unused one.
  "keeper.ts",
  // Which product a prototype's copy is of, inside that copy.
  "product-of-prototype.ts",
]);

test("every way of saving in the store goes through the log", () => {
  const saves = Object.getOwnPropertyNames(KobbleStore.prototype).filter(
    (name) => /^(put|save)/.test(name),
  );
  assert.ok(saves.length > 5);
  const past = saves.filter(
    (name) =>
      !NOT_LOGGED.has(name) && !Object.hasOwn(LoggedStore.prototype, name),
  );
  assert.deepEqual(past, []);
});

test("no file of an exploration is written beside the store", () => {
  const folder = join(
    import.meta.dirname,
    "..",
    "src",
    "extensions",
    "explorations",
  );
  const writing = readdirSync(folder).filter((name) =>
    /\b(writeFileSync|appendFileSync|writeAtomically|writeText|writeFile)\(/.test(
      readFileSync(join(folder, name), "utf8"),
    ),
  );
  assert.deepEqual(
    writing.filter((name) => !WRITES_ITSELF.has(name)),
    [],
  );
});
