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
  // Why the last hand-off of each did not work, while the server runs.
  readonly failed = new Map<string, string>();
  private readonly changed: () => void;

  constructor(changed: () => void) {
    this.changed = changed;
  }

  list(): { id: string; did: Doing }[] {
    return [...this.held].map(([id, did]) => ({ id, did }));
  }

  // Each thing with why its last hand-off did not work.
  withFailed<Group extends { id: string }>(
    groups: readonly Group[],
  ): (Group & { failed?: string })[] {
    return groups.map((one) => {
      const failed = this.failed.get(one.id);
      return failed ? { ...one, failed } : one;
    });
  }

  // Which of those asked for can start: there, and not being worked on. When
  // none can, the first, so that asking says why. Old reasons are forgotten.
  toStart(ids: readonly string[], there: readonly { id: string }[]): string[] {
    const known = new Set(there.map((one) => one.id));
    const free = ids.filter((id) => known.has(id) && !this.held.has(id));
    const [first = ""] = ids;
    if (free.length === 0) this.free(first);
    const start = free.length > 0 ? free : [first];
    for (const id of start) this.failed.delete(id);
    return start;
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
