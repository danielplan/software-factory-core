import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import type { World } from "@software-factory/core";

import type { ExplorationPage } from "../src/extensions/explorations/views.ts";
import { inGit } from "./git-project.ts";
import { worldFactory } from "./world-factory.ts";

// The situation switch on a prototype shows only when the product changes
// with situations (a world folder, or `prototype.situations` for its own
// demo), and Doodle is told which.

// Orders without its world folder: a product that has no situations.
function withoutWorld(project: string): void {
  writeFileSync(
    join(project, "orders", "product.json"),
    JSON.stringify({ id: "orders", name: "Orders", kind: "x" }),
  );
}

// The project's prototype commands, with the reset command that makes data
// for the situation it is told (FACTORY_SITUATION) and the situations named.
// Like a start command it keeps running: one that ends counts as a crash.
function nameSituations(root: string, base: string): void {
  const file = join(root, "factory.json");
  const company = JSON.parse(readFileSync(file, "utf8")) as {
    prototype: Record<string, unknown>;
  };
  writeFileSync(
    file,
    JSON.stringify({
      ...company,
      prototype: {
        ...company.prototype,
        reset: `sh -c 'echo "$FACTORY_SITUATION" > situation.tmp; mv situation.tmp situation.txt; echo FACTORY_URL=${base}; exec sleep 600'`,
        situations: [
          { key: "ordinary-day", name: "An ordinary day" },
          { key: "first-visit", name: "A first visit" },
        ],
      },
    }),
  );
}

// Says a line to Doodle and waits until it has had `turns` turns and written.
async function sayAndWait(
  factory: Awaited<ReturnType<typeof worldFactory>>,
  turns: number,
): Promise<void> {
  await factory.post("/api/kobble/explorations/say", {
    id: "X-1",
    text: "Hello",
  });
  for (;;) {
    const page = (await (
      await fetch(`${factory.base}/api/kobble/exploration?id=X-1`)
    ).json()) as ExplorationPage;
    if (page.talk.writing === null && factory.seen.length >= turns) return;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}

test("a product with no world still has one: the board offers its states at once, and Doodle is told to make the world from the product's data", async () => {
  const factory = await worldFactory([{ calls: [], reply: "Fine." }]);
  try {
    withoutWorld(factory.project);
    const page = (await (
      await fetch(`${factory.base}/api/kobble/exploration?id=X-1`)
    ).json()) as ExplorationPage;
    assert.equal(page.situations.kind, "world");
    // Blank: no rows yet, and nothing offered but the everyday one until
    // Doodle makes the world: no switch to show. Nothing has read it yet.
    assert.deepEqual(
      page.situations.names.map((one) => one.key),
      ["everyday"],
    );
    assert.equal(page.situations.reads, false);
    assert.equal(page.situations.current, "everyday");
    await sayAndWait(factory, 1);
    const prompt = factory.seen[0]?.prompt ?? "";
    assert.match(prompt, /this product has no made-up world yet/);
    assert.match(prompt, /`make_world`/);
  } finally {
    factory.close();
  }
});

test("a product with a world is told so, and a product with situations of its own offers them without a world", async () => {
  const factory = await worldFactory([
    { calls: [], reply: "Fine." },
    { calls: [], reply: "Fine." },
  ]);
  try {
    const say = () => sayAndWait(factory, factory.seen.length + 1);
    await say();
    assert.match(
      factory.seen[0]?.prompt ?? "",
      /Situations: this exploration has a made-up world/,
    );
    withoutWorld(factory.project);
    nameSituations(factory.root, factory.base);
    await say();
    const page = (await (
      await fetch(`${factory.base}/api/kobble/exploration?id=X-1`)
    ).json()) as ExplorationPage;
    assert.deepEqual(page.situations, {
      kind: "own",
      names: [
        { key: "ordinary-day", name: "An ordinary day", about: "" },
        { key: "first-visit", name: "A first visit", about: "" },
      ],
      current: "ordinary-day",
      reads: true,
      switches: 0,
    });
    assert.match(
      factory.seen.at(-1)?.prompt ?? "",
      /its prototype has its own demo, which the team can switch to ordinary-day, first-visit/,
    );
  } finally {
    factory.close();
  }
});

test("switching a situation starts the prototype again through its reset command, told the situation", async () => {
  const factory = await worldFactory([
    {
      calls: [
        ["prototype", { action: "start", choice: "choice-1", options: ["C"] }],
      ],
      reply: "Built it.",
    },
  ]);
  try {
    withoutWorld(factory.project);
    nameSituations(factory.root, factory.base);
    // Committed with the situations: the prototype's copy knows them.
    inGit(factory.project);
    await factory.post("/api/kobble/explorations/say", {
      id: "X-1",
      text: "Show me option C",
    });
    const copy = join(factory.project, "..", "project-prototypes", "X-1", "c");
    const run = async () =>
      (
        (await (
          await fetch(`${factory.base}/api/kobble/exploration?id=X-1`)
        ).json()) as ExplorationPage
      ).runs.find((one) => one.version === "C");
    while ((await run())?.making !== false)
      await new Promise((resolve) => setTimeout(resolve, 20));
    const switched = await factory.post("/api/kobble/explorations/situation", {
      id: "X-1",
      key: "C",
      situation: "first-visit",
    });
    assert.equal(switched.status, 200);
    // It shows the new situation once it runs again: the command says its
    // address only after it wrote what it was told. The file alone is too
    // early a sign, since the shell makes it before it writes into it.
    let now = await run();
    while (now?.state !== "running" || now.situation !== "first-visit") {
      await new Promise((resolve) => setTimeout(resolve, 20));
      now = await run();
    }
    assert.equal(
      readFileSync(join(copy, "situation.txt"), "utf8").trim(),
      "first-visit",
    );
    // A situation nobody named is refused, and the prototype stays in it.
    const refused = await factory.post("/api/kobble/explorations/situation", {
      id: "X-1",
      key: "C",
      situation: "holidays",
    });
    assert.equal(refused.status, 409);
    assert.equal((await run())?.situation, "first-visit");
  } finally {
    factory.close();
  }
});

test("switching the situation twice on an unchanged world: the version rises each time, a prototype that polls gets the other data, and the board is told to load its frames again", async () => {
  const factory = await worldFactory();
  try {
    const poll = async () =>
      (await (await factory.world("X-1")).json()) as World;
    const page = async () =>
      (
        (await (
          await fetch(`${factory.base}/api/kobble/exploration?id=X-1`)
        ).json()) as ExplorationPage
      ).situations;
    const pick = (situation: string) =>
      factory.post("/api/kobble/explorations/situation", {
        id: "X-1",
        situation,
      });
    const ids = (world: World) =>
      (world.tables.basket_lines ?? []).map((row) => row.id);
    const first = await poll();
    assert.equal(first.version, 1);
    assert.equal((await page()).switches, 0);
    // A row Doodle added: the switch starts fresh, so it goes.
    await factory.world("X-1", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        version: 1,
        changes: [{ table: "basket_lines", op: "remove", row: { id: "b-1" } }],
      }),
    });
    assert.equal((await pick("first-visit")).status, 200);
    const other = await poll();
    assert.equal(other.situation, "first-visit");
    assert.equal(other.version, 3);
    assert.notDeepEqual(ids(other), ids(first));
    assert.equal((await page()).switches, 1);
    // Back to the same situation twice: a new version each time, the data
    // as the situation made it.
    assert.equal((await pick("first-visit")).status, 200);
    const again = await poll();
    assert.equal(again.version, 4);
    assert.deepEqual(ids(again), ids(other));
    assert.equal((await page()).switches, 2);
    assert.equal((await pick("everyday")).status, 200);
    const back = await poll();
    assert.equal(back.version, 5);
    assert.deepEqual(ids(back), ids(first));
    // A refused switch changes nothing.
    assert.equal((await pick("holidays")).status, 409);
    assert.equal((await poll()).version, 5);
    assert.equal((await page()).switches, 3);
  } finally {
    factory.close();
  }
});
