// The GitHub CLI on this computer, which keeps its own sign-in. Only the
// GitHub add-on runs it (its board, its code host with the issues the
// feedback board is on, its live events); the core reaches GitHub through
// the code host and the setup plug (decision 0032).

import { spawn } from "node:child_process";

import { GH } from "./programs.ts";
import { type RelayScope, stopStaleRelays } from "./relay-leftovers.ts";
import { hiccup, OverLimit, overLimit, Refused, Slow } from "./refused.ts";
import { stopAfter } from "./time-limit.ts";

// One run of the GitHub CLI: its exit code and what it wrote; late when
// it was stopped for not answering in time.
export type Ran = { code: number; out: string; err: string; late?: boolean };

// Running the CLI: to its end, or as it goes (sign-in, which waits for the
// browser), with its lines and a way to answer it.
export type Cli = {
  run: (args: string[], options?: { cwd?: string }) => Promise<Ran>;
  start: (
    args: string[],
    onLine: (line: string) => void,
  ) => {
    answer: (text: string) => void;
    done: Promise<number>;
    // Ends a program that keeps running (gh webhook forward).
    stop?: () => void;
  };
  // Stops the relays an earlier Kobble left running for this board, before
  // this one starts its own (the real CLI only).
  clearRelays?: (scope: RelayScope) => Promise<void>;
};

// What the CLI wrote, or, when it failed, why, refused in its words. When
// GitHub says the account used up what it may ask for now (the hourly
// limit, or too many questions at once), it is OverLimit: asking again
// at once only keeps the limit closed. When it did not answer in time, it
// is Slow: asking again a little later usually works.
export function answer(ran: Ran): string {
  if (ran.code === 0) return ran.out;
  const why = ran.err.trim() || ran.out.trim() || "GitHub did not answer.";
  if (ran.late || hiccup(why)) throw new Slow(why);
  if (overLimit(why)) throw new OverLimit(why);
  throw new Refused(why);
}

// The owner of a repository named "owner/name".
export function ownerOf(repository: string): string {
  return repository.split("/")[0] ?? "";
}

// How long one answer from GitHub may take before the factory gives up on
// it, so a stuck network or sign-in never hangs a command.
const ANSWER_WITHIN = 60_000;

// The GitHub CLI on this computer.
// (`program` is only for the tests, to run a stand-in.)
export function realCli(within = ANSWER_WITHIN, program = GH): Cli {
  return {
    run: (args, options) =>
      new Promise((resolve, reject) => {
        const child = spawn(program, args, {
          cwd: options?.cwd,
          stdio: ["ignore", "pipe", "pipe"],
        });
        let out = "";
        let err = "";
        let stopped = false;
        const cancel = stopAfter(within, () => {
          stopped = true;
          child.kill();
          err = `GitHub didn't answer within ${String(within / 1000)} seconds: check the connection and try again.`;
        });
        child.stdout.on("data", (chunk: Buffer) => (out += chunk.toString()));
        child.stderr.on("data", (chunk: Buffer) => (err += chunk.toString()));
        child.on("error", (error) => {
          cancel();
          reject(error);
        });
        child.on("close", (code) => {
          cancel();
          resolve({
            code: stopped ? 1 : (code ?? 1),
            out,
            err,
            ...(stopped ? { late: true } : {}),
          });
        });
      }),
    clearRelays: async (scope) => {
      await stopStaleRelays(scope);
    },
    start: (args, onLine) => startForever(program, args, onLine),
  };
}

// A program that keeps running (gh webhook forward), with its lines and a
// way to stop it.
function startForever(
  program: string,
  args: string[],
  onLine: (line: string) => void,
): ReturnType<Cli["start"]> {
  // In a process group of its own, so that stopping it reaches what it
  // starts too (`gh webhook forward` runs the gh-webhook extension, a
  // process that would otherwise live on and forward events twice).
  const alone = process.platform !== "win32";
  const child = spawn(program, args, {
    stdio: ["pipe", "pipe", "pipe"],
    detached: alone,
  });
  const group = alone && child.pid !== undefined ? keepGroup(child.pid) : null;
  const read = (chunk: Buffer) => {
    for (const line of chunk.toString().split("\n")) onLine(line);
  };
  child.stdout.on("data", read);
  child.stderr.on("data", read);
  return {
    answer: (text) => child.stdin.write(text),
    stop: () => {
      if (group) group.stop();
      else child.kill("SIGINT");
    },
    done: new Promise((resolve) => {
      child.on("error", () => {
        resolve(1);
      });
      // gh ended: what it started goes with it.
      child.on("exit", () => {
        group?.stop();
      });
      child.on("close", (code) => {
        resolve(code ?? 1);
      });
    }),
  };
}

// How long a group asked to stop gets before it is killed outright.
const GROUP_GRACE_MS = 3_000;

// The process groups still running, ended with Kobble itself so none is
// left when it ends without stopping them.
const groups = new Set<number>();

const signalGroup = (pid: number, name: NodeJS.Signals): boolean => {
  try {
    process.kill(-pid, name);
    return true;
  } catch {
    return false;
  }
};

process.on("exit", () => {
  for (const pid of groups) signalGroup(pid, "SIGKILL");
});

// A program started in its own process group: `stop` asks the whole group
// to end, and kills what is still there after a few seconds.
function keepGroup(pid: number): { stop: () => void } {
  groups.add(pid);
  let asked = false;
  return {
    stop: () => {
      if (asked) return;
      asked = true;
      // Whatever is left of the group is gone, or killed, after the wait.
      if (signalGroup(pid, "SIGINT"))
        setTimeout(() => {
          signalGroup(pid, "SIGKILL");
          groups.delete(pid);
        }, GROUP_GRACE_MS).unref();
      else groups.delete(pid);
    },
  };
}
