// A page left open while the factory was updated (decision 0039): the
// factory says which build it serves when the stream of changes connects
// (a "page" event, server: app/page-build.ts); a page on an older build
// reloads itself, once per build, so it never reads the new factory with
// old code ("cannot be read" until a reload).
//
// The factory serves the page it started with, so a page reloads only once
// a factory that started with the new build answers (issue #561). Before it
// starts again the factory says "updating": the page covers itself, nothing
// can be clicked, and the cover lifts when a factory answers again (the
// page reloads first when that one runs another build). It never gives up.

const RELOADED = "kobble.reloaded-for";

// The build this page runs: the code its index.html loaded.
export function ownBuild(doc: Document): string | null {
  return (
    doc.querySelector('script[type="module"][src]')?.getAttribute("src") ?? null
  );
}

// Whether to reload: a built page (its code under /assets/; the
// development server's page loads its sources) on another build than the
// one served (none served: nothing to follow), not already reloaded for it.
export function reloadFor(
  own: string | null,
  served: string,
  reloadedFor: string | null,
): boolean {
  return (
    served !== "" &&
    own !== null &&
    own.startsWith("/assets/") &&
    own !== served &&
    reloadedFor !== served
  );
}

// The build the factory serves now: an older page reloads itself once.
// True when it does.
export function followBuild(served: string): boolean {
  if (!reloadFor(ownBuild(document), served, sessionStorage.getItem(RELOADED)))
    return false;
  sessionStorage.setItem(RELOADED, served);
  window.location.reload();
  return true;
}

// Where the page is in an update: none; the factory said "updating"
// (announced); its connection dropped after that (away).
export type Update = "none" | "announced" | "away";

export function nextUpdate(
  now: Update,
  event: "updating" | "dropped" | "served",
): Update {
  if (event === "updating") return "announced";
  if (event === "dropped") return now === "announced" ? "away" : now;
  // Only a factory that answers after the old one went away is the new one.
  return now === "away" ? "none" : now;
}
