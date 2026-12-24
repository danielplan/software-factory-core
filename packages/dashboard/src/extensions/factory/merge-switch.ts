// What Merge by itself (auto-merge.tsx) reads and saves: the builder's
// setting "When a card passes its checks" (FACTORY_MERGE_ON_GREEN), on when
// it says merge. None outside a factory, or when the builder brings no such
// setting.

import type { State } from "@/api/schemas/state";

const GROUP = "builder";
const KEY = "FACTORY_MERGE_ON_GREEN";
const MERGE = "merge";

export function mergeSwitch(state: State | null): { on: boolean } | null {
  if (state?.mode !== "factory") return null;
  const field = state.settings
    .find((group) => group.id === GROUP)
    ?.fields.find((one) => one.key === KEY);
  return field ? { on: field.value === MERGE } : null;
}

// What POST /api/settings is sent to turn it on or off.
export function mergeSwitchSaved(on: boolean) {
  return { group: GROUP, values: { [KEY]: on ? MERGE : "" } };
}

// The line under Review's name: what the cards there wait for.
export function mergeLine(on: boolean, cards: number) {
  if (!on) return "everyCard";
  return cards > 0 ? "needYou" : "proven";
}
