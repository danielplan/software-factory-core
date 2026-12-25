import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { acme } from "./sort-fixture.ts";
import { group as made } from "./try-out-fixture.ts";

// Signals sit in topics; a file from before topics still reads.

test("a file from before topics reads with every thing in Not sorted yet", () => {
  const { store, factory } = acme();
  const group = made();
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
});
