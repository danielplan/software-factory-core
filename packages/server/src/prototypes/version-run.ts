// What prototype mode (mode.ts) knows of a version: whether it runs, where,
// and what it is doing.

import type { DoingKind } from "@software-factory/core";

import type { Qr } from "../qr.ts";
import type { MockList } from "./mock-list.ts";

export type RunState = "stopped" | "starting" | "running" | "failed";

// A version as prototype mode knows it now.
export type VersionRun = {
  idea: string;
  version: string;
  state: RunState;
  // Being made by the kobold now: it may run meanwhile, and the page
  // reloads as the kobold changes it.
  making: boolean;
  // Where it runs, once the start command said so.
  url: string | null;
  // Where a phone on the same network opens it (Expo Go, or a browser),
  // with the address as a QR code for the phone's camera; once the start
  // command said so (FACTORY_PHONE_URL=…), none otherwise.
  phone: { url: string; qr: Qr } | null;
  // The same for each of its variants (?variant=B), when it has several:
  // each variant has a box of its own on the board.
  phones?: Record<string, { url: string; qr: Qr }>;
  // The phones that follow the board now (opened from one of these
  // addresses), and the variant they show; none while no phone does.
  phoneLink?: { shows: string | null; phones: string[] };
  // The situation it runs in, when the project names situations for its
  // prototype (`prototype.situations`): the key its reset command was last
  // told in FACTORY_SITUATION; none before one was picked or without any.
  situation?: string;
  // The situation its data is being made for, while it starts again for a
  // switch (then `situation` is still the one it showed); it becomes
  // `situation` when it runs.
  switching?: string;
  // What is not real in it, while it runs (mock-list.ts).
  mocks?: MockList;
  // What Doodle says it is doing, and did, to the running app (run_app).
  said?: { doing?: string; done?: string };
  // The situations its own copy of the code knows (an older branch may know
  // none: its demo ignores FACTORY_SITUATION); all of the project's when not
  // told yet.
  knows?: string[];
  // What the kobold is doing while it makes it, in a few words (for the
  // kobold who talks with the team), the kind of that action (for the page,
  // which words it), and since when it makes it.
  activity: string | null;
  doing: DoingKind | null;
  since: string | null;
  // What the kobold did while it made it, oldest first: its trace.
  steps: string[];
  // Why it stopped or could not start (the first line of its start's
  // output that says what went wrong), or what is odd about it.
  problem: string | null;
  // The last lines its start command printed when it failed or crashed
  // (up to 40), for Show more and for the kobolds; none otherwise.
  output: string[];
  // Why Doodle's build could not work out how to start the app, in plain words
  // (the project has no start command); none otherwise.
  startProblem: string | null;
  // While it starts: the step it is on (its copy of the code made, Doodle's build
  // working out how to start the app when the project has no start command,
  // then the start command running), the start command's latest line, and
  // since when.
  start: {
    step: "copy" | "setup" | "command";
    line: string | null;
    since: string;
  } | null;
};

// A version not seen yet: stopped, doing nothing.
export function stoppedRun(idea: string, version: string): VersionRun {
  return {
    idea,
    version,
    state: "stopped",
    making: false,
    url: null,
    phone: null,
    activity: null,
    doing: null,
    since: null,
    steps: [],
    problem: null,
    output: [],
    startProblem: null,
    start: null,
  };
}

// The card's usual starting state, from the copy being made.
export function startingNow(): Partial<VersionRun> {
  return {
    state: "starting",
    url: null,
    phone: null,
    problem: null,
    startProblem: null,
    start: { step: "copy", line: null, since: new Date().toISOString() },
  };
}
