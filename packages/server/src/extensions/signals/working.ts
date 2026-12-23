// The things being handed off or dismissed now. Making a card takes a while,
// so the page shows such a thing working (also after leaving and coming back),
// and nothing else can be done with it until it is over.

import { Refused } from "../../refused.ts";

export type Doing = "handoff" | "dismiss";

// The signals of the things being worked on: they stay on the page, though
// they may have their card already (Hand off N bugs ends for all at once).
export function heldSignals(
  groups: readonly { id: string; signals: string[] }[],
  working: readonly { id: string }[],
): string[] {
  const ids = new Set(working.map((one) => one.id));
  return groups.filter((one) => ids.has(one.id)).flatMap((one) => one.signals);
}

export class WorkingThings {
  private readonly held = new Map<string, Doing>();
  private readonly changed: () => void;

  constructor(changed: () => void) {
    this.changed = changed;
  }

  list(): { id: string; did: Doing }[] {
    return [...this.held].map(([id, did]) => ({ id, did }));
  }

  // Refused while the thing is being handed off or dismissed.
  free(id: string): void {
    const did = this.held.get(id);
    if (did)
      throw new Refused(
        did === "handoff"
          ? "This signal is being handed off already."
          : "This signal is being dismissed already.",
      );
  }

  // Keeps the things working while `act` runs, however it ends.
  async during<T>(
    ids: readonly string[],
    did: Doing,
    act: () => Promise<T>,
  ): Promise<T> {
    for (const id of ids) this.free(id);
    for (const id of ids) this.held.set(id, did);
    this.changed();
    try {
      return await act();
    } finally {
      for (const id of ids) this.held.delete(id);
      this.changed();
    }
  }
}
