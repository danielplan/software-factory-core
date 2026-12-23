// What the app plugs into the session: the installed extensions' plugs
// (the Factory's board work among them, for the page's state), and those
// who follow the factory opening (again, when its files change) and
// closing.

import type { PlugBoard, PlugName, Plugs } from "./plugs/index.ts";

// Hears the factory open and close. `closing`: before Kobble ends, while its
// kobolds still run, to save what is under way.
type Watcher = {
  opened: (root: string) => void;
  closed: () => void;
  closing?: () => Promise<void>;
};

// Ending Kobble waits this long for what is being saved, not longer.
const CLOSING_MS = 15_000;

export class PluggedIn {
  private plugs: PlugBoard = () => null;
  private readonly watchers = new Set<Watcher>();
  // The factory's folder while one is open.
  private root: string | null = null;

  // The installed extensions' plugs, from the app that serves them.
  plugInto(plugs: PlugBoard): void {
    this.plugs = plugs;
  }

  // An installed extension's plug, or null.
  plug<N extends PlugName>(name: N): Plugs[N] | null {
    return this.plugs(name);
  }

  // Tells the watcher when the factory opens (at once, when it is open)
  // and closes; answers how to stop.
  watch(watcher: Watcher): () => void {
    this.watchers.add(watcher);
    if (this.root) watcher.opened(this.root);
    return () => {
      this.watchers.delete(watcher);
    };
  }

  opened(root: string): void {
    this.root = root;
    for (const watcher of this.watchers) watcher.opened(root);
  }

  async closing(): Promise<void> {
    const saved = Promise.allSettled(
      [...this.watchers].map(async (watcher) => {
        await watcher.closing?.();
      }),
    );
    let timer: NodeJS.Timeout | undefined;
    const late = new Promise((done) => (timer = setTimeout(done, CLOSING_MS)));
    await Promise.race([saved, late]);
    clearTimeout(timer);
  }

  closed(): void {
    this.root = null;
    for (const watcher of this.watchers) watcher.closed();
  }
}
