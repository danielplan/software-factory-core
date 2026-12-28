// The programs running on this computer, as `ps` lists them, for what
// Kobble clears when it starts: what earlier versions left running. Nothing
// is listed on Windows, so nothing is stopped there.

import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { connect } from "node:net";

import { stopTree } from "@software-factory/launcher";

// ps by its full path, so no program of that name earlier in PATH runs
// instead (macOS and Linux keep it in /bin or /usr/bin).
export const PS =
  ["/bin/ps", "/usr/bin/ps"].find((path) => existsSync(path)) ?? "ps";

export type Program = {
  pid: number;
  parent: number;
  // The program and its arguments, as one line.
  command: string;
};

// Every program running, with its parent.
export function listPrograms(): Promise<Program[]> {
  if (process.platform === "win32") return Promise.resolve([]);
  return new Promise((resolve) => {
    execFile(
      PS,
      ["-axo", "pid=,ppid=,command="],
      { maxBuffer: 32 * 1024 * 1024 },
      (_error, stdout) => {
        resolve(programsOf(stdout));
      },
    );
  });
}

// The programs in `ps` output (`pid ppid command`, a line each).
export function programsOf(output: string): Program[] {
  const found: Program[] = [];
  for (const line of output.split("\n")) {
    const [pid, parent, ...command] = line.trim().split(/\s+/);
    if (Number(pid) > 0 && Number(parent) >= 0 && command.length > 0)
      found.push({
        pid: Number(pid),
        parent: Number(parent),
        command: command.join(" "),
      });
  }
  return found;
}

// This process, every program above it (what started it, up to the window)
// and everything started from it: never stopped by a sweep of leftovers.
export function itsOwn(programs: Program[], pid = process.pid): Set<number> {
  const parentOf = new Map(programs.map((one) => [one.pid, one.parent]));
  const own = new Set<number>([pid]);
  for (let up = parentOf.get(pid); up && !own.has(up); up = parentOf.get(up))
    own.add(up);
  for (const one of startedBy(programs, pid)) own.add(one);
  return own;
}

// Every program started from this one, however far down.
export function startedBy(programs: Program[], pid: number): number[] {
  const found = new Set<number>();
  const down = [pid];
  while (down.length > 0) {
    const now = down.pop();
    for (const one of programs)
      if (one.parent === now && !found.has(one.pid)) {
        found.add(one.pid);
        down.push(one.pid);
      }
  }
  return [...found];
}

// Whether something answers at the address of a link (a port that nobody
// listens on any more refuses at once).
export function answers(link: string): Promise<boolean> {
  return new Promise((resolve) => {
    let url: URL;
    try {
      url = new URL(link);
    } catch {
      resolve(false);
      return;
    }
    const port = Number(url.port) || (url.protocol === "https:" ? 443 : 80);
    const socket = connect({ host: url.hostname, port });
    const end = (yes: boolean) => {
      socket.destroy();
      resolve(yes);
    };
    socket.setTimeout(2_000, () => {
      end(false);
    });
    socket.once("connect", () => {
      end(true);
    });
    socket.once("error", () => {
      end(false);
    });
  });
}

// How long a program asked to stop gets before it is killed outright.
const GRACE_MS = 1_500;

export const alive = (pid: number) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};

export const signal = (pid: number, name: NodeJS.Signals) => {
  try {
    process.kill(pid, name);
  } catch {
    // Already stopped.
  }
};

// Asks the programs to stop, and kills those still there after a moment.
export async function stopPrograms(pids: number[]): Promise<void> {
  if (pids.length === 0) return;
  for (const pid of pids) signal(pid, "SIGTERM");
  for (let waited = 0; waited < GRACE_MS && pids.some(alive); waited += 100)
    await new Promise((resolve) => setTimeout(resolve, 100));
  for (const pid of pids.filter(alive)) signal(pid, "SIGKILL");
}

// Ends a program and everything it started at once, answering or not. The
// programs are listed before the first one ends, while their parents still
// say whose they are.
export async function killTree(pid: number): Promise<void> {
  if (process.platform === "win32") {
    stopTree(pid);
    return;
  }
  const all = [pid, ...startedBy(await listPrograms(), pid)];
  for (const one of all) signal(one, "SIGKILL");
}
