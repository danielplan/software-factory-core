// A page left open while the factory was updated (decision 0039): the
// factory says which build it serves when the stream of changes connects
// (a "page" event, server: app/page-build.ts); a page on an older build
// reloads itself, once per build, so it never reads the new factory with
// old code ("cannot be read" until a reload).

const RELOADED = "kobble.reloaded-for";

// The build this page runs: the code its index.html loaded.
export function ownBuild(doc: Document): string | null {
  return (
    doc.querySelector('script[type="module"][src]')?.getAttribute("src") ?? null
  );
}

// Whether to reload: a built page (its code under /assets/; the
// development server's page loads its sources) on another build than the
// one served, not already reloaded for it.
export function reloadFor(
  own: string | null,
  served: string,
  reloadedFor: string | null,
): boolean {
  return (
    own !== null &&
    own.startsWith("/assets/") &&
    own !== served &&
    reloadedFor !== served
  );
}

// The build the factory serves now: an older page reloads itself once.
export function followBuild(served: string): void {
  if (!reloadFor(ownBuild(document), served, sessionStorage.getItem(RELOADED)))
    return;
  sessionStorage.setItem(RELOADED, served);
  window.location.reload();
}
