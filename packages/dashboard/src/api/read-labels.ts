// What a "kobble-changed" event's label names: the addresses the page reads
// for that part of Kobble (the server's `changed("signals")` and the like).
// A read whose address starts with one of these is read again for the label;
// a label this table does not know re-reads every answer, as an event with no
// label does, so a new label never leaves a page showing what is no longer so.

export const READS_OF_LABEL: Readonly<Record<string, readonly string[]>> = {
  home: ["/api/home-layout"],
  work: ["/api/kobble/factory"],
  "try-it": ["/api/kobble/factory/try-it"],
  updates: ["/api/updates"],
  feedback: ["/api/feedback"],
  signals: ["/api/kobble/signals", "/api/kobble/handled"],
  support: ["/api/kobble/support"],
  releases: ["/api/releases"],
  explorations: ["/api/kobble/exploration"],
  personas: ["/api/kobble/persona"],
  tests: ["/api/kobble/testing"],
  retrospectives: ["/api/kobble/retrospectives"],
};

// The label of a "kobble-changed" event (what of Kobble changed), when it
// has one.
export function changedLabel(data: string): string | undefined {
  try {
    const { what } = JSON.parse(data) as { what?: unknown };
    return typeof what === "string" && what !== "" ? what : undefined;
  } catch {
    return undefined;
  }
}
