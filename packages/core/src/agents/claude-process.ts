// Starting Claude Code as a child process of the factory (warm.ts keeps it
// open between turns): the settings it runs with and how it is ended.

import { ChildProcess, spawn } from "node:child_process";
import type { Readable, Writable } from "node:stream";

import { runBehind } from "../run-behind.ts";
import { claudeCommand } from "./claude-command.ts";

// The part of a child process used here, so checks can pretend.
export type Child = {
  stdin: Writable;
  stdout: Readable;
  stderr: Readable | null;
  kill(): boolean;
  on(event: "close", listener: (code: number | null) => void): unknown;
  on(event: "error", listener: (error: Error) => void): unknown;
};
export type Start = (
  executable: string,
  args: string[],
  cwd: string,
  env?: Record<string, string>,
) => Child;

// Claude Code's settings for an agent of the factory: no background tasks.
// A command or helper left in the background woke the conversation again
// once it finished, after the factory had taken the turn's answer: the
// agent kept changing the copy while the next step (or the next card)
// already worked in it, and its waiting (sleep, polling loops) was refused.
// Without them every command runs to its end inside the turn, so a long
// check (the tests, verify, a package build) cannot move to the background
// either: its shell gets a longer time limit, by default and at most, instead
// of Claude Code's two minutes, which killed such runs (exit 143) and sent
// the agent to run them again (issues #411, #423, #430).
export const SHELL_LIMIT_MS = 10 * 60_000;

export function agentEnv(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  return {
    ...env,
    CLAUDE_CODE_DISABLE_BACKGROUND_TASKS: "1",
    // One memory, no private ones: what an agent learns about the project
    // goes into its shared memory, where everybody can read and correct it.
    CLAUDE_CODE_DISABLE_AUTO_MEMORY: "1",
    BASH_DEFAULT_TIMEOUT_MS: String(SHELL_LIMIT_MS),
    BASH_MAX_TIMEOUT_MS: String(SHELL_LIMIT_MS),
  };
}

// Claude Code in a process group of its own (not on Windows), so closing
// it ends what it started with it: a command it left running would
// otherwise go on working in the copy while the next step (the checks)
// already runs there (issue #406).
export const startClaude: Start = (executable, args, cwd, env = {}) => {
  const group = process.platform !== "win32";
  const child = spawn(claudeCommand(executable), args, {
    cwd,
    windowsHide: true,
    detached: group,
    env: agentEnv({ ...process.env, ...env }),
  });
  runBehind(child.pid);
  return Object.assign(child, {
    kill: () => (group ? endGroup(child) : child.kill()),
  });
};

// How long what Claude Code started gets to stop before it is killed.
const GROUP_GRACE_MS = 3_000;

// Asks the whole process group to stop, then kills what is left of it.
export function endGroup(child: ChildProcess): boolean {
  const { pid } = child;
  if (pid === undefined) return false;
  const signal = (name: NodeJS.Signals) => {
    try {
      process.kill(-pid, name);
      return true;
    } catch {
      return false;
    }
  };
  if (!signal("SIGTERM")) return ChildProcess.prototype.kill.call(child);
  setTimeout(() => signal("SIGKILL"), GROUP_GRACE_MS).unref();
  return true;
}
