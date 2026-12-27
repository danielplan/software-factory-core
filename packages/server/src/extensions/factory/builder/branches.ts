// The branch a card is built on, and what the builder did put on it.

import { run, stageAllButSettings } from "@software-factory/core";

import { branchOf } from "../../../cards/cards.ts";
import { headOf, pushBranch, refusal } from "../../../push.ts";
import { type CodeHostCall, directly } from "../../../code-host-calls.ts";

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
// what they refused is told as activity, and returned.
export async function commitTurn(
  folder: string,
  card: { number: number; title: string },
  onActivity: (line: string) => void,
): Promise<string | null> {
  const refused = await commitLeft(
    folder,
    `#${String(card.number)} ${card.title}`,
  );
  if (refused) onActivity(`The git hooks refused the commit: ${refused}`);
  return refused;
}
