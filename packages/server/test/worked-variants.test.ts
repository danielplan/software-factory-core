import assert from "node:assert/strict";
import { test } from "node:test";

import type { Board, KobbleStore } from "@software-factory/core";

import type { PrototypeMode } from "../src/prototypes/mode.ts";
import { wayPrototype } from "../src/extensions/explorations/one-way.ts";
import type { Made } from "../src/extensions/explorations/versions.ts";
import { withVariant } from "../src/extensions/explorations/versions.ts";
import {
  keepWorkedVariants,
  QUIET_MS,
  variantToKeep,
  WorkedVariants,
  workedOnAfter,
} from "../src/extensions/explorations/worked-variants.ts";

const AT = "2026-12-09T10:00:00.000Z";
const LATER = Date.parse(AT) + QUIET_MS;

function twoVariants(): Made {
  const { board } = wayPrototype({ things: [], links: [] }, "X-1", {
    name: "One",
    difference: "The first way.",
  });
  const [made] = board.things;
  assert.ok(made?.kind === "prototype");
  return withVariant(made, { name: "Two", difference: "The second way." }).made;
}

test("changes on one variant only mark it; one on another ends it; one for all leaves it", () => {
  let made = twoVariants();
  made = { ...made, ...workedOnAfter(made, "A", AT) };
  assert.deepEqual(made.workedOn, { variant: "A", only: true, at: AT });
  made = { ...made, ...workedOnAfter(made, undefined, AT) };
  assert.equal(made.workedOn?.only, true);
  made = { ...made, ...workedOnAfter(made, "B", AT) };
  assert.equal(made.workedOn?.only, false);
  made = { ...made, ...workedOnAfter(made, "B", AT) };
  assert.equal(made.workedOn?.only, false);
});

test("a variant worked on alone is kept once it was quiet long enough", () => {
  const base = twoVariants();
  const made = { ...base, ...workedOnAfter(base, "B", AT) };
  assert.equal(variantToKeep(made, LATER - 1), null);
  assert.equal(variantToKeep(made, LATER), "B");
  const mixed = { ...made, ...workedOnAfter(made, "A", AT) };
  assert.equal(variantToKeep(mixed, LATER), null);
  // Adding a variant starts over.
  const added = withVariant(made, { name: "Three", difference: "Third." });
  assert.equal(added.made.workedOn, undefined);
});

test("one variant alone has nothing to keep", () => {
  const { board } = wayPrototype({ things: [], links: [] }, "X-1", {
    name: "One",
    difference: "The only way.",
  });
  const [made] = board.things;
  assert.ok(made?.kind === "prototype");
  assert.deepEqual(workedOnAfter(made, "A", AT), {});
});

test("the look keeps due variants of open explorations, not while Doodle makes them", () => {
  const made = { ...twoVariants(), ...workedOnAfter(twoVariants(), "B", AT) };
  const board: Board = { things: [made], links: [] };
  const store = {
    all: () => [
      { id: "X-1", status: "exploring" },
      { id: "X-2", status: "done" },
    ],
    board: () => board,
  } as unknown as KobbleStore;
  let making = true;
  const mode = {
    runOf: () => ({ making }),
  } as unknown as PrototypeMode;
  const kept: string[] = [];
  const worked = new WorkedVariants({
    records: () => store,
    mode,
    now: () => LATER,
    keep: (id, key, variant) => kept.push(`${id}/${key}/${variant}`),
  });
  worked.look();
  assert.deepEqual(kept, []);
  making = false;
  worked.look();
  assert.deepEqual(kept, ["X-1/A/B"]);
  worked.close();
});

test("a board that does not fit is skipped; the other explorations are still looked at", () => {
  const made = { ...twoVariants(), ...workedOnAfter(twoVariants(), "B", AT) };
  const store = {
    all: () => [
      { id: "X-1", status: "exploring" },
      { id: "X-2", status: "exploring" },
    ],
    board: (id: string): Board => {
      if (id === "X-1") throw new Error("board.json does not fit");
      return { things: [made], links: [] };
    },
  } as unknown as KobbleStore;
  const kept: string[] = [];
  const worked = new WorkedVariants({
    records: () => store,
    mode: { runOf: () => ({ making: false }) } as unknown as PrototypeMode,
    now: () => LATER,
    keep: (id, key, variant) => kept.push(`${id}/${key}/${variant}`),
  });
  worked.look();
  assert.deepEqual(kept, ["X-2/A/B"]);
  worked.close();
});

// The hub serves projects still in setup: their explorations are served,
// but their records do not exist yet and asking for them is refused.
test("a project with no factory yet is left alone by the timed look", (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });
  const worked = keepWorkedVariants(
    {
      store: () => {
        throw new Error("There is no factory yet: its records come with it.");
      },
      records: () => null,
      onChange: () => undefined,
    },
    { mode: {} as PrototypeMode, choose: () => [] },
    { expert: {} as never },
  );
  assert.doesNotThrow(() => {
    t.mock.timers.tick(5 * 60_000);
  });
  worked.close();
});
