// What the Signals page has to say (why something failed). Kept outside the
// page, so a hand-off that fails after the team left says why when they come
// back.

import { useSyncExternalStore } from "react";

let said: string | null = null;
const listeners = new Set<() => void>();

export function say(text: string | null): void {
  said = text;
  for (const listener of listeners) listener();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useSaid = () => useSyncExternalStore(subscribe, () => said);
