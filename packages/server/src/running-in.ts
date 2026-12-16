// What programs run where: the folders this user's programs run in, and the
// folders named in their command lines, so a copy of the code is never
// taken away under a program (the builder's sweep, the prototypes' upkeep).

import { run } from "@software-factory/core";

// The folders this user's programs run in, and the folders named in their
// command lines. On Windows neither can be read this way: the sweep then
// relies on Windows refusing to remove files a program holds open.
export async function runningIn(): Promise<string[]> {
  if (process.platform === "win32") return [];
  const found: string[] = [];
  try {
    const user = String(process.getuid?.() ?? "");
    const cwd = await run("lsof", ["-a", "-d", "cwd", "-Fn", "-u", user]);
    for (const line of cwd.split("\n"))
      if (line.startsWith("n/")) found.push(line.slice(1));
  } catch {
    // lsof missing or nothing found: the command lines still say something.
  }
  const commands = await run("ps", ["-Ao", "command"]).catch(() => "");
  for (const word of commands.split(/\s+/))
    if (word.startsWith("/")) found.push(word);
  return found;
}

// The programs that install packages, and the words of theirs that say so
// (`npm ci`, `node …/npm-cli.js install`, `pnpm add x`).
const INSTALLERS = ["npm", "npm-cli.js", "pnpm", "yarn", "bun"];
const INSTALLING = new Set([
  "ci",
  "install",
  "i",
  "add",
  "update",
  "remove",
  "uninstall",
  "rebuild",
]);

// Whether a command line installs packages: an installer's name, then (after
// its options) an installing word.
function installs(command: string): boolean {
  const words = command.split(/\s+/);
  const at = words.findIndex((word) =>
    INSTALLERS.includes(word.split("/").pop() ?? ""),
  );
  if (at < 0) return false;
  const next = words.slice(at + 1).find((word) => !word.startsWith("-"));
  return next !== undefined && INSTALLING.has(next);
}

// The folders where packages are being installed right now: where the
// installing programs run. Where that cannot be told, everywhere ("/"), so
// nothing is taken from any folder on a guess.
export async function installingIn(): Promise<string[]> {
  if (process.platform === "win32") return [];
  const listed = await run("ps", ["-Ao", "pid=,command="]).catch(() => "");
  const pids = listed
    .split("\n")
    .map((line) => line.trim().split(/\s+(.*)/s))
    .filter(
      ([pid, command]) => /^\d+$/.test(pid ?? "") && installs(command ?? ""),
    )
    .map(([pid]) => pid ?? "");
  if (pids.length === 0) return [];
  const cwd = await run("lsof", [
    "-a",
    "-d",
    "cwd",
    "-Fn",
    "-p",
    pids.join(","),
  ]).catch(() => "");
  const folders = cwd
    .split("\n")
    .filter((line) => line.startsWith("n/"))
    .map((line) => line.slice(1));
  return folders.length > 0 ? folders : ["/"];
}
