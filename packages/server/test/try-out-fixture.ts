import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import type { Claude, KobbleSignal, RunOptions } from "@software-factory/core";

import type { TryCopy, WorkPlug } from "../src/plugs/work.ts";
import type { SortGroup } from "../src/extensions/signals/sort.ts";
import { TryOuts } from "../src/extensions/signals/try-out.ts";
import { acme } from "./sort-fixture.ts";

// Sieve tries a new bug out itself: in a copy, one at a time, never while
// the builder works, and says Seen, Not seen or Could not try.

export const SEEN = JSON.stringify({
  result: "seen",
  steps: ["Open the basket", "Add gloves", "Reload the page"],
  happened: "The basket is empty again.",
  expected: "The gloves are still there.",
  cause: "Likely: the basket lives only in the page.",
  file: "src/basket.ts",
  pictures: ["before.png", "after.png", "never-saved.png"],
  others: [
    {
      title: "The total ignores the discount",
      steps: ["Add gloves", "Use a code"],
      happened: "The total stays the same.",
      expected: "It goes down.",
    },
  ],
});

export function group(patch: Partial<SortGroup> = {}): SortGroup {
  return {
    id: "G-1",
    title: "The basket forgets",
    why: "Clear what to do.",
    signals: ["S-0002"],
    kind: "handoff",
    topic: null,
    about: "The basket is empty after a reload.",
    detail: "",
    type: "bug",
    area: null,
    proposals: [],
    again: null,
    card: null,
    exploration: null,
    plan: null,
    moved: false,
    fresh: [],
    tryOut: null,
    ...patch,
  };
}

export function setup(
  options: {
    groups?: SortGroup[];
    busy?: () => boolean;
    inCopy?: (use: (copy: TryCopy) => Promise<unknown>) => Promise<unknown>;
    run?: (run: RunOptions, copy: TryCopy) => Promise<string>;
    interrupt?: (session: string) => boolean;
    limitMs?: number;
  } = {},
) {
  const { store, factory } = acme();
  store.saveSorting({
    at: null,
    sorted: [],
    groups: options.groups ?? [group()],
    done: [],
  });
  const copy: TryCopy = {
    path: join(factory, "copy"),
    shots: join(factory, "copy", "scratch"),
    about:
      "## Your copy's products\n\n- **Shop**: running at http://localhost:20099",
  };
  mkdirSync(copy.shots, { recursive: true });
  const runs: RunOptions[] = [];
  const reported: KobbleSignal[][] = [];
  const closed: number[] = [];
  const seen: string[] = [];
  const claude: Claude = {
    run: async (run) => {
      runs.push(run);
      try {
        const text = await (options.run ?? (() => Promise.resolve(SEEN)))(
          run,
          copy,
        );
        return { ok: true, text };
      } catch (error) {
        return { ok: false, text: "", error: String(error) };
      }
    },
    ...(options.interrupt ? { interrupt: options.interrupt } : {}),
  };
  const tries = new TryOuts({
    claude,
    project: factory,
    store: () => store,
    work: () => ({
      busy: options.busy ?? (() => false),
      inCopy: ((use: (copy: TryCopy) => Promise<unknown>) =>
        (options.inCopy ?? ((go) => go(copy)))(use)) as WorkPlug["inCopy"],
    }),
    browser: () =>
      Promise.resolve({
        url: "http://localhost:1/mcp",
        close: () => closed.push(1),
      }),
    test: () => null,
    report: (signals) => {
      const made = signals.map((one, at): KobbleSignal => ({
        ...one,
        id: `S-09${String(at)}0`,
        already: null,
      }));
      reported.push(made);
      return made;
    },
    changed: () => undefined,
    seen: (id) => seen.push(id),
    sleep: () => new Promise((done) => setTimeout(done, 1)),
    waitMs: 1,
    ...(options.limitMs ? { limitMs: options.limitMs } : {}),
  });
  const thing = (id = "G-1") =>
    store.sorting().groups.find((one) => one.id === id);
  return { tries, store, factory, copy, runs, reported, closed, seen, thing };
}

export const saveShots = (copy: TryCopy) => {
  for (const name of ["before.png", "after.png"])
    writeFileSync(join(copy.shots, name), "picture");
};

export function tryOutOf(state: "not-seen") {
  return {
    state,
    at: "2026-12-01T10:00:00.000Z",
    steps: [],
    happened: "",
    expected: "",
    cause: "",
    file: null,
    tried: ["Tried"],
    needs: "",
    why: "",
    pictures: [],
    others: [],
  };
}
