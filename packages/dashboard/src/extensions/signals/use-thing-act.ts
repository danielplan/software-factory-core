// What a signal's buttons do: Hand off / Explore / Dismiss, and answering
// one of Sieve's proposals with Yes or No.
// Explore opens the exploration right away in Sprocket's window, as a chat:
// the window starts it, so Doodle begins from the signals. A thing that goes (handed off,
// explored, dismissed) starts to slide away at the click, and comes back
// when it did not go.

import { useState } from "react";

import { prototypeAct } from "@/api/prototype-signals";
import type { SortGroup } from "@/api/schemas/signals";

const GOES = new Set(["handoff", "explore", "dismiss"]);

export type ThingActing = ReturnType<typeof useThingAct>;

export function useThingAct(group: SortGroup, onSaid: (said: string) => void) {
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const act = (route: string, _body: Record<string, unknown> = {}) => {
    // PROTOTYPE: nothing is sent; the made-up signal leaves.
    setBusy(true);
    setLeaving(GOES.has(route));
    setTimeout(() => {
      setBusy(false);
      if (!GOES.has(route)) {
        onSaid("In this prototype, Sieve does not try bugs out.");
        return;
      }
      prototypeAct(group.id, route);
    }, 300);
  };
  const answer = (proposal: string, yes: boolean) => {
    act("proposal", { proposal, yes });
  };
  return { busy, leaving, act, answer };
}
