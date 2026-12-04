// What prototype mode (mode.ts) is given: the project, the factory, who
// hears that something changed, where each version's copy is, and what is
// done in a copy before the version starts.

import type { Workspace } from "@software-factory/core";

import type { PrototypeCopy } from "./copies.ts";

export type ModeOptions = {
  project: string;
  // The factory's folder (its company file names the commands).
  root: string;
  onChange: () => void;
  // Where a prototype's copy is (an exploration's prototype of an option).
  copyOf: (idea: string, version: string) => PrototypeCopy;
  // Done in its copy before it starts (the newest main brought in); it
  // never stops the start.
  beforeStart?: (
    idea: string,
    version: string,
    copy: Workspace,
  ) => Promise<void>;
};
