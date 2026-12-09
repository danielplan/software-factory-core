// Doodle's browser: with it, Doodle tries the exploration's prototypes
// itself (they open signed in, with their made-up world) to check what
// happens, instead of guessing from the code. One browser for each
// exploration, the one Mimic and Bolt use (kobble/browser.ts), started for
// its first turn and kept between turns, so the pages it opened stay open;
// it closes once the exploration has been quiet for a while. A browser that
// does not start in time leaves the turn without one, as before; it keeps
// starting in the background for the next turn.

import type { Mcp } from "@software-factory/core";

import type { Browser, BrowserWish } from "../../kobble/browser.ts";

// How long a turn waits for a browser starting, and how long a quiet
// exploration keeps its browser.
const WAIT_MS = 15_000;
const QUIET_MS = 15 * 60_000;

// How a browser is started (kobble/browser.ts); none: Doodle only reads.
export type StartBrowser = (wish?: BrowserWish) => Promise<Browser>;

type Kept = {
  starting: Promise<Browser | null>;
  browser: Browser | null;
  timer: NodeJS.Timeout | null;
};

export class DoodleBrowsers {
  private readonly kept = new Map<string, Kept>();
  private readonly start: StartBrowser | undefined;
  private readonly waitMs: number;
  private readonly quietMs: number;

  constructor(
    start: StartBrowser | undefined,
    times: { waitMs?: number; quietMs?: number } = {},
  ) {
    this.start = start;
    this.waitMs = times.waitMs ?? WAIT_MS;
    this.quietMs = times.quietMs ?? QUIET_MS;
  }

  // What an exploration's turn has beside its own tools: the browser, when
  // it started.
  async rights(id: string): Promise<{ alsoMcp?: Mcp[] }> {
    const browser = await this.forTurn(id);
    return browser ? { alsoMcp: [browser] } : {};
  }

  // The browser for an exploration's turn, as an MCP server; none when it
  // does not start (in time), or there is none.
  async forTurn(id: string): Promise<Mcp | null> {
    if (!this.start) return null;
    const kept = this.kept.get(id) ?? this.started(id);
    this.quietAgain(id, kept);
    const browser = await Promise.race([
      kept.starting,
      new Promise<null>((done) => {
        setTimeout(done, this.waitMs, null).unref();
      }),
    ]);
    return browser ? { name: "browser", url: browser.url, headers: {} } : null;
  }

  // Every browser closed (the extension stops).
  close(): void {
    for (const id of [...this.kept.keys()]) this.closeOne(id);
  }

  private started(id: string): Kept {
    const kept: Kept = {
      starting: Promise.resolve(null),
      browser: null,
      timer: null,
    };
    kept.starting = (this.start?.() ?? Promise.reject(new Error("none")))
      .then((browser) => {
        // Closed while it started.
        if (this.kept.get(id) !== kept) browser.close();
        else kept.browser = browser;
        return browser;
      })
      .catch(() => {
        // It did not start: the next turn tries again.
        if (this.kept.get(id) === kept) this.kept.delete(id);
        return null;
      });
    this.kept.set(id, kept);
    return kept;
  }

  private quietAgain(id: string, kept: Kept): void {
    if (kept.timer) clearTimeout(kept.timer);
    kept.timer = setTimeout(() => {
      this.closeOne(id);
    }, this.quietMs);
    kept.timer.unref();
  }

  private closeOne(id: string): void {
    const kept = this.kept.get(id);
    if (!kept) return;
    this.kept.delete(id);
    if (kept.timer) clearTimeout(kept.timer);
    kept.browser?.close();
  }
}

// Where a prototype runs, for the kobold to try in its browser.
export function triedWords(address: string): string {
  return `It runs at ${address}, signed in, with its made-up world. Open it in your browser (browser_navigate) and try what you want to check; take a snapshot to read the page, a screenshot to see it.`;
}
