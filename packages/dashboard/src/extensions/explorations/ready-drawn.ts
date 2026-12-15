// What a "what you'll get" card draws beside its lines, after Doodle's
// readiness check: the journeys with what each step needs, and what was
// settled. A card with neither is only its lines.

import type { Ask } from "./ask-words";

type Ready = Extract<Ask, { kind: "ready" }>;
export type Drawn = {
  journeys: NonNullable<Ready["journeys"]>;
  settled: NonNullable<Ready["settled"]>;
};

export function readyJourneyWords(
  ask: Pick<Ready, "lines" | "journeys" | "settled">,
): Drawn | null {
  const journeys = ask.journeys ?? [];
  const settled = ask.settled ?? [];
  return journeys.length + settled.length > 0 ? { journeys, settled } : null;
}
