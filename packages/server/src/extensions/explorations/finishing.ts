// What is done for a prototype once Doodle's turn is over: what is in its
// copy committed and pushed, its page checked, the version kept in its
// history, and who listens told (made.ts). And, when the factory was closed
// on in the middle of a turn, the prototypes it left marked as being built.

import type { Exploration, KobbleStore } from "@software-factory/core";

import { versionCopy } from "../../prototypes/copies.ts";
import { versionWorkspace } from "../../prototypes/workspace.ts";
import type { PrototypeMode } from "../../prototypes/mode.ts";
import { runsAt } from "./looks.ts";
import { changeOf, keysWithChanges } from "./keeping.ts";
import { finishMaking, type Told } from "./made.ts";
import { keepScreen } from "./prototype-screen.ts";
import { cutOffIn, prototypeOf, shownAddress } from "./versions.ts";
import type { VersionKeeping } from "./version-keeping.ts";
import type { StatesHeld } from "./states-held.ts";

// What is kept with a version Doodle's turn was cut off on.
export const CUT_OFF =
  "The factory restarted while Doodle was building; what was made so far is kept.";

// What Doodle was asked for a prototype it builds, and the version it is
// built on.
export type Building = { change?: string; on?: string };

export type Turn = { said: string; problem: string | null };

type On = {
  project: string;
  root: string;
  store: () => KobbleStore;
  onChange: () => void;
  mode: PrototypeMode;
  versions: VersionKeeping;
  told: Told;
  // The states the factory opens before a prototype is called ready.
  states: StatesHeld;
  // Kept with the prototype: being built, or done.
  mark: (exploration: string, key: string, now: { making?: boolean }) => void;
};

// Every prototype Doodle built in this exploration's turn, finished one
// after the other, and no longer built; then every other prototype whose
// copy the turn changed without asking for it (the files of a copy are
// Doodle's to change in any turn), kept the same way. The keys of what was
// kept.
export async function finishTurn(
  on: On,
  building: Map<string, Building>,
  exploration: Exploration,
  turn: Turn,
): Promise<string[]> {
  const prefix = `${exploration.id}/`;
  const kept: string[] = [];
  // Dropped in this turn: nothing is finished, which would make the copy
  // again and start it.
  if (on.store().get("explorations", exploration.id)?.status === "dropped") {
    letGo(on, building, exploration.id);
    return kept;
  }
  for (const [at, built] of [...building]) {
    if (!at.startsWith(prefix)) continue;
    building.delete(at);
    const key = at.slice(prefix.length);
    kept.push(key);
    await finishBuilt(on, exploration, key, built, turn);
  }
  const left = await keysWithChanges(on, exploration.id, new Set(kept)).catch(
    () => [] as string[],
  );
  for (const key of left) {
    kept.push(key);
    await finishBuilt(
      on,
      exploration,
      key,
      { change: changeOf(turn.said) },
      turn,
    );
  }
  // Sent back for its states and left as it is (the fix was in the
  // prototype's own settings, or none): looked at again all the same.
  for (const key of on.states.pending(exploration.id))
    if (!kept.includes(key))
      await recheck(on, exploration, key, turn).catch(() => undefined);
  return kept;
}

// The exploration's builds let go of: no longer built, nor said to be.
function letGo(
  on: On,
  building: Map<string, Building>,
  exploration: string,
): void {
  const prefix = `${exploration}/`;
  for (const at of [...building.keys()]) {
    if (!at.startsWith(prefix)) continue;
    building.delete(at);
    const key = at.slice(prefix.length);
    on.mark(exploration, key, {});
    on.mode.set(exploration, key, {
      making: false,
      activity: null,
      doing: null,
    });
  }
}

// The states of a prototype Doodle was sent back for, opened again when its
// code did not change: ready, sent back once more, or said on the prototype.
async function recheck(
  on: On,
  exploration: Exploration,
  key: string,
  turn: Turn,
): Promise<void> {
  const { states, mode, store } = on;
  const made = prototypeOf(store().board(exploration.id), key);
  if (!made) return;
  const now = states.verdict(
    exploration.id,
    key,
    await states.opened(exploration.id, key),
  );
  const page = mode.runOf(exploration.id, key).url;
  if (now.problem) {
    mode.set(exploration.id, key, { problem: now.problem });
    on.told.failed?.(exploration.id, key, now.problem);
  } else if (now.ready && page)
    on.told.ready?.(exploration.id, key, {
      act: "change",
      name: "changed: its states",
      thing: made.id,
      said: turn.said.trim().slice(0, 3000),
      runs: { page: shownAddress(page, made), problem: null },
    });
}

// A prototype built, or why not: whatever goes wrong in finishing it is
// said on its run and told, never thrown at Doodle's turn.
export async function finishBuilt(
  on: On,
  exploration: Exploration,
  key: string,
  building: Building,
  turn: Turn,
): Promise<void> {
  try {
    await finishOne(on, exploration, key, building, turn);
  } catch (error) {
    const problem = error instanceof Error ? error.message : String(error);
    on.mark(exploration.id, key, {});
    on.mode.set(exploration.id, key, {
      said: {},
      making: false,
      activity: null,
      doing: null,
      problem,
    });
    on.told.failed?.(exploration.id, key, problem);
  }
}

async function finishOne(
  on: On,
  exploration: Exploration,
  key: string,
  building: Building,
  turn: Turn,
): Promise<void> {
  const { project, store, mode } = on;
  const made = prototypeOf(store().board(exploration.id), key);
  if (!made) {
    mode.set(exploration.id, key, { making: false, activity: null });
    return;
  }
  const workspace = await versionWorkspace(
    project,
    versionCopy(project, exploration.id, key, made.branch),
  );
  on.mark(exploration.id, key, {});
  // A turn that failed did not do what it said it would.
  if (turn.problem) mode.set(exploration.id, key, { said: {} });
  await finishMaking({
    mode,
    workspace,
    exploration: exploration.id,
    made,
    change: building.change,
    result: {
      text: turn.said,
      ...(turn.problem ? { error: turn.problem } : {}),
    },
    ready: on.told.ready,
    failed: on.told.failed,
    runs: () =>
      runsAt({
        mode,
        exploration: exploration.id,
        made: prototypeOf(store().board(exploration.id), key) ?? made,
      }),
    opened: async () =>
      on.states.verdict(
        exploration.id,
        key,
        await on.states.opened(exploration.id, key),
      ),
    versioned: on.versions.whenMade(exploration.id, key, {
      change: building.change,
      on: building.on,
    }),
  });
  void keepScreen(on, exploration.id, key);
}

// What was made so far of the prototypes marked as being built that no turn
// builds now (the factory was closed on meanwhile) is kept, as when a turn
// is stopped: they are taken as being built, and finished.
export function pickUpCutOff(
  store: () => KobbleStore,
  building: Map<string, Building>,
  finish: (exploration: Exploration, turn: Turn) => unknown,
): void {
  for (const { exploration, keys } of cutOffBuilds(store, (id, key) =>
    building.has(`${id}/${key}`),
  )) {
    for (const key of keys) building.set(`${exploration.id}/${key}`, {});
    void finish(exploration, { said: CUT_OFF, problem: null });
  }
}

// The open explorations' prototypes marked as being built that no turn
// builds now; none when the records cannot be read: the factory starts all
// the same.
function cutOffBuilds(
  store: () => KobbleStore,
  building: (exploration: string, key: string) => boolean,
): { exploration: Exploration; keys: string[] }[] {
  try {
    return store()
      .all("explorations")
      .filter((one) => one.status === "exploring")
      .map((exploration) => ({
        exploration,
        keys: [
          ...cutOffIn(store().board(exploration.id), (key) =>
            building(exploration.id, key),
          ),
        ],
      }))
      .filter(({ keys }) => keys.length > 0);
  } catch {
    return [];
  }
}
