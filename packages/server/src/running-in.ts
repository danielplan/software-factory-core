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

// A program that installs packages: its words say so (`npm ci`,
// `node …/npm-cli.js install`, `pnpm add x`).
const INSTALLER =
  /(?:^|[\s/])(?:npm|npx|pnpm|yarn|bun)(?:-cli\.js)?\s+(?:-\S+\s+)*(?:ci|install|i|add|update|remove|uninstall|rebuild)(?:\s|$)/;

// The folders where packages are being installed right now: where the
// installing programs run. Where that cannot be told, everywhere ("/"), so
// nothing is taken from any folder on a guess.
export async function installingIn(): Promise<string[]> {
  if (process.platform === "win32") return [];
  const listed = await run("ps", ["-Ao", "pid=,command="]).catch(() => "");
  const pids = listed
    .split("\n")
    .map((line) => /^\s*(\d+)\s+(.*)$/.exec(line))
    .filter((found) => found !== null && INSTALLER.test(found[2] ?? ""))
    .map((found) => found?.[1] ?? "");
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
