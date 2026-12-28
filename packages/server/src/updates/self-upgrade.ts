// Kobble upgrading itself, without a card or the builder: the upgrade needs
// no judgement, so the factory does it as code. In a working copy of its
// own, on the branch kobble/upgrade-<version> from the latest base branch,
// it pins the new release, runs npm install (checking that the new release
// is the one installed) and the new release's
// `software-factory upgrade`, then the project's own `upgrade.after` hook
// (factory-hooks.ts: a team whose git hooks ask for a change-log row writes
// it there), commits, runs the checks of the hook before a push (a failed
// test file runs again alone, upgrade-checks.ts), pushes the checked commit, and opens the pull request for the team to merge. Once
// merged, every computer takes it with its next update (served.ts).
//
// The branch is the same for everyone, so the upgrade is never made twice:
// a pull request already there (another computer, an earlier run) is taken
// as it is, and a push refused because the branch appeared meanwhile ends
// with the pull request someone else opened.

import { stageAllButSettings } from "@software-factory/core";
import { join } from "node:path";

import type { Opening, PullRequest } from "../code-host.ts";
import { type CodeHostCall, codeHostCall } from "../code-host-calls.ts";
import { hookIn, lastLines, runHook } from "../factory-hooks.ts";
import { CORE_PACKAGE, forgetLockedCore, pinCore } from "../pin-core.ts";
import { checkBeforePush, pushBranch } from "../push.ts";
import { packageIn } from "./running-kobble.ts";
import { onlyUnreliable } from "./upgrade-checks.ts";
import { ChecksFailed } from "./upgrade-problem.ts";

// The branch of a version's upgrade, the same on every computer.
export function upgradeBranch(version: string): string {
  return `kobble/upgrade-${version}`;
}

export function upgradeTitle(version: string): string {
  return `Upgrade Kobble to ${version}`;
}

// Where the upgrade is, for the sidebar while it runs.
export type UpgradeStage =
  "copy" | "install" | "upgrade" | "check" | "push" | "open";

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
  // The project's `upgrade.after` hook in the copy, run with the upgrade's
  // versions; none: the copy's factory.json is read and its hook run
  // (factory-hooks.ts).
  hook?: (
    folder: string,
    env: { FACTORY_UPGRADE_FROM: string; FACTORY_UPGRADE_TO: string },
  ) => Promise<string | null>;
  // Stages what changed, settings files left out.
  stage?: (folder: string) => Promise<void>;
  // Kobble's changes between two versions, as a link on the code host that
  // keeps it; none: the body has no link.
  changes?: (from: string, to: string) => string;
  // The Kobble installed in a folder, or null; none: read from its
  // node_modules.
  installed?: (folder: string) => string | null;
  // Tries the push again while the connection drops; none: a few times,
  // with a growing wait.
  call?: CodeHostCall;
  // The project's name, for Kobble's log.
  project?: string;
};

// The version of the Kobble in a folder's node_modules, or null.
export function installedKobble(folder: string): string | null {
  return packageIn(join(folder, "node_modules", CORE_PACKAGE))?.version ?? null;
}

// npm install of the pinned release, then the Kobble it installed checked
// against the pin. The lock file names the old release's commit and npm
// keeps it even after the pin moved, so the core is taken out of the lock
// first and npm fetches the release package.json names; then the lock file
// is made whole. Should another one
// still be installed, the upgrade stops: an old Kobble's upgrade would
// write the old release's files and pin back.
async function installPinned(
  folder: string,
  to: string,
  steps: SelfUpgradeSteps,
): Promise<void> {
  const installed = steps.installed ?? installedKobble;
  forgetLockedCore(folder);
  await steps.run(folder, "npm", ["install", "--no-audit", "--no-fund"]);
  // The lock file made whole: with the old packages still on disk, npm can
  // leave a package the new Kobble needs out of it (content-type in Coval's
  // 0.15.11 upgrade), and every `npm ci` after the merge refuses. Worked out
  // from the lock file alone, it is complete.
  await steps.run(folder, "npm", [
    "install",
    "--package-lock-only",
    "--ignore-scripts",
    "--no-audit",
    "--no-fund",
  ]);
  const now = installed(folder);
  if (now !== to)
    throw new Error(
      `npm install left Kobble ${now ?? "missing"} in the upgrade's copy instead of ${to}, so the upgrade did not run.`,
    );
}

// Commits what the upgrade changed, checks the commit and pushes it to the
// upgrade's branch; when another computer pushed the same branch meanwhile,
// its pull request. The checks run before git connects (GitHub hangs up on
// a connection left silent for minutes), so the push alone is tried again
// when the connection drops.
async function commitAndPush(
  folder: string,
  branch: string,
  to: string,
  steps: SelfUpgradeSteps,
  say: (stage: UpgradeStage) => void,
): Promise<PullRequest | null> {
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
  const { checked, failed } = await checkBeforePush(folder, branch);
  // A check whose failing test files pass alone does not stop the upgrade,
  // as with a card (upgrade-checks.ts).
  if (failed !== null && !(await onlyUnreliable(folder, failed, to, steps)))
    throw new ChecksFailed(failed);
  say("push");
  const call =
    steps.call ?? codeHostCall({ within: null, onActivity: () => undefined });
  try {
    await call(async () => {
      const refused = await pushBranch(folder, branch, checked, {
        force: false,
      });
      if (refused !== null) throw new Error(refused);
    });
    return null;
  } catch (error) {
    // Asking may fail like the push did; the push's words are what counts.
    const theirs = await steps.find(branch).catch(() => null);
    if (theirs) return theirs;
    throw error;
  }
}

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
  await installPinned(folder, to, steps);
  say("upgrade");
  const said = await steps.run(folder, "npx", [
    "--no-install",
    "software-factory",
    "upgrade",
  ]);
  const hooked = await (steps.hook ?? upgradeHook)(folder, {
    FACTORY_UPGRADE_FROM: from,
    FACTORY_UPGRADE_TO: to,
  });
  say("check");
  const theirs = await commitAndPush(folder, branch, to, steps, say);
  if (theirs) return theirs;
  say("open");
  return await steps.open({
    branch,
    base: await steps.baseBranch(),
    title: upgradeTitle(to),
    body: upgradeBody(
      from,
      to,
      hooked === null
        ? said
        : `${said.trimEnd()}\n\nThe project's upgrade.after hook:\n${lastLines(hooked)}`,
      steps.changes?.(from, to) ?? null,
    ),
    draft: false,
  });
}

// The project's `upgrade.after` hook, as the copy's factory.json (the one
// the upgrade just wrote) declares it; what it said, or null without one.
async function upgradeHook(
  folder: string,
  env: { FACTORY_UPGRADE_FROM: string; FACTORY_UPGRADE_TO: string },
): Promise<string | null> {
  const command = hookIn(folder, "upgrade");
  return command
    ? await runHook(folder, command, { ...env, FACTORY_PROJECT: folder })
    : null;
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
