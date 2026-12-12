// A running card's line, kept apart from the factory's state: the stream
// sends it on its own (an `activity` event, a few hundred bytes), and it
// lives under a query key of its own, ["activity", card number]. Only what
// shows a card's steps reads it, so the board, the settings and the other
// pages do not draw again for each line a build writes. The state's own
// values (a fresh read, a reconnect) seed it, so it is never older than the
// state.

import { skipToken, type QueryClient, useQuery } from "@tanstack/react-query";

import { type Activity, activitySchema } from "./schemas/activity.ts";
import type { State } from "./schemas/state.ts";

const KEY = "activity";

export const activityKey = (number: number) => [KEY, number] as const;

// An activity the stream sent, when it reads as one; an unreadable one is
// left: the next line, or the next state, replaces it.
export function takeActivity(client: QueryClient, data: string): void {
  try {
    const checked = activitySchema.safeParse(JSON.parse(data));
    if (checked.success)
      client.setQueryData(activityKey(checked.data.number), checked.data);
  } catch {
    // Not JSON: nothing to take.
  }
}

// The lines the state shows: every card the builder is on is as the state
// says, the others have none (their last line is no longer shown).
export function seedActivity(client: QueryClient, state: State): void {
  const builder = state.mode === "factory" ? state.work?.builder : null;
  const cards = builder ? [builder.working, ...builder.also] : [];
  const running = new Set<number>();
  for (const card of cards) {
    if (!card) continue;
    running.add(card.number);
    client.setQueryData(activityKey(card.number), {
      number: card.number,
      activity: card.activity,
      steps: card.steps,
    } satisfies Activity);
  }
  for (const query of client.getQueryCache().findAll({ queryKey: [KEY] })) {
    const number = query.queryKey[1];
    if (typeof number === "number" && !running.has(number))
      client.setQueryData(activityKey(number), null);
  }
}

// The card's line as the stream last said it; null before any, or when
// the card is not being worked on.
export function useActivity(number: number): Activity | null {
  const query = useQuery<Activity | null>({
    queryKey: activityKey(number),
    queryFn: skipToken,
    staleTime: Infinity,
  });
  return query.data ?? null;
}
