// The version a test ran on: the newest release that is in the copy it
// tried. None without one, never guessed.

import { execFile } from "node:child_process";
import { promisify } from "node:util";

import { GIT } from "@software-factory/knowledge-base";

const run = promisify(execFile);

export async function versionHere(project: string): Promise<string | null> {
  try {
    const { stdout } = await run(GIT, ["describe", "--tags", "--abbrev=0"], {
      cwd: project,
    });
    return stdout.trim().slice(0, 40) || null;
  } catch {
    return null;
  }
}
