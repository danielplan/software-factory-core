import assert from "node:assert/strict";
import { test } from "node:test";

import { prototypeTool } from "../src/extensions/explorations/prototype-acts.ts";
import { asAt, withVersion } from "../src/extensions/explorations/history.ts";
import { withMoments } from "../src/extensions/explorations/moments.ts";
import { prototypeOf } from "../src/extensions/explorations/versions.ts";
import { Refused } from "../src/refused.ts";

// A prototype's states are the moments of the feature: each an address in
// the running prototype, set by Doodle, kept with every version.

const made = {
  id: "prototype-a",
  kind: "prototype" as const,
  agreed: false,
  place: null,
  by: "kobold" as const,
  key: "A",
  name: "Dark mode",
  difference: "",
  branch: "proto/X-1-a",
  tests: [],
  states: ["slow"],
};
const board = { things: [made], links: [] };

const moments = [
  { name: "First screen, light", opens: "/start?as=draft" },
  { name: "First screen, dark", opens: "/start?as=draft&state=dark" },
  { name: "Look menu open", opens: "/start?as=draft&state=menu" },
];

test("Doodle sets the moments of a prototype, and the data sets worth showing", () => {
  const set = withMoments(board, "A", { moments, data: ["empty"] });
  const now = prototypeOf(set, "A");
  assert.ok(now);
  assert.deepEqual(now.moments, moments);
  // The data sets named replace the states from before moments.
  assert.deepEqual(now.states, ["empty"]);
});

test("no data named: the data sets named before stay; none named at all clears them", () => {
  assert.deepEqual(
    prototypeOf(withMoments(board, "A", { moments }), "A")?.states,
    ["slow"],
  );
  assert.equal(
    prototypeOf(withMoments(board, "A", { moments, data: [] }), "A")?.states,
    undefined,
  );
});

test("a moment that cannot be opened, or is named twice, is refused", () => {
  const refused = (given: { name: string; opens: string }[]) => {
    assert.throws(() => withMoments(board, "A", { moments: given }), Refused);
  };
  refused([{ name: "Away", opens: "https://elsewhere.test/" }]);
  refused([{ name: "Two words", opens: "/a b" }]);
  refused([
    { name: "Same", opens: "/a" },
    { name: "same", opens: "/b" },
  ]);
  refused([]);
  assert.throws(() => withMoments(board, "Z", { moments }), Refused);
});

test("a version keeps the moments, and going back brings them back", () => {
  const set = withMoments(board, "A", { moments });
  const saved = withVersion(set, "A", {
    kind: "made",
    commit: "abcdef1",
    what: "Dark mode",
  });
  const now = prototypeOf(saved, "A");
  assert.ok(now?.history?.[0]);
  assert.deepEqual(now.history[0].moments, moments);
  const later = withMoments(saved, "A", {
    moments: [{ name: "Settings", opens: "/settings" }],
  });
  const laterMade = prototypeOf(later, "A");
  assert.ok(laterMade);
  assert.deepEqual(asAt(laterMade, now.history[0]).moments, moments);
});

test("the prototype tool's states action hands the moments to the factory", async () => {
  const seen: unknown[] = [];
  const tool = prototypeTool("X-1", {
    makers: () =>
      ({
        moments: (id: string, prototype: string, asked: unknown) => {
          seen.push([id, prototype, asked]);
          return "set";
        },
      }) as never,
    expert: { biggerNext: () => undefined } as never,
  });
  assert.equal(
    tool.moments("A", { moments, data: ["empty"] }).includes("3 states"),
    true,
  );
  assert.deepEqual(seen, [["X-1", "A", { moments, data: ["empty"] }]]);
});
