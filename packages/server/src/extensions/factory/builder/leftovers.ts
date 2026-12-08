// What a turn left running in its copy (a test server, a product started
// to look at it) is stopped when the turn ends and before the checks run,
// so the next round starts on free ports. Only programs running inside
// that copy's folder are stopped: other copies' servers, the owner's and
// the factory's own are never touched. The agent itself has no narrow way
// to do this (a kill by program name reaches every copy, and is refused).

import { execFile } from "node:child_process";
import { existsSync, realpathSync } from "node:fs";
import { sep } from "node:path";

// How long a program asked to stop gets before it is killed outright.
const GRACE_MS = 3_000;

// The programs (process ids) whose folder is inside `folder`, from lsof's
// field output (`p<pid>` then `n<folder>` lines), leaving out `except`.
export function programsIn(
  lsofOutput: string,
  folder: string,
  except: Set<number> = new Set(),
): number[] {
  const inside = (path: string) =>
    path === folder ||
    path.startsWith(folder.endsWith(sep) ? folder : folder + sep);
  const found = new Set<number>();
  let pid: number | null = null;
  for (const line of lsofOutput.split("\n")) {
    if (line.startsWith("p")) pid = Number(line.slice(1)) || null;
    else if (
      line.startsWith("n") &&
      pid &&
      !except.has(pid) &&
      inside(line.slice(1))
    )
      found.add(pid);
  }
  return [...found];
}

// lsof by its full path (macOS keeps it in /usr/sbin, Linux in /usr/bin), so
// no program of that name earlier in PATH runs instead.
const LSOF = ["/usr/sbin/lsof", "/usr/bin/lsof"].find((path) =>
  existsSync(path),
);

// Every program's folder, as lsof gives it; none where there is no lsof
// (Windows), so nothing is stopped there.
function folders(): Promise<string> {
  const lsof = LSOF;
  if (process.platform === "win32" || !lsof) return Promise.resolve("");
  return new Promise((resolve) => {
    execFile(
      lsof,
      ["-w", "-a", "-d", "cwd", "-F", "pn"],
      { maxBuffer: 32 * 1024 * 1024 },
      // lsof ends with 1 when some processes cannot be read: what it did
      // read still counts.
      (_error, stdout) => {
        resolve(stdout);
      },
    );
  });
}

const alive = (pid: number) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};

const signal = (pid: number, name: NodeJS.Signals) => {
  try {
    process.kill(pid, name);
  } catch {
    // Already stopped.
  }
};

// Stops what still runs inside the copy; says how many it stopped.
export async function stopLeftovers(copy: string): Promise<number> {
  let folder: string;
  try {
    folder = realpathSync(copy);
  } catch {
    return 0;
  }
  const pids = programsIn(await folders(), folder, new Set([process.pid]));
  if (pids.length === 0) return 0;
  for (const pid of pids) signal(pid, "SIGTERM");
  await new Promise((resolve) => setTimeout(resolve, GRACE_MS));
  for (const pid of pids.filter(alive)) signal(pid, "SIGKILL");
  return pids.length;
}

// What a turn left running in its copy (a server it started to look at
// the product), stopped, said on the card's activity.
export async function stopLeftoversIn(
  copy: string,
  onActivity: (line: string) => void,
): Promise<void> {
  const stopped = await stopLeftovers(copy);
  if (stopped > 0)
    onActivity(
      `Stopped ${String(stopped)} ${stopped === 1 ? "program" : "programs"} left running in the copy`,
    );
}
