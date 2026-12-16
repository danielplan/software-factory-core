// The build line the factory's state carries, read where the page already
// holds it (no second connection to the server), and the step names said in
// the language shown.

import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { readState } from "@/api/live";
import { STATE_KEY } from "@/api/query";
import type { FlowView } from "@/api/schemas/flow";
import type { State } from "@/api/schemas/state";

import { stepNamer } from "./step-names";

// Null until the factory's state has answered. It only reads what the page's
// own state query (live.ts) holds: this observer never fetches, and carries
// that query's own read, never a `skipToken` (a refetch of the state would
// run it as the query's function and fail).
export function useFlow(): FlowView | null {
  const state = useQuery<State>({
    queryKey: STATE_KEY,
    queryFn: readState,
    enabled: false,
  }).data;
  return state?.mode === "factory" ? state.flow : null;
}

// A step's name from a card's sign, in the language shown.
export function useStepNamer(): (name: string) => string {
  const t = useTranslation().t;
  return stepNamer(useFlow(), t);
}
