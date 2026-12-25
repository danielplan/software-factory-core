// Where the tests' temporary folders go: never inside a project with a
// factory. A test that needs a folder without a factory would find the
// project's own above it, and start a real Kobble there, which never ends.
// So a run whose temporary folder is inside such a project (TMPDIR in
// `factory/scratch/`, say) uses the computer's normal one, and says so once:
// the full run here (test.mjs), one file in its setup (test-setup.mjs).

import { execFileSync } from "node:child_process";
import { existsSync, realpathSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { posix, resolve, win32 } from "node:path";

import { findFactory } from "../packages/core/src/setup/factory-folder.ts";

// The temporary folder this run uses, set for everything it starts.
export function keepTempOutsideFactories(): string {
  const named = tmpdir();
  if (!inFactory(named)) return named;
  const usual = normalTemps(process.platform, process.env);
  const other = usual.find((at) => existsSync(at) && !inFactory(at));
  if (!other)
    throw new Error(
      `The tests' temporary folder ${resolve(named)} is inside a project with a factory, and so is every usual one (${usual.join(", ")}): set TMPDIR to a folder outside it.`,
    );
  for (const name of ["TMPDIR", "TEMP", "TMP"]) process.env[name] = other;
  console.log(
    `The tests' temporary folder ${resolve(named)} is inside a project with a factory: they use ${other} instead.`,
  );
  return other;
}

// Looked for above the folder as named and as it really is: a link may lead
// into a project, and a program started there is told the real path.
function inFactory(folder: string): boolean {
  if (findFactory(folder)) return true;
  return existsSync(folder) && findFactory(realpathSync(folder)) !== null;
}

// The computer's own temporary folders, best first, whatever TMPDIR, TEMP and
// TMP name. macOS gives each user one, which only the system can say.
export function normalTemps(
  platform: NodeJS.Platform,
  env: NodeJS.ProcessEnv,
  ask: () => string = askMac,
): string[] {
  if (platform === "win32") {
    const local =
      env.LOCALAPPDATA ??
      win32.join(env.USERPROFILE ?? homedir(), "AppData", "Local");
    const system = env.SystemRoot ?? env.windir ?? "C:\\Windows";
    return [win32.join(local, "Temp"), win32.join(system, "Temp")];
  }
  if (platform !== "darwin") return ["/tmp", "/var/tmp"];
  const own = ask().trim();
  return own ? [posix.resolve(own), "/tmp"] : ["/tmp"];
}

function askMac(): string {
  try {
    return execFileSync("/usr/bin/getconf", ["DARWIN_USER_TEMP_DIR"], {
      encoding: "utf8",
    });
  } catch {
    return "";
  }
}
