// Which folder each program on this computer runs in: how Kobble finds what
// was left running in a copy, and what still uses a folder. On Linux it is
// read straight from /proc, which costs next to nothing. `lsof` looks through
// everything a program has open (about a quarter of a second of work, asked
// after every step and every test file), so only macOS, which has no /proc,
// asks it. On Windows neither is there: nothing is found.

import { execFile } from "node:child_process";
import { existsSync, readdirSync, readlinkSync } from "node:fs";

export type ProgramFolder = { pid: number; folder: string };

// lsof by its full path (macOS keeps it in /usr/sbin, Linux in /usr/bin), so
// no program of that name earlier in PATH runs instead.
const LSOF = ["/usr/sbin/lsof", "/usr/bin/lsof"].find((path) =>
  existsSync(path),
);

// Every program whose folder this user may see, or only those named.
export async function programFolders(
  pids?: readonly number[],
): Promise<ProgramFolder[]> {
  if (pids?.length === 0) return [];
  return process.platform === "linux"
    ? fromProc(pids ?? running())
    : await fromLsof(pids);
}

function running(): number[] {
  return readdirSync("/proc").map(Number).filter(Number.isInteger);
}

function fromProc(pids: readonly number[]): ProgramFolder[] {
  return pids.flatMap((pid) => {
    try {
      return [{ pid, folder: readlinkSync(`/proc/${String(pid)}/cwd`) }];
    } catch {
      // It ended just now, or is another user's.
      return [];
    }
  });
}

function fromLsof(pids?: readonly number[]): Promise<ProgramFolder[]> {
  const lsof = LSOF;
  if (process.platform === "win32" || !lsof) return Promise.resolve([]);
  const named = pids ? ["-p", pids.join(",")] : [];
  return new Promise((resolve) => {
    execFile(
      lsof,
      ["-w", "-a", "-d", "cwd", "-F", "pn", ...named],
      { maxBuffer: 32 * 1024 * 1024 },
      // lsof ends with 1 when some processes cannot be read: what it did
      // read still counts.
      (_error, stdout) => {
        resolve(foldersOf(stdout));
      },
    );
  });
}

// The folders in lsof's field output (`p<pid>` then `n<folder>` lines).
export function foldersOf(lsofOutput: string): ProgramFolder[] {
  const found: ProgramFolder[] = [];
  let pid = 0;
  for (const line of lsofOutput.split("\n")) {
    if (line.startsWith("p")) pid = Number(line.slice(1)) || 0;
    else if (line.startsWith("n") && pid)
      found.push({ pid, folder: line.slice(1) });
  }
  return found;
}
