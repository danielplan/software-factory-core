// How anything on the page opens the plan (the chat's "Check the plan").

import { createContext } from "react";

export const ShowPlan = createContext<() => void>(() => undefined);
