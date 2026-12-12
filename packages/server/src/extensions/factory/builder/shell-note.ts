// What a builder turn is told about its shell: how long one command may run
// and what to do with a long check (Claude Code's own limit killed test runs
// and verifies after two minutes, issues #411, #423, #430), and which
// interpreters this computer really has: on Windows `python3` was a stub
// that waited instead of failing, and an agent lost its turn on it (#413).
// Each is run once with `--version` under a short time limit; one that fails
// or waits is not there. The answer is kept for the factory's life.

import { execFile } from "node:child_process";

import { SHELL_LIMIT_MS } from "@software-factory/core";

export const PROGRAMS = ["node", "python3", "python"] as const;
type Program = (typeof PROGRAMS)[number];

// The programs that really run on this computer.
export type Interpreters = ReadonlySet<Program>;

export const PROBE_MS = 5_000;

// Whether the program runs `--version` and ends well.
export type Probe = (program: Program) => Promise<boolean>;

const runVersion: Probe = (program) =>
  new Promise((resolve) => {
    execFile(
      program,
      ["--version"],
      { timeout: PROBE_MS, killSignal: "SIGKILL", windowsHide: true },
      (error) => {
        resolve(!error);
      },
    );
  });

// Whether the probe says yes within the limit; a program that waits, fails
// to start or errors is not there.
function answersWithin(
  probe: Probe,
  program: Program,
  limitMs: number,
): Promise<boolean> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      resolve(false);
    }, limitMs);
    const settle = (ok: boolean) => {
      clearTimeout(timer);
      resolve(ok);
    };
    probe(program).then(settle, () => {
      settle(false);
    });
  });
}

// A check that runs each program once, whatever it does, and keeps the answer.
export function interpreterCheck(
  probe: Probe = runVersion,
  limitMs = PROBE_MS,
): () => Promise<Interpreters> {
  let found: Promise<Interpreters> | null = null;
  const look = async (): Promise<Interpreters> => {
    const answers = await Promise.all(
      PROGRAMS.map((program) => answersWithin(probe, program, limitMs)),
    );
    return new Set(PROGRAMS.filter((_, index) => answers[index]));
  };
  return () => (found ??= look());
}

export const interpretersHere = interpreterCheck();

// The section of a turn's prompt about the shell.
export function shellNote(
  here: Interpreters,
  limitMs = SHELL_LIMIT_MS,
): string {
  const minutes = Math.round(limitMs / 60_000);
  return `## Your shell

A command may run for up to ${String(minutes)} minutes here; one that runs longer is stopped (exit 143).
Background commands are off, so run a long check (the tests, verify, the knowledge base check,
a package build) in the foreground and pass a longer \`timeout\` for it (up to ${String(limitMs)} ms).
Split a long chain of commands into separate calls rather than piping everything into one.
${interpreterLine(here)}`;
}

function interpreterLine(here: Interpreters): string {
  const names = PROGRAMS.filter((program) => here.has(program));
  const has = names.length
    ? `Programs that run on this computer: ${quoted(names)}.`
    : "None of `node`, `python3` and `python` answered on this computer.";
  if (here.has("python3")) return has;
  const python = here.has("python")
    ? " `python3` is missing or a stub that does not run: use `python`, or `node` for small scripts."
    : " Python is missing or a stub that does not run: use `node` for small scripts.";
  return has + python;
}

function quoted(names: string[]): string {
  return names.map((name) => "`" + name + "`").join(", ");
}
