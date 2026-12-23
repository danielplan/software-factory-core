// The copy a card's "Try it" runs: the card's branch, as the pull request has
// it, in a copy of its own beside the project's prototype copies, with the
// project's installed packages. Never the owner's folder, branch or data. The
// copy is detached, so it never holds the branch the builder's copies need.

import { existsSync, readdirSync, rmSync } from "node:fs";
import { basename, dirname, join } from "node:path";

import {
  type Available,
  run,
  settingsFromExamples,
} from "@software-factory/core";
import { GIT } from "@software-factory/knowledge-base";

import { branchOf } from "../../../cards/cards.ts";
import { roomProblem, shortOfRoom } from "../../../disk-room.ts";
import { homeOf } from "../../../prototypes/copies.ts";
import { bringPackages } from "../../../prototypes/packages.ts";
import { tidyUnusedCopies } from "../../../prototypes/upkeep.ts";
import { Refused } from "../../../refused.ts";
import { installProblem } from "../builder/install.ts";
import { stopLeftovers } from "../builder/leftovers.ts";
import { readyCopy } from "../builder/shared-builds.ts";

export type TryCopy = { folder: string; commit: string };

// Where card N's copy is: `try-<N>`, the folders its products make beside it
// (their data, a demo project) start with `try-<N>-`.
export const tryFolder = (project: string, number: number) =>
  join(homeOf(project), `try-${String(number)}`);

// The card's version: what its pull request has on the code host (this
// computer's branch when the host has none).
async function versionOf(project: string, number: number): Promise<string> {
  const branch = branchOf(number);
  // Git never asks for a password here: a host it cannot reach is no host.
  await run(GIT, ["-C", project, "fetch", "origin", branch], {
    env: { GIT_TERMINAL_PROMPT: "0" },
  }).catch(() => "");
  for (const ref of [`refs/remotes/origin/${branch}`, `refs/heads/${branch}`]) {
    const found = await run(GIT, [
      "-C",
      project,
      "rev-parse",
      "--verify",
      "--quiet",
      ref,
    ]).catch(() => "");
    if (found.trim()) return found.trim();
  }
  throw new Refused(
    `The card's version (the branch ${branch}) is not there to try: it was not pushed yet.`,
  );
}

// Makes the copy at the card's version, packages and builds ready. `step`
// says what it does now. What fails is said in words (Refused).
export async function makeTryCopy(
  project: string,
  number: number,
  tools: {
    available: Available;
    step: (step: "copy" | "packages") => void;
    onActivity: (line: string) => void;
    free?: () => number;
  },
): Promise<TryCopy> {
  const folder = tryFolder(project, number);
  tools.step("copy");
  // What an earlier try left running would hold this one's ports.
  await stopLeftovers(folder);
  const version = await versionOf(project, number);
  const short = await shortOfRoom({
    folder: homeOf(project),
    ...(tools.free ? { free: tools.free } : {}),
    tidy: () => tidyUnusedCopies(project),
  });
  if (short !== null)
    throw new Refused(
      `The copy of card #${String(number)} could not be made: ${roomProblem(short)}`,
    );
  await checkout(project, number, version);
  const commit = (await run(GIT, ["-C", folder, "rev-parse", "HEAD"])).trim();
  if (commit !== version)
    throw new Refused(
      `The copy is not at the card's version (it is at ${commit.slice(0, 7)}, the card has ${version.slice(0, 7)}), so it is not started.`,
    );
  tools.step("packages");
  await bringPackages(project, folder);
  settingsFromExamples(folder);
  const ready = await readyCopy(folder, {
    available: tools.available,
    onActivity: tools.onActivity,
  });
  if (!ready.ok)
    throw new Refused(
      `Installing the packages of the card's version failed:\n\n${installProblem(ready.output)}`,
    );
  return { folder, commit };
}

// The copy taken away, with what its products made beside it. Nothing of the
// owner's is named here: only `try-<N>` and `try-<N>-…` in the copies' folder.
export async function removeTryCopy(
  project: string,
  number: number,
): Promise<void> {
  const folder = tryFolder(project, number);
  await stopLeftovers(folder);
  try {
    await run(GIT, ["-C", project, "worktree", "remove", "--force", folder]);
  } catch {
    rmSync(folder, { recursive: true, force: true });
    await run(GIT, ["-C", project, "worktree", "prune"]).catch(() => "");
  }
  const home = dirname(folder);
  if (!existsSync(home)) return;
  const own = `${basename(folder)}-`;
  for (const name of readdirSync(home))
    if (name.startsWith(own))
      rmSync(join(home, name), { recursive: true, force: true });
}

// The copy at the version: made, or, when it is there, brought to it. A
// copy that cannot be made is not left half made.
async function checkout(
  project: string,
  number: number,
  version: string,
): Promise<void> {
  const folder = tryFolder(project, number);
  try {
    if (existsSync(join(folder, ".git")))
      await run(GIT, [
        "-C",
        folder,
        "checkout",
        "--detach",
        "--force",
        version,
      ]);
    else
      await run(GIT, [
        "-C",
        project,
        "worktree",
        "add",
        "--detach",
        folder,
        version,
      ]);
  } catch (error) {
    await removeTryCopy(project, number);
    const said = error instanceof Error ? error.message : String(error);
    throw new Refused(
      `The copy of card #${String(number)} could not be made: ${said.trim().split("\n").at(-1) ?? said}`,
    );
  }
}
