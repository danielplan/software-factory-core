// The command Claude Code is run with, and whether a program runs at all.
// A factory started outside a terminal (a desktop app, a service) often has
// a PATH without the folder Claude Code installs itself in, so it is looked
// for there too.

import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { delimiter, join } from "node:path";
import { promisify } from "node:util";

const exec = promisify(execFile);

// How long a program may take to say its version.
const VERSION_MS = 30_000;

// A command chosen (`configured`, else CLAUDE_PATH) is used as it is.
// Otherwise `claude` from the PATH, else the one in its usual install folder.
export function claudeCommand(
  configured?: string,
  env: NodeJS.ProcessEnv = process.env,
  home: string = homedir(),
): string {
  const chosen = configured ?? env.CLAUDE_PATH;
  if (chosen && chosen !== "claude") return chosen;
  const name = process.platform === "win32" ? "claude.exe" : "claude";
  const onPath = (env.PATH ?? env.Path ?? "")
    .split(delimiter)
    .some((folder) => folder !== "" && existsSync(join(folder, name)));
  if (onPath) return "claude";
  const usual = [
    join(home, ".local", "bin", name),
    join(home, ".claude", "local", name),
  ];
  return usual.find((file) => existsSync(file)) ?? "claude";
}

// Why `<command> --version` does not run, in the program's own words; null
// when it runs.
export async function commandProblem(command: string): Promise<string | null> {
  try {
    await exec(command, ["--version"], {
      timeout: VERSION_MS,
      windowsHide: true,
    });
    return null;
  } catch (error) {
    const failed = error as { code?: unknown; stderr?: unknown };
    if (failed.code === "ENOENT") return `${command} was not found`;
    const said = typeof failed.stderr === "string" ? failed.stderr.trim() : "";
    return said || (error instanceof Error ? error.message : String(error));
  }
}
