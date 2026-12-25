// The factory's state, kept up to date from its stream of changes
// (/api/events, the browser's EventSource): each message is the whole
// state, checked with its schema and put in TanStack Query's cache; an
// "activity" event is one running card's line, kept apart (activity.ts), so
// what shows the state does not draw again for it; a "kobble-changed"
// event reads again the answers its label names, or every page's with no
// label (query.ts).

import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { seedActivity, takeActivity } from "./activity";
import { messageOf, RequestProblem } from "./client";
import { inProject, useCurrentProject } from "./project";
import { followBuild, nextUpdate, type Update } from "./page-build";
import { getChecked, queryClient, readAgain, STATE_KEY } from "./query";
import { changedLabel } from "./read-labels";
import { type State, stateSchema } from "./schemas/state";

export async function readState(): Promise<State> {
  const state = await getChecked("/api/state", stateSchema);
  seedActivity(queryClient, state);
  return state;
}

// A state the stream sent, when it reads as one; else the state is read
// again, so a problem shows.
function took(data: string): void {
  const checked = stateSchema.safeParse(JSON.parse(data));
  if (checked.success) {
    seedActivity(queryClient, checked.data);
    queryClient.setQueryData(STATE_KEY, checked.data);
  } else void queryClient.invalidateQueries({ queryKey: STATE_KEY });
}

// The state as last read, for a part of a page that only shows it: the page's
// own useFactoryState keeps it up to date. Each useFactoryState opens a stream,
// and a browser keeps only a few connections to one server open.
export function useStateRead(): State | null {
  return useQuery({ queryKey: STATE_KEY, queryFn: readState }).data ?? null;
}

// The factory's state: null until the first answer; `connected` false while
// the server is away; `problem` when its answer could not be read;
// `updating` from the factory's "updating" until a new one answers.
export function useFactoryState(): {
  state: State | null;
  connected: boolean;
  problem: string | null;
  updating: boolean;
} {
  const project = useCurrentProject();
  const query = useQuery({ queryKey: STATE_KEY, queryFn: readState });
  const [connected, setConnected] = useState(true);
  const [update, setUpdate] = useState<Update>("none");
  useEffect(() => {
    // EventSource tries again by itself when the connection drops.
    // A state faked in a browser test is undone by the stream: answer
    // /api/events with a handler that never ends (an aborted one reads as
    // "the factory's window seems closed").
    const events = new EventSource(inProject("/api/events", project));
    events.onmessage = (event: MessageEvent<string>) => {
      took(event.data);
      setConnected(true);
    };
    events.onopen = () => {
      setConnected(true);
      void queryClient.invalidateQueries({ queryKey: STATE_KEY });
      void readAgain();
    };
    events.addEventListener("activity", (event: MessageEvent<string>) => {
      takeActivity(queryClient, event.data);
    });
    events.addEventListener("kobble-changed", (event: MessageEvent<string>) => {
      void readAgain(changedLabel(event.data));
    });
    // The factory starts again on a new Kobble: the page covers itself.
    events.addEventListener("updating", () => {
      setUpdate((now) => nextUpdate(now, "updating"));
    });
    // After a factory update: an open page on the old build reloads (its
    // cover stays until it has), one on the new build lifts its cover.
    events.addEventListener("page", (event: MessageEvent<string>) => {
      if (!followBuild(event.data))
        setUpdate((now) => nextUpdate(now, "served"));
    });
    events.onerror = () => {
      setConnected(false);
      setUpdate((now) => nextUpdate(now, "dropped"));
    };
    return () => {
      events.close();
    };
  }, [project]);
  // The server not answering at all is the window being closed; an answer
  // it gave that cannot be read is a problem.
  const { error } = query;
  const answered = error instanceof RequestProblem;
  return {
    state: query.data ?? null,
    connected: connected && (error === null || answered),
    problem: answered && !query.data ? messageOf(error) : null,
    updating: update !== "none",
  };
}
