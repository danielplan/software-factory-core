import assert from "node:assert/strict";
import { test } from "node:test";

import type { TFunction } from "i18next";

import { mergingWords } from "../src/extensions/factory/merging-words.ts";

// The words a card being merged says, by where the merge is.

const t = ((key: string, values?: object) =>
  `${key} ${values ? JSON.stringify(values) : ""}`.trim()) as TFunction;
const said = (merging: Parameters<typeof mergingWords>[0]) =>
  mergingWords(merging, t);

test("a merge says where it is", () => {
  assert.equal(said({ phase: "main", resolve: false }), "factory.merging.main");
  assert.equal(
    said({ phase: "settling", files: 2, resolve: false }),
    'factory.merging.settlingFiles {"count":2}',
  );
  assert.equal(
    said({ phase: "settling", resolve: false }),
    "factory.merging.settling",
  );
});

test("a waiting one says what it waits for", () => {
  assert.equal(
    said({ phase: "waiting", after: 942, resolve: false }),
    'factory.merging.mergesAfter {"card":942}',
  );
  assert.equal(
    said({ phase: "waiting", after: 942, resolve: true }),
    'factory.merging.resolvesAfter {"card":942}',
  );
  assert.equal(
    said({ phase: "waiting", resolve: false }),
    "factory.merging.waitingMerge",
  );
});

test("a card tested with others, or red with them, says so", () => {
  assert.equal(
    said({ phase: "tests", with: [12, 14], resolve: false }),
    'factory.merging.testsWith {"cards":["#12","#14"]}',
  );
  assert.equal(
    said({ phase: "waiting", redWith: [12], after: 12, resolve: false }),
    'factory.merging.redWith {"cards":["#12"]}',
  );
});
