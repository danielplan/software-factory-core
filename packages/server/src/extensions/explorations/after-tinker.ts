// Doodle's follow-up once Tinker is done: one short turn of its own,
// asking what the build still needs or, when it judges nothing is missing,
// saying it is ready to hand off (the question box, ready). It waits for the Expert's
// look and is not taken when the Expert raised a point (the team answers
// that first, told.ts), nor while the team is talking or Tinker has more
// to do in the exploration.

import type { KobbleStore } from "@software-factory/core";

import type { Makers } from "./makers.ts";

// What Doodle is told then, in place of the team's words.
export const AFTER_TINKER =
  "(Tinker is done and nobody has spoken since. This answer is yours to follow up: do not pass anything to Tinker and do not repeat what Tinker said. Check the prototype against the plan card and the chat. When something the build needs is still missing or unclear, ask the one question that matters most. When you judge nothing is missing, show what they'll get in the question box (ask, ready).)";

export function followUpNow(
  id: string,
  talk: { working: boolean },
  maker: Makers | null,
  store: KobbleStore,
): boolean {
  if (talk.working) return false;
  if ((maker?.making(id) ?? []).length > 0 || maker?.waiting?.(id))
    return false;
  return store.get("explorations", id)?.status === "exploring";
}
