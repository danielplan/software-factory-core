// The project's `release.after` hook (factory.json, factory-hooks.ts): once
// a release is made, run in a clean copy of the code at its tag, beside the
// factory's other copies, so the owner's checkout and its unfinished work
// play no part. The core publishes its package with it; a product could
// deploy. The release stays made whatever the hook does: the page shows how
// it went, and a failed one can run again.

import { existsSync, rmSync } from "node:fs";
import { basename, dirname, join } from "node:path";

import { run } from "@software-factory/core";

import { hookIn, lastLines, runHook } from "../../factory-hooks.ts";

export type AfterRelease = {
  number: string;
  state: "running" | "done" | "failed";
  // The hook's last lines; none while it runs.
  said: string | null;
};

type Options = {
  project: string;
  // Tells the page that releases changed.
  changed: (what: string) => void;
  // Runs the hook in the copy; none: through the shell (factory-hooks.ts).
  runHook?: typeof runHook;
};

export const tagOfRelease = (number: string) => `v${number}`;

export class ReleaseHook {
  private now: AfterRelease | null = null;
  private readonly options: Options;

  constructor(options: Options) {
    this.options = options;
  }

  // Whether the project declares the hook (its checkout's factory.json).
  declared(): boolean {
    return hookIn(this.options.project, "release") !== null;
  }

  shown(): AfterRelease | null {
    return this.now;
  }

  // Starts the hook for the release, when the project declares one and it
  // is not running already; the page hears when it ends.
  start(number: string): boolean {
    if (!this.declared() || this.now?.state === "running") return false;
    this.now = { number, state: "running", said: null };
    this.options.changed("releases");
    void this.runFor(number).then(
      (said) => {
        this.now = { number, state: "done", said: lastLines(said) };
        this.options.changed("releases");
      },
      (error: unknown) => {
        this.now = {
          number,
          state: "failed",
          said: error instanceof Error ? error.message : String(error),
        };
        this.options.changed("releases");
      },
    );
    return true;
  }

  // The release's code at its tag, in a copy of its own; the hook as that
  // code declares it, run there; the copy removed again.
  private async runFor(number: string): Promise<string> {
    const { project } = this.options;
    const tag = tagOfRelease(number);
    const copy = join(
      dirname(project),
      `${basename(project)}-factory-copies`,
      "release",
    );
    await run("git", [
      "-C",
      project,
      "fetch",
      "--quiet",
      "--force",
      "origin",
      `refs/tags/${tag}:refs/tags/${tag}`,
    ]);
    await removeCopy(project, copy);
    await run("git", [
      "-C",
      project,
      "worktree",
      "add",
      "--quiet",
      "--detach",
      copy,
      tag,
    ]);
    try {
      const command = hookIn(copy, "release");
      if (!command)
        throw new Error(
          `${tag}'s factory.json declares no release.after hook.`,
        );
      return await (this.options.runHook ?? runHook)(copy, command, {
        FACTORY_VERSION: number,
        FACTORY_TAG: tag,
        FACTORY_PROJECT: project,
      });
    } finally {
      await removeCopy(project, copy);
    }
  }
}

async function removeCopy(project: string, copy: string): Promise<void> {
  if (!existsSync(copy)) return;
  try {
    await run("git", ["-C", project, "worktree", "remove", "--force", copy]);
  } catch {
    rmSync(copy, { recursive: true, force: true });
    await run("git", ["-C", project, "worktree", "prune"]);
  }
}
