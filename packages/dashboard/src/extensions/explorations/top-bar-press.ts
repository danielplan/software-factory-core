// What the top bar's buttons do (Hand off, Drop …), for a button elsewhere
// on the page that does the same, such as Doodle's "Send it to be built"
// at the end of an exploration (wrap-up.tsx).

import type { TFunction } from "i18next";
import { createContext } from "react";

export type Press = (path: string, body: object) => void;

export const TopBarPress = createContext<{
  press: Press;
  pending: string | null;
} | null>(null);

// Hand off, pressed: a turn for Doodle, never the hand-off itself. It checks
// the plan, asks what is missing, and shows what they'll get only when the
// plan passes; their yes to that hands it off (the chat's ready card).
export function pressHandOff(press: Press, t: TFunction): void {
  press("hand-off-check", { text: t("chat.ask.handOffCheck") });
}
