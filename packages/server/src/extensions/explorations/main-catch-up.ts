// A prototype starts on the newest main: when the product's main moved on
// since its branch was cut, main is merged into the branch before it
// starts or starts again (as the builder brings in main before its checks),
// never rebased, so nothing already shown changes its history. While Doodle
// builds the prototype or a persona tests it, it is left for the next
// start. When the merge clashes
// it is given up: the prototype starts on its branch as it is, and Doodle
// hears so in one line, kept in the usage log; that main is not tried
// again until it moves on.

import { type KobbleStore, run, type Workspace } from "@software-factory/core";

import { baseBranchOf } from "../../base-branch.ts";
import type { PrototypeMode } from "../../prototypes/mode.ts";
import type { TestsPlug } from "../../plugs/tests.ts";
import { logged } from "../../kobble/logged-store.ts";
import { testingNow } from "./test-wait.ts";
import { prototypeOf } from "./versions.ts";

export type CatchUpOn = {
  project: string;
  store: () => KobbleStore;
  mode: PrototypeMode;
  testing?: () => TestsPlug | null;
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
  // The main each could not take, not tried again until main moves on.
  private readonly clashed = new Map<string, string>();

  constructor(on: CatchUpOn) {
    this.on = on;
  }

  // Before it starts: main brought in now, or, while Doodle builds it or a
  // test is on it, left for the next start. It starts all the same,
  // whatever happens.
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
    if (!main || this.clashed.get(at) === main) return;
    if (this.busy(exploration, key)) return;
    this.on.mode.set(exploration, key, {
      start: {
        step: "copy",
        line: "Bringing in the newest main",
        since: new Date().toISOString(),
      },
    });
    await this.bringIn(exploration, key, workspace, main);
  }

  // Doodle builds it, or a persona tests it.
  private busy(exploration: string, key: string): boolean {
    if (this.on.mode.runOf(exploration, key).making) return true;
    const made = prototypeOf(this.on.store().board(exploration), key);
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
