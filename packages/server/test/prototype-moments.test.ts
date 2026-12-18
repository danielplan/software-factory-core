import assert from "node:assert/strict";
import { test } from "node:test";

import type { Board } from "@software-factory/core";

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

test("a moment is saved with the data the prototype shows now, unless Doodle gave it", () => {
  const set = withMoments(
    board,
    "A",
    {
      moments: [
        { name: "Orders page", opens: "/orders" },
        { name: "Nothing overdue", opens: "/orders", data: "empty" },
      ],
    },
    false,
    "busy-week",
  );
  assert.deepEqual(
    prototypeOf(set, "A")?.moments?.map(({ data }) => data),
    ["busy-week", "empty"],
  );
  // No data set known (a product without any): none is saved.
  assert.equal(
    prototypeOf(withMoments(board, "A", { moments }), "A")?.moments?.[0]?.data,
    undefined,
  );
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

// The prototype saved as a version.
function savedAs(set: Board) {
  const saved = withVersion(set, "A", {
    kind: "made",
    commit: "abcdef1",
    what: "Dark mode",
  });
  const now = prototypeOf(saved, "A");
  assert.ok(now?.history?.[0]);
  return { saved, now, first: now.history[0] };
}

test("a version keeps the moments, and going back brings them back", () => {
  const { saved, first } = savedAs(withMoments(board, "A", { moments }));
  assert.deepEqual(first.moments, moments);
  const later = withMoments(saved, "A", {
    moments: [{ name: "Settings", opens: "/settings" }],
  });
  const laterMade = prototypeOf(later, "A");
  assert.ok(laterMade);
  assert.deepEqual(asAt(laterMade, first).moments, moments);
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

const shown = [
  { name: "First screen, light", opens: "/start", screen: "Welcome" },
  { name: "Settings, Appearance", opens: "/settings", screen: "Settings" },
];

test("every screen the plan names has a state or a reason", () => {
  const set = withMoments(board, "A", {
    moments: shown,
    screens: ["Welcome", "settings", "Chat"],
    leftOut: [{ screen: "Chat", why: "the same button as Welcome" }],
  });
  const now = prototypeOf(set, "A");
  assert.ok(now);
  assert.deepEqual(now.moments, shown);
  assert.deepEqual(now.leftOut, [
    { screen: "Chat", why: "the same button as Welcome" },
  ]);
  // Set again without reasons, the old ones go.
  assert.equal(
    prototypeOf(
      withMoments(set, "A", {
        moments: shown,
        screens: ["Welcome", "Settings"],
      }),
      "A",
    )?.leftOut,
    undefined,
  );
});

test("a screen with no state and no reason is named in the refusal", () => {
  assert.throws(
    () =>
      withMoments(board, "A", {
        moments: shown,
        screens: ["Welcome", "Settings", "Chat", "Quick questions"],
      }),
    (error) =>
      error instanceof Refused &&
      /“Chat”, “Quick questions”, and no state shows them/.test(error.message),
  );
  assert.throws(
    () =>
      withMoments(board, "A", {
        moments: shown,
        screens: ["Welcome", "Settings"],
        leftOut: [{ screen: "Menu", why: "x" }],
      }),
    /“Menu” is left out but is not one of the screens/,
  );
});

test("a plan with UI/UX lines asks for its screens", () => {
  assert.throws(
    () => withMoments(board, "A", { moments: shown }, true),
    /Name the screens the plan names/,
  );
  // No plan lines about screens: no screens asked for.
  assert.ok(withMoments(board, "A", { moments: shown }, false));
});

test("a version keeps the screens left out, and going back brings them back", () => {
  const set = withMoments(board, "A", {
    moments: shown,
    screens: ["Welcome", "Settings", "Chat"],
    leftOut: [{ screen: "Chat", why: "the same button" }],
  });
  const { saved, now, first } = savedAs(set);
  assert.deepEqual(first.leftOut, now.leftOut);
  const later = withMoments(saved, "A", { moments: shown });
  const laterMade = prototypeOf(later, "A");
  assert.ok(laterMade);
  assert.deepEqual(asAt(laterMade, first).leftOut, now.leftOut);
});

test("the prototype tool's check and situation actions go to the factory", async () => {
  const seen: unknown[] = [];
  const tool = prototypeTool("X-1", {
    makers: () =>
      ({
        check: (id: string, prototype: string) => {
          seen.push(["check", id, prototype]);
          return Promise.resolve("every state opened");
        },
        situation: (id: string, prototype: string, situation: string) => {
          seen.push(["situation", id, prototype, situation]);
          return Promise.resolve();
        },
      }) as never,
    expert: { biggerNext: () => undefined } as never,
  });
  assert.equal(await tool.check("A"), "every state opened");
  assert.match(await tool.situation("A", "busy"), /“busy”/);
  assert.deepEqual(seen, [
    ["check", "X-1", "A"],
    ["situation", "X-1", "A", "busy"],
  ]);
});
