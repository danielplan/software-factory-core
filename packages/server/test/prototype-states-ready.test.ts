import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { explorationOf } from "../src/extensions/explorations/actions.ts";
import { withMoments } from "../src/extensions/explorations/moments.ts";
import { explorationsFactory } from "./explorations-factory.ts";
import { builds, prototypesOf, SERVER } from "./prototype-helpers.ts";

// A prototype with states is not ready until the factory has opened every
// one (decision 0101): Doodle is sent back with what is wrong, as its next
// turn, twice at most; then the prototype says on its card what is not right.

const moments = [
  { name: "First screen, light", opens: "/start" },
  { name: "First screen, dark", opens: "/start?state=dark" },
];

test("a prototype whose states look the same is not ready until they differ", async () => {
  const factory = await explorationsFactory([], SERVER);
  // The prototype reads `state=dark` only once Doodle fixes it.
  let reads = false;
  const { prototypes } = prototypesOf(factory, {
    shows: (address) =>
      reads || !address.includes("state=dark")
        ? address
        : address.replace("?state=dark", ""),
  });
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
      { prototype: "A", change: "Dark mode" },
      { "screen.txt": "one" },
    );
    told.length = 0;
    factory.store.saveBoard(
      "X-1",
      withMoments(factory.store.board("X-1"), "A", { moments }),
    );
    // Doodle builds again: its states are looked at before it is ready.
    const started = await prototypes.start(x1, {
      options: [],
      prototype: "A",
      change: "Add the dark way in",
    });
    writeFileSync(join(started.folder, "screen.txt"), "two");
    await prototypes.finish(x1, { said: "Done.", problem: null });
    assert.deepEqual(told, []);
    const heard = prototypes.states.take("X-1");
    assert.equal(heard.length, 1);
    assert.match(
      heard[0] ?? "",
      /“First screen, dark” looks the same as “First screen, light”/,
    );
    assert.deepEqual(prototypes.states.pending("X-1"), ["A"]);

    // Doodle fixes the way in, and its code changes: the states are fine now.
    reads = true;
    writeFileSync(join(started.folder, "screen.txt"), "three");
    await prototypes.finish(x1, { said: "Fixed.", problem: null });
    assert.deepEqual(told, ["ready A"]);
    assert.deepEqual(prototypes.states.pending("X-1"), []);
    assert.deepEqual(prototypes.states.take("X-1"), []);
  } finally {
    prototypes.close();
    await factory.close();
  }
});

test("Doodle is sent back twice, then the prototype says what is not right", async () => {
  const factory = await explorationsFactory([], SERVER);
  const { prototypes } = prototypesOf(factory, { shows: () => "same" });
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
      { prototype: "A", change: "Dark mode" },
      { "screen.txt": "one" },
    );
    told.length = 0;
    factory.store.saveBoard(
      "X-1",
      withMoments(factory.store.board("X-1"), "A", { moments }),
    );
    const started = await prototypes.start(x1, {
      options: [],
      prototype: "A",
      change: "Dark mode again",
    });
    writeFileSync(join(started.folder, "screen.txt"), "two");
    await prototypes.finish(x1, { said: "Done.", problem: null });
    assert.equal(prototypes.states.take("X-1").length, 1);
    // The second look finds the same thing, with no change to the code.
    await prototypes.finish(x1, { said: "Looked.", problem: null });
    assert.equal(prototypes.states.take("X-1").length, 1);
    assert.deepEqual(told, []);
    // The third look: it is said on the prototype for good.
    await prototypes.finish(x1, { said: "Looked.", problem: null });
    const [only, ...more] = told;
    assert.deepEqual(more, []);
    assert.ok(only);
    assert.match(only, /^failed A: The states are not right: .*looks the same/);
    assert.deepEqual(prototypes.states.pending("X-1"), []);
    assert.deepEqual(prototypes.states.take("X-1"), []);
  } finally {
    prototypes.close();
    await factory.close();
  }
});

test("a team stop sends nobody back", async () => {
  const factory = await explorationsFactory([], SERVER);
  const { prototypes } = prototypesOf(factory, { shows: () => "same" });
  try {
    const x1 = explorationOf(factory.store, "X-1");
    await builds(
      prototypes,
      x1,
      { prototype: "A", change: "Dark mode" },
      { "screen.txt": "one" },
    );
    factory.store.saveBoard(
      "X-1",
      withMoments(factory.store.board("X-1"), "A", { moments }),
    );
    const started = await prototypes.start(x1, {
      options: [],
      prototype: "A",
      change: "More",
    });
    writeFileSync(join(started.folder, "screen.txt"), "two");
    await prototypes.finish(x1, { said: "Done.", problem: null });
    prototypes.states.forget("X-1");
    assert.deepEqual(prototypes.states.take("X-1"), []);
    assert.deepEqual(prototypes.states.pending("X-1"), []);
  } finally {
    prototypes.close();
    await factory.close();
  }
});

test("`check` shows Doodle every state, and is refused for a prototype with none", async () => {
  const factory = await explorationsFactory([], SERVER);
  const { prototypes } = prototypesOf(factory, {
    shows: (address) => address,
  });
  try {
    const x1 = explorationOf(factory.store, "X-1");
    await builds(
      prototypes,
      x1,
      { prototype: "A", change: "Dark mode" },
      { "screen.txt": "one" },
    );
    await assert.rejects(prototypes.states.look("X-1", "A"), /no states yet/);
    factory.store.saveBoard(
      "X-1",
      withMoments(factory.store.board("X-1"), "A", { moments }),
    );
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
