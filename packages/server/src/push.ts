// The one way the factory pushes a branch of its own (a card's, or its
// upgrade's), and the checks of the hook before a push run ahead of it.

import { run } from "@software-factory/core";

import { gitHiccup, Slow } from "./refused.ts";
import { CHECKED_COMMIT } from "./verify-command.ts";

// The commit the copy is on: a session that moved it did some work.
export async function headOf(folder: string): Promise<string> {
  return (await run("git", ["-C", folder, "rev-parse", "HEAD"])).trim();
}

// Puts the copy's commit on the branch where the code lives, through the
// repository's own git hooks (a pre-push check runs here). Only work whose
// checks pass is pushed. What the hooks said when they refused it; null
// when it is pushed. GitHub not answering the push (an error page, out of
// reach, or hanging up) is Slow, not a refusal: it is pushed again a little
// later, instead of work nothing is wrong with being fixed.
// With `checked`, the commit the factory's checks ran on: when the copy is
// on that very commit, the hooks before the push are skipped (they would
// only run the checks again); when it moved on (a commit hook changed the
// work), they run, and the factory's own verify checks only what changed
// since that commit. `force` (a card's branch is the factory's alone)
// replaces what the branch holds.
export async function pushBranch(
  folder: string,
  branch: string,
  checked?: string,
  { force = true }: { force?: boolean } = {},
): Promise<string | null> {
  const same = checked !== undefined && checked === (await headOf(folder));
  const refused = await refusal(
    run(
      "git",
      [
        "-C",
        folder,
        "push",
        "--quiet",
        ...(force ? ["--force"] : []),
        ...(same ? ["--no-verify"] : []),
        "origin",
        `HEAD:refs/heads/${branch}`,
      ],
      checked ? { env: { [CHECKED_COMMIT]: checked } } : {},
    ),
  );
  if (refused !== null && gitHiccup(refused)) throw new Slow(refused);
  return refused;
}

// Git runs an alias with its own shell, on every computer, and hands it the
// input: the hook before a push, as `git push` would start it. (`git hook
// run --to-stdin` needs git 2.40, newer than some computers have.)
const PRE_PUSH = `!hook="$(git rev-parse --git-path hooks/pre-push)"; [ ! -x "$hook" ] || "$hook" origin "$(git remote get-url --push origin)" 2>&1`;

// Runs the hook before a push on the copy's commit, without connecting:
// the commit it ran on, to push as checked, and what it said when it
// failed (null when it passed).
export async function checkBeforePush(
  folder: string,
  branch: string,
): Promise<{ checked: string; failed: string | null }> {
  const checked = await headOf(folder);
  // What git hands the hook for a branch the code host does not have yet.
  const pushing = `HEAD ${checked} refs/heads/${branch} ${"0".repeat(40)}\n`;
  const failed = await refusal(
    run(
      "git",
      [
        "-C",
        folder,
        "-c",
        `alias.kobble-pre-push=${PRE_PUSH}`,
        "kobble-pre-push",
      ],
      { input: pushing, env: { [CHECKED_COMMIT]: "" } },
    ),
  );
  return { checked, failed };
}

// What a git command said when it failed; null when it did not.
export async function refusal(done: Promise<string>): Promise<string | null> {
  try {
    await done;
    return null;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return message.replace(/^git .*? failed: /, "");
  }
}
