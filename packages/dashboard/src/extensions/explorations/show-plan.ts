// How anything on the page shows the plan in place of the board (the chat's
// "Check the plan") or the board again ("Show me").

import { createContext } from "react";

export const PlanShown = createContext<(shown: boolean) => void>(
  () => undefined,
);
