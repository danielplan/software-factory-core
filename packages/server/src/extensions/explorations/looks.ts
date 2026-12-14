// Whether a prototype made runs. Once it is made, the factory only checks that
// it starts and its page answers (a short path: no pictures, no clicking
// through; the team tries it).

import { answers } from "../../prototypes/mode-process.ts";
import type { PrototypeMode, VersionRun } from "../../prototypes/mode.ts";
import { Refused } from "../../refused.ts";
import { type Made, opensIn, statesIn, shownAddress } from "./versions.ts";

export const START_WITHIN_MS = 3 * 60_000;

// How long Doodle waits for the app to answer when its copy is made: the
// address comes with the copy when it does, else the board shows it later.
const ADDRESS_WITHIN_MS = 45_000;

// Whether it runs: the page it opens on, or why not.
export type Runs = { page: string | null; problem: string | null };

// How long its page has to answer once it says where it runs.
const ANSWER_WITHIN_MS = 60_000;

// Started and waited for, without stopping what else runs; where it runs.
export async function running(
  mode: PrototypeMode,
  exploration: string,
  key: string,
): Promise<string> {
  await mode.start(exploration, key);
  const until = Date.now() + START_WITHIN_MS;
  for (;;) {
    const run = mode.runOf(exploration, key);
    if (run.state === "running" && run.url) return run.url;
    if (run.state === "failed" || Date.now() > until)
      throw new Error(run.problem ?? "it took too long");
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

type RunsOn = {
  mode: PrototypeMode;
  exploration: string;
  made: Made;
  // Whether a page answers (the tests give their own).
  answer?: (url: string) => Promise<boolean>;
  within?: number;
};

// The short check before a prototype is called ready: its page answering.
// One that still runs and answers is left as it is (its page reloaded as
// Doodle changed it); one that stopped, crashed or does not answer any more
// is started again (beside whatever else runs). Why not, when it does not.
export async function runsAt(on: RunsOn): Promise<Runs> {
  const { mode, exploration, made } = on;
  const now = mode.runOf(exploration, made.key);
  if (now.state === "running" && now.url) {
    const page = shownAddress(now.url, made);
    if (await (on.answer ?? answers)(page)) return { page, problem: null };
    await mode.stop(exploration, made.key);
  }
  let url: string;
  try {
    url = await running(mode, exploration, made.key);
  } catch (error) {
    return { page: null, problem: messageOf(error) };
  }
  return answering(on, shownAddress(url, made));
}

// Its page, once it answers; why not when it does not in time.
async function answering(on: RunsOn, page: string): Promise<Runs> {
  const answer = on.answer ?? answers;
  const until = Date.now() + (on.within ?? ANSWER_WITHIN_MS);
  for (;;) {
    if (await answer(page)) return { page, problem: null };
    if (Date.now() > until)
      return { page: null, problem: `nothing answered at ${page}` };
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
}

// The page and the states the maker's last words name.
export function heardFrom(
  said: string,
  on: { opens: (page: string) => void; states?: (states: string[]) => void },
): void {
  const page = opensIn(said);
  if (page) on.opens(page);
  const states = statesIn(said);
  if (states) on.states?.(states);
}

// A prototype is changed once the maker is done with it.
export function notWhileMade(run: VersionRun): void {
  if (run.making)
    throw new Refused(
      `Prototype ${run.version} is still being made: change it once it is ready.`,
    );
}

// What each prototype being made does now, for the kobold who talks with
// the team.
export function beingMadeIn(runs: VersionRun[]): string[] {
  return runs
    .filter((run) => run.making)
    .map((run) => {
      const doing = run.activity ? ` (${run.activity})` : "";
      return `${run.version}: being made${doing}`;
    });
}

// The prototypes that run or start, of those named, stopped.
export async function stopRuns(
  mode: PrototypeMode,
  which: (run: VersionRun) => boolean,
): Promise<void> {
  for (const run of mode.view())
    if (which(run) && ["running", "starting"].includes(run.state))
      await mode.stop(run.idea, run.version);
}

// A prototype taken off the board: refused while its maker is on it, else
// what runs of it stops.
export function released(
  mode: PrototypeMode,
  exploration: string,
  key: string,
): void {
  const run = mode.runOf(exploration, key);
  if (run.making)
    throw new Refused(
      `Prototype ${key} is still being made: take it off once it is ready.`,
    );
  if (["running", "starting"].includes(run.state))
    mode.stop(exploration, key).catch(() => {
      // It says on its own run why it did not stop.
    });
}

// Where a prototype runs once it answers; none when it does not in time or
// does not start.
export async function addressWhenUp(
  mode: PrototypeMode,
  [exploration, key]: [string, string],
  made: Made,
  within = ADDRESS_WITHIN_MS,
): Promise<string | null> {
  const until = Date.now() + within;
  let starting = false;
  for (;;) {
    const run = mode.runOf(exploration, key);
    if (run.state === "running" && run.url) return shownAddress(run.url, made);
    starting ||= run.state === "starting";
    // Failed, or stopped again after it started (no start command worked
    // out): it does not come up.
    if (run.state === "failed" || (starting && run.state === "stopped"))
      return null;
    if (Date.now() > until) return null;
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
}
