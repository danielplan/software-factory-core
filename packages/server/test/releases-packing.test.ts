import assert from "node:assert/strict";
import { test } from "node:test";

import type { ReleaseNotes } from "@software-factory/core";

import { empty, request, routesOf } from "./releases-world.ts";

// What Parcel packed: merges packed once and packed again after another,
// what the team asked for kept, and only what was shown shipped.

test("several merges are packed once; a merge after packing is shown at once and packed again", async () => {
  const world = {
    ...empty(),
    tags: ["v1.4.3"],
    requests: [request(5), request(6)],
    after: ["sha5"],
  };
  const notes: ReleaseNotes = {
    en: [{ kind: "Fixed", title: "Five.", text: "" }],
  };
  const { coming, pack, seen } = routesOf(world, {
    act: false,
    why: "Only fixes",
    notes,
  });
  await pack();
  assert.equal(seen.length, 1);
  const packed = await coming();
  world.after = ["sha5", "sha6"];
  let answer = () => {};
  world.held = new Promise<void>((resolve) => {
    answer = resolve;
  });
  const stale = await coming();
  assert.equal(stale.written, false);
  assert.equal(stale.packing, true);
  assert.deepEqual(
    stale.notes?.en.map((one) => one.title),
    ["Five.", "Change 6"],
  );
  assert.notEqual(stale.seen, packed.seen);
  answer();
  await pack();
  assert.equal(seen.length, 2);
  assert.match(String(seen[1]), /#6 Change 6/);
});

test("what was asked for in the notes and the number typed stay when something new is merged", async () => {
  const world = {
    ...empty(),
    tags: ["v1.4.3"],
    requests: [request(5), request(6)],
    after: ["sha5"],
  };
  const { call, coming, pack, seen } = routesOf(world, {
    act: false,
    why: "Only fixes",
    notes: { en: [{ kind: "Fixed", title: "Five.", text: "" }] },
  });
  await pack();
  await call("POST /api/releases/change", { line: "Say more" });
  await call("POST /api/releases/number", { number: "1.6.0" });
  world.after = ["sha5", "sha6"];
  await pack();
  assert.match(
    String(seen.at(-1)),
    /asked for these changes to the notes:\n- Say more/,
  );
  const shown = await coming();
  assert.equal(shown.next, "1.6.0");
  assert.equal(shown.chosen, true);
  world.tags.push("v1.6.0");
  assert.equal((await coming()).chosen, false, "no longer allowed");
});

test("what changed since the page showed it is not shipped", async () => {
  const world = {
    ...empty(),
    tags: ["v1.4.3"],
    requests: [request(5), request(6)],
    after: ["sha5"],
  };
  const { call, coming, asked } = routesOf(world, "fails");
  const shown = await coming();
  world.after = ["sha5", "sha6"];
  await assert.rejects(
    call("POST /api/releases", { number: shown.next, seen: shown.seen }),
    /This changed since you looked/,
  );
  assert.ok(!asked.some((args) => args[0] === "release"));
});
