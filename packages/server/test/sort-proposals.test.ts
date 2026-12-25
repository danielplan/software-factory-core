import assert from "node:assert/strict";
import { test } from "node:test";

import { group } from "./try-out-fixture.ts";
import { sieving } from "./pretend-sieve.ts";
import { acme } from "./sort-fixture.ts";
import { sorterOn } from "./sorter-fixture.ts";

// A proposal of Sieve's changes nothing until the team says Yes.

test("Yes to a proposal changes the things; No only takes it away", () => {
  const { store, factory } = acme();
  const rename = {
    id: "P-1",
    act: "rename" as const,
    with: null,
    signals: [],
    title: "Export is buried",
    why: "Clearer.",
  };
  const merge = { ...rename, id: "P-2", act: "merge" as const, with: "G-2" };
  store.saveSorting({
    at: null,
    sorted: ["S-0002", "S-0003"],
    done: [],
    groups: [
      group({ title: "Export is hard to find", proposals: [rename, merge] }),
      group({
        id: "G-2",
        signals: ["S-0003"],
        ticket: {
          number: 12,
          url: "https://example.com/12",
          borrowed: false,
          wrote: null,
          theirs: true,
        },
      }),
    ],
  });
  const sorter = sorterOn(store, factory, sieving([]).claude);
  // Nothing changed yet.
  assert.equal(sorter.view().groups[0]?.title, "Export is hard to find");
  sorter.answer("G-1", "P-1", true);
  assert.equal(sorter.view().groups[0]?.title, "Export is buried");
  assert.throws(() => {
    sorter.answer("G-1", "P-1", true);
  }, /There is no proposal/);
  sorter.answer("G-1", "P-2", true);
  assert.deepEqual(
    sorter.view().groups.map((one) => [one.id, one.signals]),
    [["G-1", ["S-0002", "S-0003"]]],
  );
  // The ticket that was joined waits to be closed on the board.
  assert.deepEqual(store.sorting().closing, [{ number: 12, into: "G-1" }]);
});
