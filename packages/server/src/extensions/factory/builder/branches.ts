// The branch a card is built on, and what the builder did put on it.

import { run, stageAllButSettings } from "@software-factory/core";

import { branchOf } from "../../../cards/cards.ts";
import { gitHiccup, Slow } from "../../../refused.ts";
import { CHECKED_COMMIT } from "../../../verify-command.ts";
import { type CodeHostCall, directly } from "./code-host-calls.ts";

// The commit the copy is on: a session that moved it did some work.
export async function headOf(folder: string): Promise<string> {
  return (await run("git", ["-C", folder, "rev-parse", "HEAD"])).trim();
}

// Commits whatever the builder left uncommitted (never a settings file),
// through the repository's own git hooks. Only settings files left over (an
// untracked .env.test) is nothing to commit, not a failure. What the hooks
// said when they refused it; null when it is committed or there was nothing.
export async function commitLeft(
  folder: string,
  message: string,
): Promise<string | null> {
  const git = (...args: string[]) => run("git", ["-C", folder, ...args]);
  if ((await git("status", "--porcelain")).trim() === "") return null;
  await stageAllButSettings(folder);
  if ((await git("diff", "--cached", "--name-only")).trim() === "") return null;
  return await refusal(git("commit", "--quiet", "-m", message));
}

// Puts the copy's work on the card's branch where the code lives, through
// the repository's own git hooks (a pre-push check runs here). Only work
// whose checks pass is pushed. What the hooks said when they refused it;
// null when it is pushed. GitHub not answering the push (an error page, or
// out of reach) is Slow, not a refusal: the card pauses and pushes again
// a little later, instead of the builder fixing work nothing is wrong with.
// With `checked`, the commit the factory's checks ran on: when the copy is
// on that very commit, the hooks before the push are skipped (they would
// only run the checks again); when it moved on (a commit hook changed the
// work), they run, and the factory's own verify checks only what changed
// since that commit.
export async function pushBranch(
  folder: string,
  branch: string,
  checked?: string,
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
        "--force",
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

// The card's work committed and pushed, both through the git hooks; why
// it did not go (pushProblem's words), null when it went. It is called
// right after the checks passed on the copy, so the hooks before the push
// do not run them again, unless the commit hooks changed what was checked
// (then only what changed since is checked). A push GitHub did not answer
// is tried again by `call`, the push alone: the commit is made once, so a
// later try still runs the hooks on work they changed. A push that failed
// for another reason than the hooks (the connection, the code host) is tried
// once more.
export async function publishBranch(
  folder: string,
  card: { number: number; title: string },
  call: CodeHostCall = directly,
): Promise<string | null> {
  const git = (...args: string[]) => run("git", ["-C", folder, ...args]);
  await stageAllButSettings(folder);
  const checkedTree = (await git("write-tree")).trim();
  const checkedOn = await headOf(folder);
  const refused = await commitLeft(
    folder,
    `#${String(card.number)} ${card.title}`,
  );
  if (refused) return `The git hooks refused the commit:\n\n${refused}`;
  const committedTree = (await git("rev-parse", "HEAD^{tree}")).trim();
  const push = () =>
    call(async () =>
      pushBranch(
        folder,
        branchOf(card.number),
        committedTree === checkedTree ? await headOf(folder) : checkedOn,
      ),
    );
  const first = await push();
  if (first === null) return null;
  if (byTheHooks(first)) return pushProblem(first);
  const again = await push();
  return again === null ? null : pushProblem(again, true);
}

// Git's own lines around a refused push: what is left are the hooks' words
// (git shows what a hook prints with them).
const GIT_OWN =
  /^(error: failed to push some refs|To \S|hint:|\s*! \[|Everything up-to-date)/;
// The code host turned the push down, whatever the hooks said.
const HOST_REFUSED = /! \[(remote )?rejected\]/;

function byTheHooks(refused: string): boolean {
  if (HOST_REFUSED.test(refused)) return false;
  return refused
    .split("\n")
    .some((line) => line.trim() !== "" && !GIT_OWN.test(line));
}

// A refused push in words that say who refused it: the git hooks (their
// own words), the code host, or nobody that said why (git's words only),
// so a push that failed for another reason is never taken for a hook's
// verdict and sent to be fixed in the code.
export function pushProblem(refused: string, tried = false): string {
  const twice = tried ? " It was tried twice." : "";
  if (byTheHooks(refused)) return `The git hooks refused it:\n\n${refused}`;
  if (HOST_REFUSED.test(refused))
    return `The code host refused the push, not the git hooks (the checks passed on this computer).${twice} What it said:\n\n${refused}`;
  return `The push did not go through, and no git hook said why (the checks passed on this computer, so there may be nothing to fix in the code).${twice} Git said only:\n\n${refused}`;
}

// After a turn: what the builder left, committed through the git hooks;
// what they refused is told as activity.
export async function commitTurn(
  folder: string,
  card: { number: number; title: string },
  onActivity: (line: string) => void,
): Promise<void> {
  const refused = await commitLeft(
    folder,
    `#${String(card.number)} ${card.title}`,
  );
  if (refused) onActivity(`The git hooks refused the commit: ${refused}`);
}

async function refusal(done: Promise<string>): Promise<string | null> {
  try {
    await done;
    return null;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return message.replace(/^git .*? failed: /, "");
  }
}
