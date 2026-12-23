// What the Signals page shows, worked out from the signals, with the
// personas' names and faces (Personas' plug), the tests going on
// (Testing's) and the column a fix is in (the Factory's).

import type { KobblePersona, KobbleStore } from "@software-factory/core";

import {
  newestFirst,
  type SignalRow,
  signalRows,
} from "../../kobble/signal-rows.ts";
import type { TestNow } from "../../plugs/tests.ts";
import type { InterviewView } from "./interviews.ts";
import type { SortingView } from "./sorter.ts";
import type { SyncView } from "./sync.ts";
import { heldSignals } from "./working.ts";

export type SignalsView = {
  // The new signals, newest first.
  signals: SignalRow[];
  counts: { new: number };
  sync: SyncView;
  // The tests running or waiting.
  tests: TestNow[];
  // Sieve's suggestions for the new signals.
  sorting: SortingView;
  // The interviews put in, the last first, with what is going on in each.
  interviews: InterviewView[];
};

// What the page shows beside the signals, from the other extensions: none
// of it while they are not installed.
export type Around = {
  personas: KobblePersona[];
  tests: TestNow[];
  // The column of an issue ("#41") on the board, in words.
  column: (issue: string) => string | null;
  sorting: SortingView;
  interviews: InterviewView[];
};

export function signalsView(
  store: KobbleStore,
  sync: SyncView,
  around: Around,
): SignalsView {
  const all = store.all("signals");
  const fresh = all.filter((signal) => signal.status === "new");
  // A thing still being worked on keeps its signals' words on the page.
  const held = new Set(
    heldSignals(around.sorting.groups, around.sorting.working),
  );
  const shown = newestFirst(
    all.filter((signal) => signal.status === "new" || held.has(signal.id)),
  );
  return {
    signals: signalRows(shown, around.personas).map((row) => ({
      ...row,
      workColumn:
        row.already?.kind === "work" ? around.column(row.already.id) : null,
    })),
    counts: { new: fresh.length },
    sync,
    tests: around.tests,
    interviews: around.interviews,
    sorting: {
      ...around.sorting,
      done: around.sorting.done.map((one) => ({
        ...one,
        column:
          one.did === "card" && one.id !== null ? around.column(one.id) : null,
      })),
    },
  };
}

// The signals already handled, the last first: what became of each.
export function handledView(
  store: KobbleStore,
  personas: KobblePersona[],
): { signals: SignalRow[] } {
  const handled = store
    .all("signals")
    .filter((signal) => signal.status !== "new");
  return { signals: signalRows(newestFirst(handled), personas) };
}
