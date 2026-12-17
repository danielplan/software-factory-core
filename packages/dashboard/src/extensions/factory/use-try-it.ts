// "Try it" on a card in Review: the card's version running in a copy, as the
// server keeps it (GET /api/kobble/factory/try-it). Pressing it starts the
// copy (or finds it running) and opens its page in a new tab: the tab is
// opened at the press, where the browser allows it, and sent to the page once
// the copy answers.

import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import { messageOf, post } from "@/api/client";
import { queryClient, readOf } from "@/api/query";
import { type TryItView, tryItViewSchema } from "@/api/schemas/factory";

const STARTING_EVERY_MS = 1500;
const RUNNING_EVERY_MS = 30_000;

export type TryIt = {
  view: TryItView | null;
  // The tab could not be opened by the browser (a blocked pop-up).
  blocked: boolean;
  problem: string | null;
  press: () => void;
  stop: () => void;
  touch: () => void;
};

// How often to ask again, by what the copy is doing: quickly while it starts,
// now and then while it runs (it stops by itself after an hour), else never.
const POLL: Partial<Record<TryItView["state"], number>> = {
  starting: STARTING_EVERY_MS,
  running: RUNNING_EVERY_MS,
};

// Sends the tab opened at the press where the copy's state says: to the page
// once it answers, closed when it could not start or is not coming. True when
// the tab is dealt with.
function settleTab(tab: Window, view: TryItView | null): boolean {
  if (view?.state === "running" && view.url) {
    tab.location.href = view.url;
    return true;
  }
  if (view?.state === "failed" || view?.state === "idle") {
    tab.close();
    return true;
  }
  return false;
}

// The tab opened at the press goes to the page once the copy answers, and
// closes when it could not start.
function useOpenedTab(view: TryItView | null) {
  const tab = useRef<Window | null>(null);
  useEffect(() => {
    if (tab.current && settleTab(tab.current, view)) tab.current = null;
  }, [view]);
  return tab;
}

export function useTryIt(number: number, enabled: boolean): TryIt {
  const path = `/api/kobble/factory/try-it?number=${String(number)}`;
  const query = useQuery({
    ...readOf(path, tryItViewSchema),
    enabled,
    refetchInterval: (read) => POLL[read.state.data?.state ?? "idle"] ?? false,
  });
  const view = query.data ?? null;
  const tabRef = useOpenedTab(view);
  const [blocked, setBlocked] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const said = (error: unknown) => {
    setProblem(messageOf(error));
  };
  return {
    view,
    blocked,
    problem,
    press: () => {
      setBlocked(false);
      setProblem(null);
      // At the press, so the browser lets it open.
      const opened = window.open("about:blank", "_blank");
      if (opened) opened.opener = null;
      else setBlocked(true);
      tabRef.current = opened;
      post<TryItView>("/api/kobble/factory/try-it", { number }).then(
        (next) => {
          queryClient.setQueryData([path], next);
          // The answer itself can settle it (a copy already running, or one
          // that failed at once): the view may be the very same as before, so
          // the page would not look again.
          if (tabRef.current && settleTab(tabRef.current, next))
            tabRef.current = null;
        },
        (error: unknown) => {
          said(error);
          tabRef.current?.close();
          tabRef.current = null;
        },
      );
    },
    stop: () => {
      post("/api/kobble/factory/try-it/stop", { number }).then(
        () => queryClient.invalidateQueries({ queryKey: [path] }),
        said,
      );
    },
    touch: () => {
      post("/api/kobble/factory/try-it/touch", { number }).catch(
        () => undefined,
      );
    },
  };
}
