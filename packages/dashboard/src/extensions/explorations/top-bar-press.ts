// What the top bar's buttons do (Hand off, Drop …), for a button elsewhere
// on the page that does the same, such as Doodle's "Send it to be built"
// at the end of an exploration (wrap-up.tsx).

import { createContext } from "react";

export type Press = (path: string, body: object) => void;

export const TopBarPress = createContext<{
  press: Press;
  pending: string | null;
} | null>(null);

// Send it to be built, pressed: the Expert reads the plan first and may stop it
// once, to say what is still open (last-read.ts).
export function pressHandOff(press: Press): void {
  press("hand-off", {});
}
