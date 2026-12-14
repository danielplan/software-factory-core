// The Waiting list and Later are gone from Explorations. An exploration left
// in either, by an earlier version, is moved on once, as the factory starts:
// one that waited becomes a signal again (the ones it heard come back as
// new, an idea of the team's is a note, an issue of the Backlog is read as
// a signal there again), and one kept for later is handed off as a Planned
// card, from the spec it kept. Nothing is lost: a step that cannot be done
// yet (no board connected) is tried again the next time.

import type { Exploration, KobbleStore } from "@software-factory/core";

import type { SignalsPlug } from "../../plugs/signals.ts";

export type OldStates = {
  store: () => KobbleStore;
  signals: () => SignalsPlug | null;
  // Hands one off as a Planned card, from its kept spec.
  plan: (id: string) => Promise<unknown>;
};

// What was moved on, in a line for the log; none when nothing was left.
export async function moveOldStates(on: OldStates): Promise<string | null> {
  const store = on.store();
  const old = store.all("explorations");
  const waiting = old.filter((one) => one.status === "waiting");
  const later = old.filter((one) => one.status === "later");
  const signals = on.signals();
  if (signals)
    for (const one of waiting) {
      backToSignals(signals, one);
      store.remove("explorations", one.id);
    }
  let planned = 0;
  for (const one of later) if (await planOne(on, store, one)) planned++;
  const moved = (signals ? waiting.length : 0) + planned;
  if (moved === 0) return null;
  return `Moved on ${String(signals ? waiting.length : 0)} waiting and ${String(planned)} kept-for-later explorations.`;
}

// Its heard signals are new again; an idea nobody heard becomes a note.
function backToSignals(signals: SignalsPlug, one: Exploration): void {
  const heard = one.signals.flatMap((id) => {
    const signal = signals.get(id);
    return signal ? [signal] : [];
  });
  for (const signal of heard)
    signals.change({ ...signal, status: "new", to: null });
  if (heard.length > 0 || one.issue || !(one.idea || one.title)) return;
  signals.report([
    {
      type: "idea",
      source: "note",
      sourceId: null,
      customer: null,
      persona: one.personas[0] ?? null,
      at: one.created,
      text: one.idea || one.title,
      status: "new",
      to: null,
    },
  ]);
}

// Handed off as a Planned card; when that cannot be done now, it stays kept
// for later as it was and the next start tries again.
async function planOne(
  on: OldStates,
  store: KobbleStore,
  one: Exploration,
): Promise<boolean> {
  store.put("explorations", { ...one, status: "exploring" });
  try {
    await on.plan(one.id);
    return true;
  } catch {
    store.put("explorations", one);
    return false;
  }
}
