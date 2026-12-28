// What a step of the build line was at, part by part: an agent's session, a
// command, the push, GitHub, a wait for a turn. Kept in the card's run
// (build-runs.ts), so a slow step can be told from one that waits.

import { codeHostCall, type CodeHostCall } from "../../../code-host-calls.ts";
import type { BuildRun } from "./build-runs.ts";
import type { LineTools } from "./line-tools.ts";
import type { PartKind } from "./run-parts.ts";
import { realShell } from "../../../checks/shell.ts";

// Runs `work`, kept as a part of the step that is on.
export type During = <T>(
  what: PartKind,
  name: string | undefined,
  work: () => Promise<T>,
) => Promise<T>;

export const notKept: During = (_what, _name, work) => work();

// A wait that ends when the work gets going, not when it is done: `work`
// calls `going` then.
export function untilGoing<T>(
  during: During,
  what: PartKind,
  work: (going: () => void) => Promise<T>,
): Promise<T> {
  let going: () => void = () => undefined;
  const started = new Promise<void>((done) => {
    going = done;
  });
  const done = work(() => {
    going();
  });
  const over = () => undefined;
  void during(what, undefined, () =>
    Promise.race([started, done.then(over, over)]),
  );
  return done;
}

// Calls to the code host and the board, each kept as a part.
export function timedCalls(during: During, call: CodeHostCall): CodeHostCall {
  return (ask) => during("github", undefined, () => call(ask));
}

export function timedCodeHost(
  during: During,
  options: Parameters<typeof codeHostCall>[0],
): CodeHostCall {
  return timedCalls(during, codeHostCall(options));
}

// What the line writes into the card's run, when runs are kept.
export function recordedIn(
  record: BuildRun | null,
): Pick<LineTools, "during" | "onKeep" | "onlyPullRequestLeft"> {
  if (!record) return {};
  return {
    during: record.during,
    onKeep: (kept) => {
      record.keep(kept);
    },
    onlyPullRequestLeft: (left) => {
      record.leavePullRequest(left);
    },
  };
}

// The line's tools, with what takes time kept: the agents' sessions, the
// commands run and the wait for the turn to merge.
export function timed(tools: LineTools): LineTools {
  const { during } = tools;
  if (!during) return tools;
  const shell = tools.shell ?? realShell;
  return {
    ...tools,
    agent: (prompt, conversation, clashes, needs, step) =>
      during("agent", step ?? "build", () =>
        tools.agent(prompt, conversation, clashes, needs, step),
      ),
    shell: (folder, command, env) =>
      during("command", command, () => shell(folder, command, env)),
    inMergeTurn: (work) =>
      untilGoing(during, "merge-turn", (going) =>
        tools.inMergeTurn(() => {
          going();
          return work();
        }),
      ),
  };
}
