// A point the Expert was doing when the server stopped. Nothing is doing it
// any more, so it must not stay on "doing" (it would show no buttons for
// ever): what it did stays, and the point is open again for Do it. When all
// its steps were over already it is done, with its quiet line. Run once,
// when the explorations start, on the conversations as kept.

import type { KobbleStore, Said } from "@software-factory/core";

import { changedNote } from "./expert-words.ts";
import { changedThings, madeOf } from "./expert-work.ts";

// The messages with every point on "doing" settled; null when none was.
export function settled(messages: readonly Said[]): Said[] | null {
  if (!messages.some((one) => one.point?.state === "doing")) return null;
  return messages.flatMap((message) => {
    const point = message.point;
    if (point?.state !== "doing") return [message];
    // Only what was done is kept: a step that waited (for Tinker) is not.
    const work = (point.work ?? []).filter((one) => one.done);
    const over = work.length > 0 && work.length === point.work?.length;
    const made = madeOf(work).length > 0;
    const state = over && made ? ("done" as const) : ("open" as const);
    const same = { ...message, point: { ...point, state, work } };
    if (state === "open") return [same];
    const quiet: Said = {
      from: "expert",
      text: changedNote(work),
      changed: { point: point.id, things: changedThings(work) },
    };
    return [same, quiet];
  });
}

export function settlePoints(records: () => KobbleStore): void {
  try {
    const store = records();
    for (const { id } of store.all("explorations")) {
      const kept = store.conversation(id);
      const messages = settled(kept.messages);
      if (messages) store.saveConversation(id, { ...kept, messages });
    }
  } catch {
    // No factory yet: no records, nothing to settle.
  }
}
