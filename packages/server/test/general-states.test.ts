import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import type { ExplorationPage } from "../src/extensions/explorations/views.ts";
import { worldFactory } from "./world-factory.ts";

// A product with no made-up data of its own gets some on the fly: Doodle
// writes a few rows in the product's own tables (`run_app`, data), which the
// running app reads and changes.

const TABLES = {
  notes: [
    {
      id: "n-1",
      title: "Call the baker",
      body: "About the Monday order.",
      written_at: new Date().toISOString(),
    },
  ],
  people: [{ id: "p-1", name: "Mara" }],
};

async function turn(calls: [string, Record<string, unknown>][]): Promise<{
  factory: Awaited<ReturnType<typeof worldFactory>>;
  got: string[];
}> {
  const factory = await worldFactory([{ calls, reply: "Done." }]);
  writeFileSync(
    join(factory.project, "orders", "product.json"),
    JSON.stringify({ id: "orders", name: "Orders", kind: "x" }),
  );
  await factory.post("/api/kobble/explorations/say", {
    id: "X-1",
    text: "Think it through.",
  });
  for (;;) {
    const page = (await (
      await fetch(`${factory.base}/api/kobble/exploration?id=X-1`)
    ).json()) as ExplorationPage;
    if (page.talk.writing === null && factory.answers[0]) break;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  return { factory, got: factory.answers[0] };
}

test("Doodle writes the made-up data from the product's rows, and changes it", async () => {
  const { factory, got } = await turn([
    ["run_app", { action: "data", tables: TABLES, grows: ["nothing"] }],
    ["run_app", { action: "data", tables: TABLES, grows: ["notes"] }],
    [
      "run_app",
      {
        action: "data",
        changes: [
          { table: "people", op: "change", row: { id: "p-1", name: "Noor" } },
        ],
      },
    ],
    ["run_app", { action: "data" }],
  ]);
  try {
    const [unknown, made, changed, neither] = got;
    assert.match(unknown ?? "", /grows names tables that are not there/);
    assert.match(made ?? "", /Wrote the made-up data/);
    assert.match(changed ?? "", /Changed people/);
    assert.match(neither ?? "", /exactly one/);
    const rows = factory.store.world("X-1")?.tables.people;
    assert.deepEqual(rows, [{ id: "p-1", name: "Noor" }]);
  } finally {
    factory.close();
  }
});

test("the board learns that a running app reads its data when one asks for it", async () => {
  const { factory } = await turn([
    ["run_app", { action: "data", tables: TABLES }],
  ]);
  try {
    const reads = async () =>
      (
        (await (
          await fetch(`${factory.base}/api/kobble/exploration?id=X-1`)
        ).json()) as ExplorationPage
      ).situations.reads;
    assert.equal(await reads(), false);
    await factory.world("X-1");
    assert.equal(await reads(), true);
  } finally {
    factory.close();
  }
});
