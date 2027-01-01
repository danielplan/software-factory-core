// Kobble starting again on a new version, without leaving anything behind.
// The process the owner starts in the window is only a supervisor: it starts
// Kobble as a worker, with a channel to talk over. To restart, the worker
// lets go of its ports and its products, tells the supervisor what to start
// again with and ends; the supervisor then starts the next worker. However
// many updates run, there is one supervisor and one worker.

import { spawn, type ChildProcess } from "node:child_process";

// The id the supervisor gives each worker, so that it can say in the log
// how that one ended.
export const RUN_ID = "SOFTWARE_FACTORY_RUN";

// Set on the worker the supervisor starts (and only read together with the
// channel, so a Kobble started by a product of this one is a supervisor).
export const WORKER = "SOFTWARE_FACTORY_WORKER";

// What a worker tells the supervisor when it ends to be started again: the
// settings the next one starts with (what ran before).
export type Restart = {
  restart: true;
  env: Record<string, string>;
  why: string;
};

const isRestart = (message: unknown): message is Restart =>
  typeof message === "object" &&
  message !== null &&
  (message as Partial<Restart>).restart === true;

export const SIGNALS = ["SIGINT", "SIGTERM", "SIGHUP"] as const;

export type Supervising = {
  // What starts a worker: the program and its arguments; `next` replaces the
  // arguments for the workers after the first (no new browser window).
  program: string;
  args: string[];
  next?: string[];
  // Where the supervisor ends, with the worker's exit code.
  end?: (code: number) => void;
  // A worker ended neither to start again nor because it was told to stop.
  crashed?: (run: string, exit: string) => void;
  // The supervisor itself was told to stop while a worker ran.
  told?: (run: string, signal: string) => void;
};

// Tells once how a worker ended: whether it asked to start again, its exit
// code, and how in words. The message is read before the channel closes, so
// whether it asked is known once both have happened.
function watch(
  child: ChildProcess,
  ended: (restart: Restart | null, exit: number, how: string) => void,
): void {
  let restart: Restart | null = null;
  let exited: number | null = null;
  let how = "";
  let closed = false;
  let told = false;
  const settle = () => {
    if (exited === null || !closed || told) return;
    told = true;
    ended(restart, exited, how);
  };
  child.on("message", (message) => {
    if (isRestart(message)) restart = message;
  });
  child.on("disconnect", () => {
    closed = true;
    settle();
  });
  child.on("error", (error) => {
    how = `it could not be started: ${error.message}`;
    closed = true;
    exited = 1;
    settle();
  });
  child.on("exit", (code, signal) => {
    exited = code ?? (signal ? 1 : 0);
    how = signal
      ? `it was ended by the signal ${signal}`
      : `it ended with exit code ${String(code)}`;
    settle();
  });
}

// Starts the worker and keeps one running until it ends without asking to
// be started again, or the supervisor is told to stop (Ctrl+C, closing the
// window): then the worker is stopped first, and the supervisor ends.
export function supervise(options: Supervising): void {
  const end = options.end ?? ((code) => process.exit(code));
  let worker: ChildProcess | null = null;
  let stopping = false;
  let forced = false;

  let started = 0;
  let current = "";

  const run = (args: string[], env: Record<string, string>) => {
    const id = `${String(process.pid)}-${String(Date.now())}-${String(++started)}`;
    const child = spawn(options.program, args, {
      stdio: ["inherit", "inherit", "inherit", "ipc"],
      env: { ...process.env, ...env, [WORKER]: "1", [RUN_ID]: id },
    });
    worker = child;
    current = id;
    watch(child, (restart, exit, how) => {
      if (worker === child) worker = null;
      if (restart && !stopping) run(options.next ?? options.args, restart.env);
      else {
        if (exit !== 0 && !stopping) options.crashed?.(id, how);
        end(stopping ? 0 : exit);
      }
    });
  };

  // The worker stops what it started and ends; a second signal (the owner
  // pressing Ctrl+C again) does not wait for that.
  for (const signal of SIGNALS)
    process.on(signal, () => {
      if (!worker) {
        end(0);
        return;
      }
      if (stopping && !forced) {
        forced = true;
        worker.kill("SIGKILL");
      } else if (!stopping) {
        stopping = true;
        options.told?.(current, signal);
        worker.kill("SIGTERM");
      }
    });

  run(options.args, {});
}

// The worker's side: whether this process is one the supervisor started.
export function isWorker(): boolean {
  const yes = process.env[WORKER] === "1" && typeof process.send === "function";
  // Not passed on to what this process starts.
  delete process.env.SOFTWARE_FACTORY_WORKER;
  return yes;
}

// The worker's side of a restart: tells the supervisor what to start the
// next one with, then ends, so this one does not stay.
export function endForRestart(
  env: Record<string, string>,
  why: string,
): Promise<void> {
  return new Promise((resolve) => {
    const message: Restart = { restart: true, env, why };
    if (process.send) {
      process.send(message, () => {
        resolve();
      });
    } else resolve();
  });
}

// The worker's side of the supervisor going away (killed, not stopped): the
// worker stops what it started and ends too, so nothing is left.
export function endWithSupervisor(stop: () => Promise<void>): void {
  process.once("disconnect", () => {
    void stop().finally(() => process.exit(0));
  });
}
