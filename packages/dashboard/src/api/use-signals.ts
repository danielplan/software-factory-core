// The new signals and the sync's state. PROTOTYPE: made-up ones kept in the
// page (prototype-signals.ts), not read from the server.

import { usePrototypeSignals } from "@/api/prototype-signals";
import type { SignalsView } from "@/api/schemas/signals";

export const useSignals = (): {
  data: SignalsView | null;
  problem: string | null;
} => ({ data: usePrototypeSignals(), problem: null });
