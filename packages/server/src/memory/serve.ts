// The memory's sharing while the factory runs: looked at often, so what was
// learned goes out about a minute after the last change.

import type { MemorySync } from "./sync.ts";

const EVERY_MS = 15_000;

export function watchMemory(sync: MemorySync): () => void {
  const look = () => {
    // What cannot be done now (no internet, git busy) is done next time.
    void sync.tick().catch(() => undefined);
  };
  look();
  const timer = setInterval(look, EVERY_MS);
  timer.unref();
  return () => {
    clearInterval(timer);
  };
}
