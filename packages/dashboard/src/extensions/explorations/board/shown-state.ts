// The made-up data a prototype is shown with (?state=), picked on its card
// and shown on each of its variants' cards too: one value per prototype,
// shared by the cards that show it.

import { useSyncExternalStore } from "react";

const states = new Map<string, string>();
const listeners = new Set<() => void>();

function listen(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useShownState(
  prototype: string,
): [string, (state: string) => void] {
  const state = useSyncExternalStore(listen, () => states.get(prototype) ?? "");
  const setState = (next: string) => {
    states.set(prototype, next);
    for (const listener of listeners) listener();
  };
  return [state, setState];
}
