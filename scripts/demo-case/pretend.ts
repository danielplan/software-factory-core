// Failures on command in a demo (`npm run demo:case -- <name>`): no internet,
// a full disk, a step that fails three times. Each is a file in the demo's
// `.git` that only the demo's own Kobble reads (pretendEnv, set by the demo's
// start commands), and `demo:case -- end` takes every one away.

import { existsSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const claude = fileURLToPath(new URL("claude.mjs", import.meta.url));

const runFile = (project: string) => join(project, ".git", "kobble-pretend");
const diskFile = (project: string) =>
  join(project, ".git", "kobble-free-bytes");

// What the demo's Kobble is started with, so the cases can reach it. Windows
// cannot start a script as `claude`, so only the full disk works there.
export function pretendEnv(project: string): Record<string, string> {
  const env: Record<string, string> = {
    KOBBLE_FREE_BYTES_FILE: diskFile(project),
  };
  if (process.platform === "win32") return env;
  return {
    ...env,
    KOBBLE_PRETEND: runFile(project),
    KOBBLE_REAL_CLAUDE: process.env.CLAUDE_PATH ?? "claude",
    CLAUDE_PATH: claude,
  };
}

export type Failure = {
  name: string;
  // Its line in the list.
  about: string;
  // The file it writes, and what the file holds.
  file: (project: string) => string;
  holds: string;
  // What to do to see it.
  then: string;
};

const BUILD =
  "Switch the builder on and give it a card (the `interrupted` case makes one).";

export const FAILURES: Failure[] = [
  {
    name: "no-internet",
    about: "Claude cannot be reached, as with no internet",
    file: runFile,
    holds: "getaddrinfo ENOTFOUND api.anthropic.com",
    then: `${BUILD} Kobble tries again for a few minutes, then the card waits.`,
  },
  {
    name: "full-disk",
    about: "the disk has too little room for a card",
    file: diskFile,
    holds: String(1024 ** 3),
    then: `${BUILD} The card waits for room.`,
  },
  {
    name: "failing-step",
    about: "a step fails every time, so the third time asks a person",
    file: runFile,
    holds: "The demo made this step fail.",
    then: `${BUILD} It is tried again after one and after five minutes, then asks.`,
  },
];

export function pretend(project: string, failure: Failure): void {
  writeFileSync(failure.file(project), `${failure.holds}\n`);
}

// Ends every pretended failure; true when one was on.
export function endPretending(project: string): boolean {
  const files = [runFile(project), diskFile(project)];
  const on = files.some((file) => existsSync(file));
  for (const file of files) rmSync(file, { force: true });
  return on;
}
