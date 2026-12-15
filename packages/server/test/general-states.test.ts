import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import type { World } from "@software-factory/core";

import type { ExplorationPage } from "../src/extensions/explorations/views.ts";
import { worldFactory } from "./world-factory.ts";

// A product with no world of its own gets one on the fly: Doodle makes it
// from the product's own rows (`make_world`), the factory makes the general
// states it offers from them (only the ones the change handles), and Doodle
// adds the states it finds (`add_state`) and drops one that looks the same on
// the page (`drop_state`).

const ALL = [
  "empty",
  "first-visit",
  "busy",
  "long-values",
  "service-failing",
  "slow-load",
  "old-record",
];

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

test("Doodle makes the world from the product's rows; the states follow, and the board offers them", async () => {
  const { factory, got } = await turn([
    [
      "make_world",
      {
        tables: TABLES,
        signed_in: { member: "p-1" },
        grows: ["notes"],
        offer: ALL,
      },
    ],
    ["make_world", { tables: TABLES, grows: ["nothing"] }],
  ]);
  try {
    assert.match(
      got[0] ?? "",
      /Made the world .*everyday, empty, first-visit, busy/,
    );
    assert.match(
      got[1] ?? "",
      /grows names tables that are not there: nothing/,
    );
    const world = factory.store.world("X-1");
    assert.ok(world);
    assert.equal(world.situation, "everyday");
    assert.deepEqual(world.signed_in, { member: "p-1" });
    const page = (await (
      await fetch(`${factory.base}/api/kobble/exploration?id=X-1`)
    ).json()) as ExplorationPage;
    assert.equal(page.situations.kind, "world");
    assert.deepEqual(
      page.situations.names.map((one) => one.key),
      [
        "everyday",
        "empty",
        "first-visit",
        "busy",
        "long-values",
        "service-failing",
        "slow-load",
        "old-record",
      ],
    );
    // One tap swaps the data: busy has 200 notes, the people stay.
    const picked = async (situation: string) => {
      await factory.post("/api/kobble/explorations/situation", {
        id: "X-1",
        situation,
      });
      return (await (await factory.world("X-1")).json()) as World;
    };
    const busy = await picked("busy");
    assert.equal(busy.tables.notes?.length, 200);
    assert.equal(busy.tables.people?.length, 1);
    assert.equal((await picked("empty")).tables.notes?.length, 0);
    // A failing service and a slow load are flags next to the data.
    const failing = await picked("service-failing");
    assert.equal(failing.failing, true);
    assert.equal(failing.tables.notes?.length, 1);
    assert.equal((await picked("slow-load")).slow_ms, 6000);
    const back = await picked("everyday");
    assert.equal(back.failing, undefined);
    assert.equal(back.slow_ms, undefined);
    // The version only counts up: made, then five picks.
    assert.equal(back.version, 6);
    // The states stay in the exploration, not in the product.
    assert.deepEqual(
      Object.keys(factory.store.world("X-1") ?? {}).sort((a, b) =>
        a.localeCompare(b),
      ),
      ["signed_in", "situation", "tables", "version"],
    );
  } finally {
    factory.close();
  }
});

test("Doodle adds the states it finds: its own rows or the world's, a failing service, a slow load", async () => {
  const { factory, got } = await turn([
    [
      "add_state",
      { key: "first-week", name: "A first week", about: "Two notes." },
    ],
    [
      "add_state",
      {
        key: "baker-down",
        name: "The baker's service is down",
        about: "Every call fails.",
        failing: true,
        show: true,
      },
    ],
    [
      "add_state",
      {
        key: "first-week",
        name: "A first week",
        about: "Now with notes.",
        tables: TABLES,
      },
    ],
    ["add_state", { key: "x", name: "", about: "" }],
  ]);
  try {
    assert.match(got[0] ?? "", /Added the state first-week/);
    assert.match(got[1] ?? "", /the prototypes show it now/);
    assert.match(got[2] ?? "", /Added the state first-week/);
    const world = factory.store.world("X-1");
    assert.ok(world);
    assert.equal(world.situation, "baker-down");
    assert.equal(world.failing, true);
    const page = (await (
      await fetch(`${factory.base}/api/kobble/exploration?id=X-1`)
    ).json()) as ExplorationPage;
    // A state with the same key is replaced, not added twice.
    assert.deepEqual(
      page.situations.names.map((one) => one.key),
      ["everyday", "first-week", "baker-down"],
    );
  } finally {
    factory.close();
  }
});

test("make_world offers no general state unless asked: the everyday one, and only the ones named", async () => {
  const { factory, got } = await turn([
    ["make_world", { tables: TABLES, grows: ["notes"] }],
    ["make_world", { tables: TABLES, offer: ["busy", "holidays"] }],
    ["make_world", { tables: TABLES, grows: ["notes"], offer: ["busy"] }],
  ]);
  try {
    assert.match(got[0] ?? "", /Made the world .*with the states: everyday\b/);
    assert.match(got[1] ?? "", /not general ones: holidays/);
    assert.match(got[2] ?? "", /Made the world/);
    const page = (await (
      await fetch(`${factory.base}/api/kobble/exploration?id=X-1`)
    ).json()) as ExplorationPage;
    assert.deepEqual(
      page.situations.names.map((one) => one.key),
      ["everyday", "busy"],
    );
  } finally {
    factory.close();
  }
});

test("drop_state takes a state away: the board no longer offers it, never the everyday one", async () => {
  const { factory, got } = await turn([
    ["make_world", { tables: TABLES, offer: ["empty", "slow-load"] }],
    ["add_state", { key: "first-week", name: "A first week", about: "Two." }],
    [
      "add_state",
      {
        key: "baker-down",
        name: "Down",
        about: "Fails.",
        failing: true,
        show: true,
      },
    ],
    ["drop_state", { key: "empty" }],
    ["drop_state", { key: "baker-down" }],
    ["drop_state", { key: "everyday" }],
    ["drop_state", { key: "never-there" }],
  ]);
  try {
    assert.match(got[3] ?? "", /Dropped the state empty/);
    assert.match(got[4] ?? "", /Dropped the state baker-down/);
    assert.match(got[5] ?? "", /not a state that can be dropped/);
    assert.match(got[6] ?? "", /not a state that can be dropped/);
    const page = (await (
      await fetch(`${factory.base}/api/kobble/exploration?id=X-1`)
    ).json()) as ExplorationPage;
    assert.deepEqual(
      page.situations.names.map((one) => one.key),
      ["everyday", "slow-load", "first-week"],
    );
    // The world was showing the dropped state: it is back to everyday.
    assert.equal(factory.store.world("X-1")?.situation, "everyday");
  } finally {
    factory.close();
  }
});

test("the board learns that a prototype reads the world when one asks for it", async () => {
  const { factory } = await turn([
    ["make_world", { tables: TABLES, offer: ["empty"] }],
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

test("a product with a world of its own keeps it: make_world is refused, add_state adds to it", async () => {
  const factory = await worldFactory([
    {
      calls: [
        ["make_world", { tables: TABLES }],
        [
          "add_state",
          {
            key: "everyday",
            name: "Mine",
            about: "Clashes with the product's.",
          },
        ],
        [
          "add_state",
          {
            key: "slow",
            name: "Slow",
            about: "A slow day.",
            slow_ms: 3000,
            show: true,
          },
        ],
      ],
      reply: "Done.",
    },
  ]);
  try {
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
    const [made, clash, slow] = factory.answers[0];
    assert.match(made ?? "", /This product has situations of its own/);
    assert.match(clash ?? "", /everyday is a situation of the product/);
    assert.match(slow ?? "", /Added the state slow/);
    const world = factory.store.world("X-1");
    assert.ok(world);
    assert.equal(world.situation, "slow");
    assert.equal(world.slow_ms, 3000);
    assert.equal(world.tables.basket_lines?.length, 2);
  } finally {
    factory.close();
  }
});
