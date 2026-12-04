// The factory's own page after an update (decision 0039): index.html is
// asked for again every time (no-cache), so the browser never keeps an old
// one that loads the old code; the built files under assets/ carry their
// content's hash in their name, so they never change and are kept for good.
// A page left open while the factory was updated hears the build the
// factory serves now when its stream of changes connects again, and
// reloads itself once (dashboard: api/page-build.ts).

import { existsSync, readFileSync } from "node:fs";
import { join, sep } from "node:path";

const FOREVER = "public, max-age=31536000, immutable";

// How long the browser may keep a file of the page.
export function cacheOf(page: string, file: string): string {
  return file.startsWith(join(page, "assets") + sep) ? FOREVER : "no-cache";
}

// The build the factory serves: the code index.html loads (its hashed
// name); none when the page is not built or served.
export function pageBuild(page: string | null): string | null {
  if (page === null) return null;
  const index = join(page, "index.html");
  if (!existsSync(index)) return null;
  const html = readFileSync(index, "utf8");
  return /<script[^>]*type="module"[^>]*src="([^"]+)"/.exec(html)?.[1] ?? null;
}
