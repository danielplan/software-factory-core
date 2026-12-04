// A prototype a persona is testing is not changed under them: anything
// asked of the maker meanwhile waits for the test to end and then starts by
// itself, and a test is not started while the maker is at work on it
// (test-prototype.ts).
//
// What waits is kept with the prototype on the board (its `held`), in the
// order it was asked, so a restart of the factory does not lose it. One
// watcher a prototype looks at its tests; once none is going on, it hands
// every waiting request on, oldest first: the first starts the maker, the
// others wait in line behind it (never two runs on the same copy at once).

import type { Exploration, KobbleStore } from "@software-factory/core";

import type { TestsPlug } from "../../plugs/tests.ts";
import { withThing } from "./board-things.ts";
import { prototypeOf } from "./versions.ts";

const LOOK_EVERY_MS = 5000;

// Whether one of these tests (a prototype's) is waiting or running now.
export function testingNow(
  testing: TestsPlug | null,
  tests: readonly string[],
): boolean {
  if (!testing || tests.length === 0) return false;
  return testing
    .of([...tests])
    .some((test) => test.status === "queued" || test.status === "running");
}

type HoldsOptions = {
  store: () => KobbleStore;
  testing?: () => TestsPlug | null;
  // Hands a request that waited on to the maker, in the order asked.
  start: (exploration: Exploration, key: string, request: string) => unknown;
};

const keyOf = (exploration: string, key: string) => `${exploration}/${key}`;

// The prototypes of the open explorations with requests waiting.
function heldIn(
  store: KobbleStore,
): { exploration: Exploration; key: string }[] {
  return store
    .all("explorations")
    .filter((one) => one.status === "waiting" || one.status === "exploring")
    .flatMap((exploration) =>
      store
        .board(exploration.id)
        .things.flatMap((thing) =>
          thing.kind === "prototype" && (thing.held ?? []).length > 0
            ? [{ exploration, key: thing.key }]
            : [],
        ),
    );
}

export class TestHolds {
  private readonly options: HoldsOptions;
  // One watcher a prototype with requests waiting.
  private readonly watchers = new Map<string, NodeJS.Timeout>();

  constructor(options: HoldsOptions) {
    this.options = options;
  }

  // A maker run on a prototype already there (a change, a variant added,
  // digging deeper, a variant kept): asked while a persona tests it, or
  // while others asked before still wait, it is kept in line and starts
  // once the test is done, so the test sees one version, the one it
  // started on. Whether it waits.
  held(exploration: Exploration, key: string, request: string): boolean {
    const store = this.options.store();
    const board = store.board(exploration.id);
    const made = prototypeOf(board, key);
    if (!made) return false;
    const waiting = made.held ?? [];
    if (waiting.length === 0 && !this.testing(made.tests)) return false;
    store.saveBoard(
      exploration.id,
      withThing(board, { ...made, held: [...waiting, request.trim()] }),
    );
    this.watch(exploration, key);
    return true;
  }

  // At start: every request that waited when the factory closed, picked up
  // again in the order asked: now when no test is going on any more, else
  // once it is done. None when the records cannot be read: the factory
  // starts all the same.
  pickUp(): void {
    let held: { exploration: Exploration; key: string }[];
    try {
      held = heldIn(this.options.store());
    } catch {
      return;
    }
    for (const { exploration, key } of held)
      if (!this.handOn(exploration, key)) this.watch(exploration, key);
  }

  close(): void {
    for (const timer of this.watchers.values()) clearInterval(timer);
    this.watchers.clear();
  }

  private testing(tests: readonly string[]): boolean {
    return testingNow(this.options.testing?.() ?? null, tests);
  }

  private watch(exploration: Exploration, key: string): void {
    const at = keyOf(exploration.id, key);
    if (this.watchers.has(at)) return;
    const timer = setInterval(() => {
      if (!this.handOn(exploration, key)) return;
      clearInterval(timer);
      this.watchers.delete(at);
    }, LOOK_EVERY_MS);
    timer.unref();
    this.watchers.set(at, timer);
  }

  // Once its tests are done, what waited is taken off the board and handed
  // on, oldest first. Whether it is done waiting (also when the prototype
  // was taken off the board meanwhile: nothing to make).
  private handOn(exploration: Exploration, key: string): boolean {
    const store = this.options.store();
    const board = store.board(exploration.id);
    const made = prototypeOf(board, key);
    if (!made) return true;
    if (this.testing(made.tests)) return false;
    const { held = [], ...rest } = made;
    store.saveBoard(exploration.id, withThing(board, rest));
    for (const request of held) this.options.start(exploration, key, request);
    return true;
  }
}
