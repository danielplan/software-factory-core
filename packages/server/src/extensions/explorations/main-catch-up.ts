// A prototype starts on the newest main: when the product's main moved on
// since its branch was cut, main is merged into the branch before it
// starts or starts again (as the builder brings in main before its checks),
// never rebased, so nothing already shown changes its history. While Tinker
// changes the prototype or a persona tests it, it waits in their line and
// is done next, the prototype started again on it. When the merge clashes
// it is given up: the prototype starts on its branch as it is, and Doodle
// hears so in one line, kept in the usage log; that main is not tried
// again until it moves on.

import {
  type Exploration,
  type KobbleStore,
  run,
  type Workspace,
} from "@software-factory/core";

import { baseBranchOf } from "../../base-branch.ts";
import { versionWorkspace } from "../../prototypes/copies.ts";
import type { PrototypeMode } from "../../prototypes/mode.ts";
import type { TestsPlug } from "../../plugs/tests.ts";
import { logged } from "../../kobble/logged-store.ts";
import { testingNow } from "./test-wait.ts";
import { prototypeOf } from "./versions.ts";

// What waits in Tinker's line for it.
export const CATCH_UP = "Bring the newest main into the prototype.";

export function catchUpIn(request: string): boolean {
  return request.trim() === CATCH_UP;
}

export type CatchUpOn = {
  project: string;
  store: () => KobbleStore;
  mode: PrototypeMode;
  testing?: () => TestsPlug | null;
  // Put in the line of Tinker's runs and persona tests.
  run: (exploration: Exploration, key: string, request: string) => unknown;
  // Doodle hears a line.
  heard: (exploration: string, line: string) => void;
};

const keyOf = (exploration: string, key: string) => `${exploration}/${key}`;

const succeeds = (folder: string, args: string[]) =>
  run("git", ["-C", folder, ...args]).then(
    () => true,
    () => false,
  );

// The latest main's commit when the copy's branch does not have it yet
// (origin's downloaded first, when there is one); none when it has.
export async function mainNotIn(
  project: string,
  folder: string,
): Promise<string | null> {
  const base = await baseBranchOf(project);
  const origin = await succeeds(folder, ["remote", "get-url", "origin"]);
  if (origin) await succeeds(folder, ["fetch", "--quiet", "origin", base]);
  const main = origin ? `origin/${base}` : base;
  if (await succeeds(folder, ["merge-base", "--is-ancestor", main, "HEAD"]))
    return null;
  return (await run("git", ["-C", folder, "rev-parse", main])).trim();
}

export function notBroughtIn(key: string, clashes: string[]): string {
  const files = clashes.slice(0, 5).join(", ");
  return `the newest main could not be brought into prototype ${key} (${files} clash), so it runs on its own branch as it is`;
}

export class MainCatchUp {
  private readonly on: CatchUpOn;
  // The ones waiting in the line for it, once each.
  private readonly queued = new Set<string>();
  // The main each could not take, not tried again until main moves on.
  private readonly clashed = new Map<string, string>();

  constructor(on: CatchUpOn) {
    this.on = on;
  }

  // Before it starts: main brought in now, or, while Tinker or a test is
  // on it, next in their line. It starts all the same, whatever happens.
  async beforeStart(
    exploration: string,
    key: string,
    workspace: Workspace,
  ): Promise<void> {
    await this.catchUp(exploration, key, workspace).catch(() => undefined);
  }

  private async catchUp(
    exploration: string,
    key: string,
    workspace: Workspace,
  ): Promise<void> {
    const at = keyOf(exploration, key);
    const main = await mainNotIn(this.on.project, workspace.path);
    if (!main || this.clashed.get(at) === main || this.queued.has(at)) return;
    if (this.busy(exploration, key)) {
      const one = this.on.store().get("explorations", exploration);
      if (!one) return;
      this.queued.add(at);
      this.on.run(one, key, CATCH_UP);
      return;
    }
    this.on.mode.set(exploration, key, {
      start: {
        step: "copy",
        line: "Bringing in the newest main",
        since: new Date().toISOString(),
      },
    });
    await this.bringIn(exploration, key, workspace, main);
  }

  // Its turn in the line: brought in, and started again on it when it
  // runs. Busy from the start, as with Tinker: nothing else is made on its
  // copy meanwhile.
  async inLine(exploration: string, key: string): Promise<void> {
    this.queued.delete(keyOf(exploration, key));
    const { mode } = this.on;
    mode.set(exploration, key, {
      making: true,
      activity: "Bringing in the newest main",
      doing: null,
      steps: [],
      problem: null,
    });
    const brought = await this.inLineNow(exploration, key).finally(() => {
      mode.set(exploration, key, { making: false, activity: null });
    });
    if (!brought) return;
    const { state } = mode.runOf(exploration, key);
    if (state !== "running" && state !== "starting") return;
    await mode.stop(exploration, key);
    mode.start(exploration, key).catch(() => undefined);
  }

  private async inLineNow(exploration: string, key: string): Promise<boolean> {
    const { mode, project } = this.on;
    const copy = mode.copyOf(exploration, key);
    const workspace = await versionWorkspace(project, copy);
    const main = await mainNotIn(project, workspace.path);
    if (!main) return false;
    return await this.bringIn(exploration, key, workspace, main);
  }

  // Tinker is on it, a persona tests it, or something waits for it.
  private busy(exploration: string, key: string): boolean {
    if (this.on.mode.runOf(exploration, key).making) return true;
    const made = prototypeOf(this.on.store().board(exploration), key);
    if ((made?.held ?? []).length > 0) return true;
    return testingNow(this.on.testing?.() ?? null, made?.tests ?? []);
  }

  // Merged, and pushed like a version; a clash given up and said. Whether
  // main is in now.
  private async bringIn(
    exploration: string,
    key: string,
    workspace: Workspace,
    main: string,
  ): Promise<boolean> {
    const at = keyOf(exploration, key);
    const clashes = await workspace.bringInMain();
    if (clashes.length === 0) {
      // Not merged: work in the copy not committed (merged next time).
      if (await mainNotIn(this.on.project, workspace.path)) return false;
      this.clashed.delete(at);
      logged(this.on.store(), exploration, () => [
        { event: "main-brought-in", key, main },
      ]);
      await workspace.pushBranch(this.on.mode.copyOf(exploration, key).branch);
      return true;
    }
    await workspace.abortMerge();
    this.clashed.set(at, main);
    const line = notBroughtIn(key, clashes);
    this.on.heard(exploration, line);
    logged(this.on.store(), exploration, () => [
      { event: "main-not-brought-in", key, main, clashes, said: line },
    ]);
    return false;
  }
}
