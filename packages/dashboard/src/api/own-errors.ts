// Errors of Kobble's own page, told to the server, which keeps them in
// Signals when the open project is Kobble's repository and drops them
// otherwise (server's own-errors.ts). One that repeats quickly is sent once
// and then counted, so it floods neither Signals nor the page.

import { CORE_VERSION } from "../../../core/src/version.ts";
import { pageHeader } from "./page-key.ts";
import { currentProject, inProject } from "./project.ts";

export type Where = "page" | "card" | "sketch";

const WAIT = 10_000;
// Different errors one window sends, at most.
const MOST = 30;

type Pending = { times: number; waiting: boolean };

const seen = new Map<string, Pending>();

function send(
  project: string | null,
  report: { where: Where; error: string; page: string; times: number },
): void {
  // Not through `post`: a report that fails must not be an error itself.
  void fetch(inProject("/api/kobble/own-error", project), {
    method: "POST",
    headers: { "content-type": "application/json", ...pageHeader() },
    body: JSON.stringify({ ...report, version: CORE_VERSION }),
  }).catch(() => {});
}

export function reportOwnError(where: Where, error: string, times = 1): void {
  const project = currentProject();
  // The kind of page only: the rest of an address may hold a name.
  const page = window.location.pathname.split("/")[1] ?? "";
  const report = { where, error: error.slice(0, 2000), page };
  const key = JSON.stringify([project, where, report.error]);
  let entry = seen.get(key);
  if (!entry) {
    if (seen.size >= MOST) return;
    entry = { times: 0, waiting: false };
    seen.set(key, entry);
  }
  entry.times += times;
  if (entry.waiting) return;
  const flush = () => {
    if (entry.times === 0) {
      entry.waiting = false;
      return;
    }
    send(project, { ...report, times: Math.min(entry.times, 1000) });
    entry.times = 0;
    setTimeout(flush, WAIT);
  };
  entry.waiting = true;
  flush();
}

// A card or sketch that stopped is also offered for reporting in the
// sidebar, which listens here (features/support).
const listeners = new Set<(error: string) => void>();

export function onStoppedDrawing(listener: (error: string) => void): void {
  listeners.add(listener);
}

export function stoppedDrawing(
  where: Exclude<Where, "page">,
  error: string,
  times: number,
): void {
  reportOwnError(where, error, times);
  for (const listener of listeners) listener(error);
}
