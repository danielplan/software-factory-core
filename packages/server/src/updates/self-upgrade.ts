// Kobble upgrading itself, without a card or the builder: the upgrade needs
// no judgement, so the factory does it as code. In a working copy of its
// own, on the branch kobble/upgrade-<version> from the latest base branch,
// it pins the new release, runs npm install and the new release's
// `software-factory upgrade`, commits and pushes through the project's git
// hooks, and opens the pull request for the team to merge. Once merged,
// every computer takes it with its next update (served.ts).
//
// The branch is the same for everyone, so the upgrade is never made twice:
// a pull request already there (another computer, an earlier run) is taken
// as it is, and a push refused because the branch appeared meanwhile ends
// with the pull request someone else opened.

import { stageAllButSettings } from "@software-factory/core";

import type { Opening, PullRequest } from "../code-host.ts";
import { pinCore } from "../pin-core.ts";

// The branch of a version's upgrade, the same on every computer.
export function upgradeBranch(version: string): string {
  return `kobble/upgrade-${version}`;
}

export function upgradeTitle(version: string): string {
  return `Upgrade Kobble to ${version}`;
}

// Where the upgrade is, for the sidebar while it runs.
export type UpgradeStage = "copy" | "install" | "upgrade" | "push" | "open";

export type SelfUpgradeSteps = {
  // The pull request from a branch, or null.
  find: (branch: string) => Promise<PullRequest | null>;
  open: (opening: Opening) => Promise<PullRequest>;
  baseBranch: () => Promise<string>;
  // A working copy of the project on the branch, from the latest base
  // branch; its folder.
  copy: (branch: string) => Promise<string>;
  // A command in a folder; it throws with what it said when it fails.
  run: (folder: string, command: string, args: string[]) => Promise<string>;
  // Stages what changed, settings files left out.
  stage?: (folder: string) => Promise<void>;
  // Kobble's changes between two versions, as a link on the code host that
  // keeps it; none: the body has no link.
  changes?: (from: string, to: string) => string;
};

export async function upgradeKobble(
  from: string,
  to: string,
  steps: SelfUpgradeSteps,
  say: (stage: UpgradeStage) => void = () => {},
): Promise<PullRequest> {
  const branch = upgradeBranch(to);
  const before = await steps.find(branch);
  if (before) return before;
  say("copy");
  const folder = await steps.copy(branch);
  pinCore(folder, to);
  say("install");
  await steps.run(folder, "npm", ["install", "--no-audit", "--no-fund"]);
  say("upgrade");
  const said = await steps.run(folder, "npx", [
    "--no-install",
    "software-factory",
    "upgrade",
  ]);
  say("push");
  await (steps.stage ?? stageAllButSettings)(folder);
  // A copy kept from a try that stopped at the push has it committed.
  const staged = await steps.run(folder, "git", [
    "diff",
    "--cached",
    "--name-only",
  ]);
  if (staged.trim() !== "")
    await steps.run(folder, "git", [
      "commit",
      "--quiet",
      "-m",
      upgradeTitle(to),
    ]);
  try {
    await steps.run(folder, "git", [
      "push",
      "--quiet",
      "origin",
      `HEAD:refs/heads/${branch}`,
    ]);
  } catch (error) {
    // Another computer pushed the same branch meanwhile: its pull request.
    const theirs = await steps.find(branch);
    if (theirs) return theirs;
    throw error;
  }
  say("open");
  return await steps.open({
    branch,
    base: await steps.baseBranch(),
    title: upgradeTitle(to),
    body: upgradeBody(from, to, said, steps.changes?.(from, to) ?? null),
    draft: false,
  });
}

export function upgradeBody(
  from: string,
  to: string,
  said: string,
  changes: string | null = null,
): string {
  return [
    `Kobble ${to} is out; this project's factory was on ${from}. Kobble made this upgrade by itself.`,
    "",
    "What `software-factory upgrade` said:",
    "",
    "```",
    said.trim(),
    "```",
    "",
    ...(changes ? [`What changed in Kobble: ${changes}`, ""] : []),
    'Anything under "Needs you" is done on this branch before merging (the upgrade-factory skill helps). Once merged, every computer takes it with its next update.',
  ].join("\n");
}
