// Another idea that comes up while exploring is kept for later, as a signal
// in Signals.

import type { PersonasPlug } from "../../plugs/personas.ts";
import type { SignalsPlug } from "../../plugs/signals.ts";
import { Refused } from "../../refused.ts";

// Another idea, parked by the kobold from an exploration: a signal in
// Signals, a note nobody has decided on yet; what the kobold is told.
export function parkIdea(
  on: Parking,
  idea: { title: string; idea: string; persona?: string },
  now: Date = new Date(),
): string {
  return keepIdea(on, idea, now).said;
}

type Parking = {
  signals?: () => SignalsPlug | null;
  personas?: () => PersonasPlug | null;
  onChange: () => void;
};

// An idea's title as its signal keeps it: none when it is blank.
function named(title: string): { title?: string } {
  return title.trim() ? { title: title.trim() } : {};
}

// The same, with the signal it made: Sprocket shows it as a card.
export function keepIdea(
  on: Parking,
  idea: { title: string; idea: string; persona?: string },
  now: Date = new Date(),
): { said: string; id: string } {
  const persona = idea.persona ?? null;
  if (persona && !on.personas?.()?.get(persona))
    throw new Refused(`There is no persona “${persona}”.`);
  const signals = on.signals?.();
  if (!signals)
    throw new Refused("Signals is not installed: nowhere to keep it.");
  const [parked] = signals.report([
    {
      type: "idea",
      source: "note",
      sourceId: null,
      customer: null,
      persona,
      at: now.toISOString(),
      text: idea.idea.trim() || idea.title,
      ...named(idea.title),
      status: "new",
      to: null,
    },
  ]);
  on.onChange();
  const id = parked?.id ?? "";
  return {
    said: `Parked “${idea.title}” as signal ${id} in Signals; the team decides on it there.`,
    id,
  };
}
