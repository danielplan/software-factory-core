// What the top bar's buttons do (Hand off, Drop …), for a button elsewhere
// on the page that does the same, such as Doodle's "Send it to be built"
// at the end of an exploration (wrap-up.tsx).

import { createContext } from "react";

export type Press = (path: string, body: object) => void;

export const TopBarPress = createContext<{
  press: Press;
  pending: string | null;
} | null>(null);
