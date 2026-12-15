import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { startHub } from "../src/app/hub/start.ts";

// What the hub's tests start from: stand-ins for the programs, a home, a
// project with a factory, and a hub started on a port of its own.

export const standIns = {
  cli: {
    run: () => Promise.resolve({ code: 1, out: "", err: "" }),
    start: () => ({ answer: () => {}, done: Promise.resolve(1) }),
  },
};
export const claude = { run: () => Promise.resolve({ ok: true, text: "" }) };

export function aHome() {
  return mkdtempSync(join(tmpdir(), "hub-home-"));
}

// A project with a factory and these signals (one text each, all new).
export function aProject(name: string, signals: string[]): string {
  const folder = join(mkdtempSync(join(tmpdir(), "hub-project-")), name);
  const factory = join(folder, "factory");
  mkdirSync(join(factory, "kobble", "signals"), { recursive: true });
  writeFileSync(
    join(factory, "factory.json"),
    JSON.stringify({ name, extensions: ["signals"] }),
  );
  signals.forEach((text, index) => {
    const id = `S-${String(index + 1).padStart(4, "0")}`;
    writeFileSync(
      join(factory, "kobble", "signals", `${id}.json`),
      JSON.stringify({
        id,
        type: "request",
        source: "app",
        sourceId: null,
        customer: null,
        persona: null,
        at: "2026-12-01T10:00:00.000Z",
        text,
        status: "new",
        to: null,
        already: null,
      }),
    );
  });
  return folder;
}

export async function hub(
  options: Partial<Parameters<typeof startHub>[0]> & { home: string },
) {
  const started = await startHub({
    port: 0,
    page: null,
    factory: { claude },
    standIns,
    fetcher: () => Promise.resolve(),
    ...options,
  });
  assert.ok(started.ok, JSON.stringify(started));
  return started;
}
