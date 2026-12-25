import assert from "node:assert/strict";
import { test } from "node:test";

import { sortGroupSchema } from "../../core/src/kobble/sort-schemas.ts";
import type { Cards } from "../src/cards/cards.ts";
import {
  takeBack,
  waitsFor,
  withReadiness,
} from "../src/extensions/signals/ready.ts";
import { sortingOf } from "../src/extensions/signals/wiring.ts";
import type { Host } from "../src/plugs/extension.ts";
import type { TryCopy, WorkPlug } from "../src/plugs/work.ts";
import { acme } from "./sort-fixture.ts";
import { group, saveShots, SEEN } from "./try-out-fixture.ts";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

// A clear bug the try-out has seen is ready to hand off, and only a person
// hands it off; with a condition missing it says which. One that went by
// itself before can still be taken back.

const AT = "2026-12-20T10:00:00.000Z";

const clear = (over: Record<string, unknown> = {}) =>
  sortGroupSchema.parse({
    id: "G-1",
    title: "The basket is empty later",
    why: "Breaks a promise.",
    signals: ["S-0002"],
    kind: "handoff",
    type: "bug",
    way: "clear",
    agreed: "shop/BLUEPRINT.md",
    card: null,
    exploration: null,
    moved: false,
    tryOut: { state: "seen", at: AT },
    ticket: {
      number: 41,
      url: null,
      borrowed: false,
      wrote: null,
      theirs: false,
    },
    ...over,
  });

test("what is ready, and what each missing condition says", () => {
  assert.equal(waitsFor(clear()), null);
  assert.equal(withReadiness([clear()])[0]?.ready, true);
  for (const [over, why] of [
    [{ tryOut: null }, "notTried"],
    [{ tryOut: { state: "running", at: AT } }, "untried"],
    [{ tryOut: { state: "not-seen", at: AT } }, "notSeen"],
    [{ tryOut: { state: "could-not", at: AT } }, "notSeen"],
    [{ card: 7 }, "about"],
    [{ exploration: "X-1" }, "about"],
    [{ takenBack: true }, "takenBack"],
    [{ ticket: undefined }, "notOnBoard"],
  ] as const) {
    assert.equal(waitsFor(clear(over)), why, JSON.stringify(over));
    assert.equal(withReadiness([clear(over)])[0]?.ready, undefined);
  }
  // A person presses now, so an edit or a plan holds nothing back.
  assert.equal(waitsFor(clear({ moved: true })), null);
  // Not a clear bug: neither ready nor waiting for anything.
  for (const over of [{ way: "easy" }, { type: "wish" }, { agreed: undefined }])
    assert.equal(waitsFor(clear(over)), undefined);
});

test("a try-out that ends with seen moves no card and changes no label", async () => {
  const { store, factory } = acme();
  store.saveSorting({
    at: AT,
    sorted: [],
    groups: [group({ way: "clear", agreed: "shop/BLUEPRINT.md" })],
    done: [],
  });
  const copy: TryCopy = {
    path: join(factory, "copy"),
    shots: join(factory, "copy", "scratch"),
    about: "",
  };
  mkdirSync(copy.shots, { recursive: true });
  const work = {
    busy: () => false,
    inCopy: ((use: (it: TryCopy) => Promise<unknown>) =>
      use(copy)) as WorkPlug["inCopy"],
  };
  let reached = 0;
  const host = {
    project: factory,
    factory,
    claude: {
      run: () => {
        saveShots(copy);
        return Promise.resolve({ ok: true, text: SEEN });
      },
    },
    records: () => store,
    store: () => store,
    plug: (name: string) => (name === "work" ? work : null),
    browser: () =>
      Promise.resolve({ url: "http://localhost:1/mcp", close: () => 0 }),
    changed: () => undefined,
    cards: () => {
      reached += 1;
      throw new Error("No board here.");
    },
  } as unknown as Host;
  const { tries } = sortingOf(host, { run: () => Promise.resolve() } as never);
  tries.start("G-1");
  await tries.settled();
  await new Promise((done) => setImmediate(done));
  const [after] = store.sorting().groups;
  assert.equal(after?.tryOut?.state, "seen");
  assert.equal(store.sorting().done.length, 0);
  assert.equal(reached, 0);
});

function board(stage: string) {
  const did: string[] = [];
  const cards = {
    show: () => Promise.resolve({ stage }),
    move: (number: number, to: string) => {
      did.push(`move ${String(number)} ${to}`);
      return Promise.resolve();
    },
    removeLabels: (number: number, labels: string[]) => {
      did.push(`remove ${String(number)} ${labels.join()}`);
      return Promise.resolve();
    },
  } as unknown as Cards;
  return { did, cards: () => cards };
}

// As a bug that went by itself before is kept.
function wentByItself() {
  const { store } = acme();
  store.saveSorting({
    at: AT,
    sorted: [],
    groups: [],
    done: [
      {
        did: "card",
        id: "#41",
        title: "The basket is empty later",
        at: AT,
        auto: "shop/BLUEPRINT.md",
        group: clear(),
      },
    ],
  });
  return store;
}

test("one that went by itself before is taken back, and is not ready again", async () => {
  const store = wentByItself();
  const { did, cards } = board("todo");
  await takeBack(AT, { store, cards });
  assert.deepEqual(did, ["move 41 backlog", "remove 41 auto-fix"]);
  const [back] = store.sorting().groups;
  assert.equal(back?.takenBack, true);
  assert.equal(withReadiness(store.sorting().groups)[0]?.ready, undefined);
  assert.equal(store.sorting().done.length, 0);
});

test("one being worked on is not taken back", async () => {
  const { cards } = board("doing");
  await assert.rejects(
    takeBack(AT, { store: wentByItself(), cards }),
    /being worked on/,
  );
});
