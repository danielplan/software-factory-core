import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { explorationOf } from "../src/extensions/explorations/actions.ts";
import { explorationsFactory } from "./explorations-factory.ts";
import { builds, prototypesOf, SERVER } from "./prototype-helpers.ts";

// A prototype with states is not ready until the factory has opened every
// one (decision 0102): Doodle is sent back with what is wrong, as its next
// turn, twice at most; then the prototype says on its card what is not right.

const moments = [
  { name: "First screen, light", opens: "/start" },
  { name: "First screen, dark", opens: "/start?state=dark" },
];

// A prototype A with its states set, and Doodle at work on it again: `turn`
// writes a file into its copy and ends the turn, which has the factory look
// at the states. `shows` is what each address looks like.
async function withStates(
  shows: (address: string) => string,
  run: (on: {
    prototypes: ReturnType<typeof prototypesOf>["prototypes"];
    told: string[];
    turn: (said: string, code?: string) => Promise<void>;
  }) => Promise<void>,
) {
  const factory = await explorationsFactory([], SERVER);
  const { prototypes } = prototypesOf(factory, { shows });
  const told: string[] = [];
  prototypes.whenDone({
    ready: (_id, key) => told.push(`ready ${key}`),
    failed: (_id, key, why) => told.push(`failed ${key}: ${why}`),
  });
  try {
    const x1 = explorationOf(factory.store, "X-1");
    await builds(
      prototypes,
      x1,
      { card: "prototype-a", change: "Dark mode" },
      { "screen.txt": "one" },
    );
    told.length = 0;
    const board = factory.store.board("X-1");
    factory.store.saveBoard("X-1", {
      ...board,
      things: board.things.map((one) =>
        one.id === "prototype-a" ? { ...one, moments } : one,
      ),
    });
    const started = await prototypes.start(x1, {
      card: "prototype-a",
      change: "Add the dark way in",
    });
    const turn = async (said: string, code?: string) => {
      if (code) writeFileSync(join(started.folder, "screen.txt"), code);
      await prototypes.finish(x1, { said, problem: null });
    };
    await run({ prototypes, told, turn });
  } finally {
    prototypes.close();
    await factory.close();
  }
}

test("a prototype whose states look the same is not ready until they differ", async () => {
  // The prototype reads `state=dark` only once Doodle fixes it.
  let reads = false;
  await withStates(
    (address) =>
      reads || !address.includes("state=dark")
        ? address
        : address.replace("?state=dark", ""),
    async ({ prototypes, told, turn }) => {
      await turn("Done.", "two");
      assert.deepEqual(told, []);
      const heard = prototypes.states.take("X-1");
      assert.equal(heard.length, 1);
      assert.match(
        heard[0] ?? "",
        /“First screen, dark” looks the same as “First screen, light”/,
      );
      assert.deepEqual(prototypes.states.pending("X-1"), ["A"]);

      // Doodle fixes the way in, and its code changes: the states are fine.
      reads = true;
      await turn("Fixed.", "three");
      assert.deepEqual(told, ["ready A"]);
      assert.deepEqual(prototypes.states.pending("X-1"), []);
      assert.deepEqual(prototypes.states.take("X-1"), []);
    },
  );
});

test("Doodle is sent back twice, then the prototype says what is not right", async () => {
  await withStates(
    () => "same",
    async ({ prototypes, told, turn }) => {
      await turn("Done.", "two");
      assert.equal(prototypes.states.take("X-1").length, 1);
      // The second look finds the same thing, with no change to the code.
      await turn("Looked.");
      assert.equal(prototypes.states.take("X-1").length, 1);
      assert.deepEqual(told, []);
      // The third look: it is said on the prototype for good.
      await turn("Looked.");
      const [only, ...more] = told;
      assert.deepEqual(more, []);
      assert.ok(only);
      assert.match(
        only,
        /^failed A: Its addresses are not right: .*looks the same/,
      );
      assert.deepEqual(prototypes.states.pending("X-1"), []);
      assert.deepEqual(prototypes.states.take("X-1"), []);
    },
  );
});

test("a team stop sends nobody back", async () => {
  await withStates(
    () => "same",
    async ({ prototypes, turn }) => {
      await turn("Done.", "two");
      prototypes.states.forget("X-1");
      assert.deepEqual(prototypes.states.take("X-1"), []);
      assert.deepEqual(prototypes.states.pending("X-1"), []);
    },
  );
});

test("`check` shows Doodle every state, and is refused for a prototype with none", async () => {
  const factory = await explorationsFactory([], SERVER);
  const { prototypes } = prototypesOf(factory, { shows: (address) => address });
  try {
    const x1 = explorationOf(factory.store, "X-1");
    await builds(
      prototypes,
      x1,
      { card: "prototype-a", change: "Dark mode" },
      { "screen.txt": "one" },
    );
    await assert.rejects(
      prototypes.states.look("X-1", "A"),
      /lists no address/,
    );
    const board = factory.store.board("X-1");
    factory.store.saveBoard("X-1", {
      ...board,
      things: board.things.map((one) =>
        one.id === "prototype-a" ? { ...one, moments } : one,
      ),
    });
    const said = await prototypes.states.look("X-1", "A");
    assert.match(said, /each opens, no two look the same/);
    assert.match(
      said,
      /“First screen, dark” at \/start\?state=dark: picture .*\.png/,
    );
  } finally {
    prototypes.close();
    await factory.close();
  }
});
