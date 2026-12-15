// A switch that answers at once and holds the position the owner asked for
// until the board says the same (or a few seconds pass), so quick clicks
// never bounce back to the old position while the board catches up. The
// rule is kept apart from the hook so it is checked on its own.

import { useEffect, useState } from "react";

// How long an asked position is held when the board does not confirm it.
export const HOLD_MS = 4000;

// The position to show: the asked one while it is held and the board has not
// caught up, else the board's.
export function shownSwitch(actual: boolean, held: boolean | null): boolean {
  return held ?? actual;
}

// The shown position, and what to call when the owner flips it.
export function useHeldSwitch(
  actual: boolean,
  send: (on: boolean) => void,
): [boolean, (on: boolean) => void] {
  const [held, setHeld] = useState<boolean | null>(null);
  // The board agrees: let go of the hold.
  if (held !== null && held === actual) setHeld(null);
  // Or the board stays silent for a few seconds: let go too.
  useEffect(() => {
    if (held === null) return;
    const timer = setTimeout(() => {
      setHeld(null);
    }, HOLD_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [held]);
  return [
    shownSwitch(actual, held),
    (on) => {
      setHeld(on);
      send(on);
    },
  ];
}
