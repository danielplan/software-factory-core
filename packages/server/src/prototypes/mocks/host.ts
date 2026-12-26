// The mock servers of the prototypes that run, one for each. Where one
// listens and where its backend is are kept beside its copy
// (`<copy>.mocks.json`), so a prototype taken up again after Kobble restarted
// is found where it was; what its mocks remember is beside it too
// (`<copy>.memory.json`), until Start over.

import { type ChildProcess, spawn } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { prototypeEnv } from "../../outside/closed-copy.ts";
import type { MockList } from "../mock-list.ts";
import { MOCKS_FOLDER } from "./files.ts";

// The source's own TypeScript, or the JavaScript an installed Kobble has.
const MAIN = fileURLToPath(
  new URL(
    `main${import.meta.url.endsWith(".ts") ? ".ts" : ".js"}`,
    import.meta.url,
  ),
);
const WITHIN_MS = 15_000;

type Kept = { port?: number; backend?: string };

type Held = {
  child: ChildProcess;
  folder: string;
  url: string;
  backend: string | null;
  list: MockList["list"];
};

const keptFile = (folder: string) => `${folder}.mocks.json`;
export const memoryFile = (folder: string) => `${folder}.memory.json`;

function kept(folder: string): Kept {
  try {
    const file = keptFile(folder);
    return existsSync(file)
      ? (JSON.parse(readFileSync(file, "utf8")) as Kept)
      : {};
  } catch {
    return {};
  }
}

export class Mocks {
  private readonly held = new Map<string, Held>();
  // Told when what is mocked changed.
  private readonly changed: (key: string) => void;

  constructor(changed: (key: string) => void) {
    this.changed = changed;
  }

  // Starts the version's mock server; `taken` when its app runs already, and
  // points at the one it had. Without a copy, or when it does not come up,
  // there is none and the prototype starts as before.
  async start(key: string, folder: string, taken: boolean): Promise<void> {
    this.stop(key);
    if (!existsSync(folder)) return;
    const before = kept(folder);
    const child = spawn(process.execPath, [MAIN], {
      // Outside the copy: what listens from in it is taken for the app, or
      // ended as a stray (strays.ts).
      cwd: dirname(folder),
      stdio: ["ignore", "ignore", "inherit", "ipc"],
      windowsHide: true,
      env: prototypeEnv(process.env, folder, {
        MOCKS_FOLDER: join(folder, MOCKS_FOLDER),
        MOCKS_MEMORY: memoryFile(folder),
        MOCKS_PORT: String(before.port ?? 0),
      }),
    });
    // Its list may be heard before its port is taken up.
    const one: Held = { child, folder, url: "", backend: null, list: [] };
    const port = await this.portOf(one, key);
    if (port === null) {
      child.kill();
      return;
    }
    one.url = `http://127.0.0.1:${String(port)}`;
    this.held.set(key, one);
    if (taken && before.backend) this.backend(key, before.backend);
    else this.keep(key);
  }

  private portOf(one: Held, key: string): Promise<number | null> {
    const { child } = one;
    return new Promise((done) => {
      const timer = setTimeout(() => {
        done(null);
      }, WITHIN_MS);
      child.on("error", () => {
        done(null);
      });
      child.on("exit", () => {
        done(null);
      });
      child.on("message", (message: Partial<Kept & MockList>) => {
        if (message.port !== undefined) {
          clearTimeout(timer);
          done(message.port);
        }
        if (!message.list) return;
        one.list = message.list;
        if (this.held.get(key) === one) this.changed(key);
      });
    });
  }

  // Where the app's backend address points.
  url(key: string): string | null {
    return this.held.get(key)?.url ?? null;
  }

  // The start command said where the real backend runs.
  backend(key: string, url: string): void {
    const one = this.held.get(key);
    if (!one) return;
    one.backend = url;
    one.child.send({ backend: url });
    this.keep(key);
    this.changed(key);
  }

  // What is mocked in a version that runs; none without a mock server.
  listed(key: string): MockList | undefined {
    const one = this.held.get(key);
    return one && { whole: one.backend === null, list: one.list };
  }

  private keep(key: string): void {
    const one = this.held.get(key);
    if (!one) return;
    const now: Kept = {
      port: Number(new URL(one.url).port),
      ...(one.backend ? { backend: one.backend } : {}),
    };
    try {
      writeFileSync(keptFile(one.folder), `${JSON.stringify(now)}\n`);
    } catch {
      // Not kept: the next start picks a port of its own.
    }
  }

  stop(key: string): void {
    this.held.get(key)?.child.kill();
    this.held.delete(key);
  }

  close(): void {
    for (const key of [...this.held.keys()]) this.stop(key);
  }

  // Start over: what was remembered goes.
  forget(folder: string): void {
    rmSync(memoryFile(folder), { force: true });
  }
}
