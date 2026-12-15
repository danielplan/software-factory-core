// The factory's own page after an update (decision 0039): index.html is
// asked for again every time (no-cache), so the browser never keeps an old
// one that loads the old code; the built files under assets/ carry their
// content's hash in their name, so they never change and are kept for good.
// A page left open while the factory was updated hears the build the
// factory serves now when its stream of changes connects again, and
// reloads itself once (dashboard: api/page-build.ts).
//
// The factory serves the page it started with, kept in memory (issue #561):
// an update replaces the page's files on disk before the factory starts
// again, and a factory reading them then would serve the new page with its
// old answers. So the build it announces is the page it serves, and an
// open page reloads only once a factory that started with the new build
// answers.

import { readdirSync, readFileSync } from "node:fs";
import type { ServerResponse } from "node:http";
import { extname, join, normalize, sep } from "node:path";

const FOREVER = "public, max-age=31536000, immutable";

// How long the browser may keep a file of the page.
export function cacheOf(page: string, file: string): string {
  return file.startsWith(join(page, "assets") + sep) ? FOREVER : "no-cache";
}

// The files of the built page, read once (again, while there is no
// index.html yet: a page built after the factory started).
export class PageFiles {
  private files = new Map<string, Buffer>();

  readonly folder: string;

  constructor(folder: string) {
    this.folder = folder;
    this.read();
  }

  // The file at this path of the page; none when it is not part of it.
  file(path: string): Buffer | null {
    if (!this.files.has(join(this.folder, "index.html"))) this.read();
    return this.files.get(path) ?? null;
  }

  // The build served: the code index.html loads (its hashed name); none
  // when the page is not built.
  build(): string | null {
    const html = this.file(join(this.folder, "index.html"));
    return html
      ? (/<script[^>]*type="module"[^>]*src="([^"]+)"/.exec(
          html.toString("utf8"),
        )?.[1] ?? null)
      : null;
  }

  private read(): void {
    this.files = new Map();
    const walk = (folder: string): void => {
      for (const entry of readdirSync(folder, { withFileTypes: true })) {
        const path = join(folder, entry.name);
        if (entry.isDirectory()) walk(path);
        else this.files.set(path, readFileSync(path));
      }
    };
    try {
      walk(this.folder);
    } catch {
      this.files = new Map();
    }
  }
}

// The factory starting again: every open page hears it first (an "updating"
// event), and covers itself until a factory that started with the new
// build answers (dashboard: api/page-build.ts).
function announcing(
  restart: (resume: string[]) => Promise<void>,
  tell: (event: string) => void,
): (resume: string[]) => Promise<void> {
  return async (resume) => {
    tell("event: updating\ndata: now\n\n");
    await restart(resume);
  };
}

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".json": "application/json",
  ".woff2": "font/woff2",
};

// Answers a request for the page: the file asked for, else index.html (every
// page address answers with it), from what the factory started with.
export function sendFile(
  response: ServerResponse,
  page: PageFiles | null,
  path: string,
): void {
  if (page === null) {
    response.writeHead(200, { "content-type": "text/plain; charset=utf-8" });
    response.end(
      "This factory runs headless: its page is not served. Its API is under /api.",
    );
    return;
  }
  const wanted = normalize(join(page.folder, decodeURIComponent(path)));
  let file = wanted;
  let content = page.file(wanted);
  if (content === null) {
    file = join(page.folder, "index.html");
    content = page.file(file);
  }
  if (content === null) {
    response.writeHead(503, { "content-type": "text/plain; charset=utf-8" });
    response.end(
      "The web interface is not built yet: run npm run build in packages/dashboard.",
    );
    return;
  }
  response.writeHead(200, {
    "content-type": TYPES[extname(file)] ?? "application/octet-stream",
    "cache-control": cacheOf(page.folder, file),
  });
  response.end(content);
}

// The options of a server, with its restarting announced to its pages.
export function announcingIn<
  T extends { restartFactory?: (resume: string[]) => Promise<void> },
>(options: T, tell: (event: string) => void): T {
  const { restartFactory } = options;
  return restartFactory
    ? { ...options, restartFactory: announcing(restartFactory, tell) }
    : options;
}
