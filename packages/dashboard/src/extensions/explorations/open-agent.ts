// Opening an agent's panel, from its button or its name (agent-buttons.tsx).

import { createContext } from "react";

export type Agent = "doodle" | "expert";

export const OpenAgent = createContext<((agent: Agent) => void) | null>(null);
