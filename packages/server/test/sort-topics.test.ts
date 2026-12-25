import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { groupsOf } from "../src/extensions/signals/sort.ts";
import { withWords } from "../src/extensions/signals/sorter-helpers.ts";
import { acme, inputOf, SAID } from "./sort-fixture.ts";

// Signals sit in topics; a file from before topics still reads.

test("a file from before topics reads with every thing in Not sorted yet; new words move a thing to the way its type decides", () => {
  const { store, factory } = acme();
  const [group] = groupsOf(SAID, inputOf(store));
  assert.ok(group);
  const older = Object.fromEntries(
    Object.entries(group).filter(
      ([key]) => !["topic", "about", "detail"].includes(key),
    ),
  );
  writeFileSync(
    join(factory, "kobble", "signals", ".sorting.json"),
    JSON.stringify({ at: null, sorted: [], groups: [older], done: [] }),
  );
  const [read] = store.sorting().groups;
  assert.deepEqual([read?.topic, read?.about, read?.detail], [null, "", ""]);
  assert.equal(read?.title, group.title);
  // Written again as a wish: no longer handed off, so no card to join.
  const carded = { ...group, card: 41 };
  const wish = withWords(carded, {
    title: "A wish",
    about: "a",
    detail: "b",
    type: "wish",
  });
  assert.deepEqual([wish.kind, wish.card], ["explore", null]);
  const same = withWords(carded, {
    title: "Still a bug",
    about: "a",
    detail: "b",
    type: "bug",
  });
  assert.deepEqual([same.kind, same.card], ["handoff", 41]);
});
