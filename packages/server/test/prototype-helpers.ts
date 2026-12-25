// What the tests of a prototype's versions share: a factory with a real
// git project, a Doodle that writes what it is told, and a wait.

import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

import type { Claude, Exploration } from "@software-factory/core";

import type { StartAsked } from "../src/extensions/explorations/makers.ts";

import type { LoggedStore } from "../src/kobble/logged-store.ts";
import type { TestsPlug } from "../src/plugs/tests.ts";
import { ExplorationPrototypes } from "../src/extensions/explorations/prototypes.ts";
import {
  type Made,
  prototypeOf,
} from "../src/extensions/explorations/versions.ts";
import type { ExplorationWorlds } from "../src/extensions/explorations/worlds.ts";
import type { explorationsFactory } from "./explorations-factory.ts";

// A start command that comes up: a page on a free port.
export const SERVER = `node -e "const s=require('http').createServer((q,r)=>r.end('ok')).listen(0,'127.0.0.1',()=>console.log('FACTORY_URL=http://127.0.0.1:'+s.address().port))"`;

export type Factory = Awaited<ReturnType<typeof explorationsFactory>>;

// What Doodle does in a turn that builds: starts the prototype, writes the
// files it is told into the copy it is given, and ends its turn, which has
// the factory commit and check what it made.
export async function builds(
  prototypes: ExplorationPrototypes,
  exploration: Exploration,
  asked: Omit<StartAsked, "options"> & { options?: string[] },
  files: Record<string, string>,
): Promise<void> {
  const started = await prototypes.start(exploration, {
    options: [],
    ...asked,
  });
  for (const [name, text] of Object.entries(files))
    writeFileSync(join(started.folder, name), text);
  await prototypes.finish(exploration, {
    said: `Changed the screen.\n\nIt now says ${Object.values(files).join(", ")}.`,
    problem: null,
  });
}

export function prototypesOf(
  factory: Factory,
  on: {
    claude?: Claude;
    testing?: TestsPlug;
    store?: LoggedStore;
    // The size of each picture taken.
    sizes?: (size: string) => void;
    // What a picture is made of (a picture of the same thing has the same
    // bytes), by address.
    shows?: (address: string) => string;
  } = {},
) {
  const store = on.store ?? factory.store;
  const taken: string[] = [];
  const prototypes = new ExplorationPrototypes({
    project: factory.project,
    root: factory.root,
    claude: on.claude ?? factory.claude,
    store: () => store,
    worlds: {
      offered: () => false,
      startFor: () => undefined,
    } as unknown as ExplorationWorlds,
    photograph: (url, file, size) => {
      taken.push(url);
      on.sizes?.(size);
      writeFileSync(file, on.shows?.(url) ?? "png");
      return Promise.resolve();
    },
    onChange: () => undefined,
    ...(on.testing ? { testing: () => on.testing ?? null } : {}),
  });
  return { prototypes, taken };
}

// Long enough for a computer busy with other copies' checks (a turn that takes
// two seconds alone once passed a minute), and under the suite's own limit.
// Waiting for a file a shell writes, wait for what is in it: `>` makes the
// file before anything is written.
export async function until(done: () => boolean): Promise<void> {
  const stop = Date.now() + 100_000;
  while (!done()) {
    assert.ok(Date.now() < stop, "it did not happen in time");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}

export const made = (factory: Factory, key: string): Made => {
  const found = prototypeOf(factory.store.board("X-1"), key);
  assert.ok(found);
  return found;
};
