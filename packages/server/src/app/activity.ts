// What the page's stream says about a job's line, apart from the state: a
// running card's latest step and last steps go as an `activity` event of
// their own (a few hundred bytes), and the whole state (about 100 KB) goes
// only when something else changed. A page draws only what changed.

import type { Server } from "node:http";

import type { ActivityView, State } from "../api.ts";

// The stream's message for one card's line.
function activityMessage(activity: ActivityView): string {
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

// What starting the server gives back: the server, and how to tell its page
// the whole state changed, or one card's line did.
export type Started = {
  server: Server;
  changed: () => void;
  activity: (activity: ActivityView) => void;
};

// The state to send on a change: a message only when the state differs from
// the last one sent, not counting the jobs' lines.
export function whenStateChanges(
  read: () => State,
  send: (message: string) => void,
): () => void {
  let sent: string | null = null;
  return () => {
    const state = read();
    const plain = withoutActivity(state);
    if (plain === sent) return;
    sent = plain;
    send(`data: ${JSON.stringify(state)}\n\n`);
  };
}

// One card's line, to the page's stream only: nothing else changed.
export function activityTo(
  watchers: Iterable<{ write: (message: string) => unknown }>,
): (activity: ActivityView) => void {
  return (activity) => {
    const message = activityMessage(activity);
    for (const response of watchers) response.write(message);
  };
}
