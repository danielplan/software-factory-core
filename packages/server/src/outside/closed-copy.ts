// What a prototype and a trial copy are told, so nothing made up reaches the
// outside (decision 0993): the guard every Node program in it loads
// (guard.ts), and FACTORY_OUTSIDE, by which a product picks its made-up
// twins. A prototype also gets only the settings it needs, never the
// owner's keys and sign-ins.

import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

// The source's own TypeScript, or the JavaScript an installed Kobble has.
const GUARD = new URL(
  `guard${import.meta.url.endsWith(".ts") ? ".ts" : ".js"}`,
  import.meta.url,
).href;

type Env = Record<string, string | undefined>;

// The settings that close a copy, over what it was given.
export function closedEnv(copy: string, env: Env): Record<string, string> {
  const given = env.NODE_OPTIONS ?? "";
  const load = `--import=${GUARD}`;
  return {
    FACTORY_COPY: copy,
    FACTORY_OUTSIDE: "made-up",
    NODE_OPTIONS: given.includes(load) ? given : `${given} ${load}`.trim(),
    // Expo asks its own servers while it starts.
    EXPO_OFFLINE: "1",
  };
}

// The parts that run, closed: a copy's products as they are started.
export const closedParts = <T extends { run?: unknown; env?: Env }>(
  parts: T[],
  copy: string,
): T[] =>
  parts.map((part) =>
    part.run
      ? {
          ...part,
          env: {
            ...part.env,
            ...closedEnv(copy, { ...process.env, ...part.env }),
          },
        }
      : part,
  );

// What a program needs from this computer to run: where things are, its
// language and terminal, and the settings of its tools. No key or sign-in.
const NEEDED = new Set(
  [
    "PATH PATHEXT HOME SHELL USER LOGNAME LANG LANGUAGE TERM TZ TMP TEMP TMPDIR CI DISPLAY",
    "SYSTEMROOT SYSTEMDRIVE WINDIR COMSPEC APPDATA LOCALAPPDATA PROGRAMDATA PROGRAMFILES",
    "PROGRAMFILES(X86) USERPROFILE USERNAME HOMEDRIVE HOMEPATH OS NUMBER_OF_PROCESSORS PROCESSOR_ARCHITECTURE",
    "NODE_OPTIONS NODE_EXTRA_CA_CERTS NODE_PATH FORCE_COLOR NO_COLOR PNPM_HOME JAVA_HOME ANDROID_HOME",
    "DEVELOPER_DIR DOCKER_HOST DOCKER_CONTEXT DOCKER_CONFIG GIT_TERMINAL_PROMPT",
    "NPM_CONFIG_REGISTRY NPM_CONFIG_CACHE NPM_CONFIG_PREFIX PLAYWRIGHT_BROWSERS_PATH",
  ].flatMap((line) => line.split(" ")),
);
const OWN = /^(FACTORY_|SOFTWARE_FACTORY_|KOBBLE_|LC_|XDG_|NVM_|FNM_|VOLTA_)/;
// How the real AI is reached, where it was switched on.
const AI = /^(ANTHROPIC_|CLAUDE_|OPENAI_)/;

export const realAiFile = (copy: string) =>
  join(copy, "factory", "scratch", "real-ai");

// The real AI switched on or off for one copy; true when that changed.
export function setRealAi(copy: string, on: boolean): boolean {
  const file = realAiFile(copy);
  if (existsSync(file) === on) return false;
  if (on) {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, "The real AI is what is being tried in this copy.\n");
  } else rmSync(file);
  return true;
}

// A prototype's whole environment: what it needs of this computer's, what it
// is told of itself (`own`), closed.
export function prototypeEnv(
  computer: Env,
  copy: string,
  own: Record<string, string>,
): Record<string, string> {
  const ai = existsSync(realAiFile(copy));
  const needed = Object.entries(computer).flatMap(
    ([name, value]): [string, string][] => {
      const upper = name.toUpperCase();
      const keep = NEEDED.has(upper) || OWN.test(upper);
      return value !== undefined && (keep || (ai && AI.test(upper)))
        ? [[name, value]]
        : [];
    },
  );
  const env = { ...Object.fromEntries(needed), ...own };
  return { ...env, ...closedEnv(copy, env) };
}
