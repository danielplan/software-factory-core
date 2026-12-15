// The Kobbles an earlier version left running for this folder and port.
// Before Kobble restarted through a supervisor, each update started the next
// Kobble as a child and left the old one waiting for it: after a day of
// updates a chain of idle processes stood behind the one that serves. When
// this Kobble listens, any other Kobble started in the same folder on the
// same port is not serving, and is stopped. What started this one (the
// window's own chain) and what it started are never touched.

import { execFile } from "node:child_process";
import { existsSync, realpathSync } from "node:fs";
import { basename } from "node:path";

import {
  itsOwn,
  listPrograms,
  stopPrograms,
  type Program,
} from "./processes.ts";

// The port Kobble listens on when none is given.
const DEFAULT_PORT = 4300;

// Words that make the command something other than the factory itself.
const SCRIPTS = /(^|[/\\])(software-factory(\.ts|\.js)?|command\.ts)$/;

// Whether a word is a folder (a path), not a command's name.
const isFolder = (word: string) =>
  word === "." || word === ".." || word.includes("/") || word.includes("\\");

// The port of a Kobble in a list of programs, or null when it is not one
// (a command that answers and ends, `card` and the like, is not): the
// software-factory command with only options and, at most, a folder.
export function portOfKobble(command: string): number | null {
  const words = command.split(/\s+/);
  const at = words.findIndex((word) => SCRIPTS.test(word));
  if (at < 0 || !/node/.test(basename(words[0] ?? ""))) return null;
  let port = DEFAULT_PORT;
  const rest = words.slice(at + 1);
  for (let i = 0; i < rest.length; i++) {
    const word = rest[i] ?? "";
    if (word === "--port") port = Number(rest[++i]);
    else if (word.startsWith("--port=")) port = Number(word.slice(7));
    else if (word === "--extensions") i++;
    else if (!word.startsWith("--") && !isFolder(word)) return null;
  }
  return Number.isInteger(port) ? port : null;
}

// The Kobbles of this folder and port in a list, apart from `own`.
export function oldKobbles(
  programs: Program[],
  port: number,
  own: Set<number>,
  folderOf: (pid: number) => string | null,
  folder: string,
): number[] {
  return programs
    .filter(
      (one) =>
        !own.has(one.pid) &&
        portOfKobble(one.command) === port &&
        folderOf(one.pid) === folder,
    )
    .map((one) => one.pid);
}

const LSOF = ["/usr/sbin/lsof", "/usr/bin/lsof"].find((path) =>
  existsSync(path),
);

// The folder each program runs in, by process id, from lsof.
function folders(pids: number[]): Promise<Map<number, string>> {
  const lsof = LSOF;
  if (!lsof || pids.length === 0)
    return Promise.resolve(new Map<number, string>());
  return new Promise((resolve) => {
    execFile(
      lsof,
      ["-w", "-a", "-d", "cwd", "-F", "pn", "-p", pids.join(",")],
      { maxBuffer: 8 * 1024 * 1024 },
      (_error, stdout) => {
        const found = new Map<number, string>();
        let pid = 0;
        for (const line of stdout.split("\n")) {
          if (line.startsWith("p")) pid = Number(line.slice(1));
          else if (line.startsWith("n") && pid) found.set(pid, line.slice(1));
        }
        resolve(found);
      },
    );
  });
}

// Stops the Kobbles an earlier version left for the folder this one runs
// in and the port it listens on; says how many it stopped.
export async function stopOldKobbles(
  port: number,
  folder = process.cwd(),
  pid = process.pid,
): Promise<number> {
  let here: string;
  try {
    here = realpathSync(folder);
  } catch {
    return 0;
  }
  const programs = await listPrograms();
  const own = itsOwn(programs, pid);
  const candidates = programs
    .filter((one) => !own.has(one.pid) && portOfKobble(one.command) === port)
    .map((one) => one.pid);
  const where = await folders(candidates);
  const old = oldKobbles(
    programs,
    port,
    own,
    (found) => {
      const at = where.get(found);
      try {
        return at ? realpathSync(at) : null;
      } catch {
        return null;
      }
    },
    here,
  );
  await stopPrograms(old);
  return old.length;
}
