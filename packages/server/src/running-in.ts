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
