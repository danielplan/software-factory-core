// Whether a prototype can be worked on now: it is there, no persona tests it
// (the test keeps one version), and nothing but Doodle's own turn is on it.

import type { KobbleStore } from "@software-factory/core";

import type { PrototypeMode } from "../../prototypes/mode.ts";
import type { TestsPlug } from "../../plugs/tests.ts";
import { Refused } from "../../refused.ts";
import { testingNow } from "./test-wait.ts";
import { prototypeOf } from "./versions.ts";

export function notBusy(
  on: { store: () => KobbleStore; testing?: () => TestsPlug | null },
  mode: PrototypeMode,
  [exploration, key]: [string, string],
  // Doodle's own turn is already on it: that is no reason to refuse.
  turn: { building: boolean },
): void {
  const made = prototypeOf(on.store().board(exploration), key);
  if (!made) throw new Refused(`There is no prototype ${key} on the board.`);
  if (testingNow(on.testing?.() ?? null, made.tests))
    throw new Refused(
      `A persona is testing prototype ${key} right now: change it once the test is done.`,
    );
  if (mode.runOf(exploration, key).making && !turn.building)
    throw new Refused(
      `Prototype ${key} is being worked on: change it once it is ready.`,
    );
}
