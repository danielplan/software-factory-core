// "Try it" on a card in Review: the card's version running in a copy, as the
// server keeps it (GET /api/kobble/factory/try-it). Pressing it opens the
// tab with Kobble's own page for it (try-page.tsx), which starts the copy (or
// finds it running) and goes there; where the browser blocks the tab, the
// card starts it and offers to open it again.

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { messageOf, post } from "@/api/client";
import { queryClient, readOf } from "@/api/query";
import { type TryItView, tryItViewSchema } from "@/api/schemas/factory";

import { tryTabPath } from "./try-tab";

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

export function useTryIt(number: number, enabled: boolean): TryIt {
  const path = `/api/kobble/factory/try-it?number=${String(number)}`;
  const query = useQuery({
    ...readOf(path, tryItViewSchema),
    enabled,
    refetchInterval: (read) => POLL[read.state.data?.state ?? "idle"] ?? false,
  });
  const view = query.data ?? null;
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
      setProblem(null);
      // At the press, so the browser lets it open.
      const opened = window.open(tryTabPath(number), "_blank");
      setBlocked(opened === null);
      if (opened) {
        opened.opener = null;
        return;
      }
      // Blocked: the card starts it, and offers Open it again.
      post<TryItView>("/api/kobble/factory/try-it", { number }).then((next) => {
        queryClient.setQueryData([path], next);
      }, said);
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
