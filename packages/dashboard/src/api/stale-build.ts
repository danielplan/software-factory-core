// A page left open while Kobble rebuilt itself asks for files that are gone
// (their names carry the build's hash): a lazily loaded part, such as the
// diagrams or the canvas layout. Vite says so with a `vite:preloadError`
// event. The page then reloads itself, quietly, at the same address, once
// per build: the tab remembers the build it reloaded from, so a build that
// is really broken cannot send it round in a loop. After that it says in
// one line that Kobble was updated, with a Reload button (stale-notice.tsx).
// It follows decision 0039 (an open page follows the update), for the files
// a page asks for later rather than the code it started with.

const RELOADED_FROM = "kobble.reloaded-from";

// What to do with a failed file: reload (not yet from this build), or say so
// (already reloaded from this build, or no way to remember it).
export function afterFailedFile(
  build: string,
  reloadedFrom: string | null,
): "reload" | "notice" {
  return reloadedFrom === build ? "notice" : "reload";
}

type Watched = {
  // Where the `vite:preloadError` event comes (the window).
  events: Pick<EventTarget, "addEventListener">;
  storage: Pick<Storage, "getItem" | "setItem">;
  // The build this page runs (page-build.ts: ownBuild).
  build: () => string | null;
  reload: () => void;
};

let noticeShown = false;
const hearers = new Set<() => void>();

export const staleNoticeShown = () => noticeShown;

export function onStaleNotice(hear: () => void): () => void {
  hearers.add(hear);
  return () => hearers.delete(hear);
}

function showNotice(): void {
  if (noticeShown) return;
  noticeShown = true;
  for (const hear of hearers) hear();
}

// Listens for failed files of the page: the first one of a build reloads it,
// any later one says Kobble was updated.
export function watchFailedFiles(on: Watched): void {
  let reloading = false;
  on.events.addEventListener("vite:preloadError", (event) => {
    // Several files fail together: the page is already starting again.
    if (reloading) {
      event.preventDefault();
      return;
    }
    const build = on.build() ?? "";
    try {
      if (
        afterFailedFile(build, on.storage.getItem(RELOADED_FROM)) === "notice"
      ) {
        showNotice();
        return;
      }
      on.storage.setItem(RELOADED_FROM, build);
    } catch {
      // Nothing to remember it by: a reload could loop, so only say so.
      showNotice();
      return;
    }
    // The failed import is not an error of its own: the page starts again.
    reloading = true;
    event.preventDefault();
    on.reload();
  });
}
