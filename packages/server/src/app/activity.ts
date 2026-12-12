// What the page's stream says about a job's line, apart from the state: a
// running card's latest step and last steps go as an `activity` event of
// their own (a few hundred bytes), and the whole state (about 100 KB) goes
// only when something else changed. A page draws only what changed.

import type { ActivityView, State } from "../api.ts";

// The stream's message for one card's line.
export function activityMessage(activity: ActivityView): string {
  return `event: activity\ndata: ${JSON.stringify(activity)}\n\n`;
}

const quiet = <T extends { activity: string | null; steps: string[] }>(
  one: T,
): T => ({ ...one, activity: null, steps: [] });

// The state as a page that takes activity on its own sees it: the jobs'
// lines left out. Two states with the same text here differ, if at all,
// only in what `activity` events carry.
export function withoutActivity(state: State): string {
  if (state.mode !== "factory" || !state.work) return JSON.stringify(state);
  const { builder, coach } = state.work;
  const work = {
    ...state.work,
    builder: {
      ...quiet(builder),
      working: builder.working && quiet(builder.working),
      also: builder.also.map(quiet),
    },
    coach: { ...coach, steps: [] },
  };
  return JSON.stringify({ ...state, work });
}
