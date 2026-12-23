// Whether the work a card's branch holds is on main already, though not by the
// card's own pull request: merged through another branch, squashed or picked
// into it. Asked before a card built earlier is built again. A branch that
// never had work of its own (level with main) holds none, so it is not "on
// main"; work main took back out (reverted) is not on it either.

import { run } from "../processes.ts";

const REVERTS = /This reverts commit ([0-9a-f]{40})/g;

export async function workIsOnMain(
  copy: string,
  branch: string,
  main: string,
): Promise<boolean> {
  const git = (...args: string[]) => run("git", ["-C", copy, ...args]);
  const succeeds = (...args: string[]) =>
    git(...args).then(
      () => true,
      () => false,
    );
  const tips: string[] = [];
  for (const ref of [`refs/heads/${branch}`, `refs/remotes/origin/${branch}`]) {
    const tip = await git("rev-parse", "--verify", "--quiet", ref).catch(
      () => "",
    );
    if (tip.trim() !== "") tips.push(tip.trim());
  }
  // The commits main went through itself: a branch whose tip is one of them
  // has added nothing.
  const straight = new Set(
    (await git("rev-list", "--first-parent", main)).split("\n"),
  );
  const reverts = await git(
    "log",
    "--grep=This reverts commit",
    "--format=%B",
    main,
  );
  const reverted = Array.from(
    reverts.matchAll(REVERTS),
    (found) => found[1] ?? "",
  );
  // Whether a reverted commit is the one that brought the tip into main.
  const takenBack = async (tip: string) => {
    for (const commit of reverted)
      if (
        (await succeeds("merge-base", "--is-ancestor", tip, commit)) &&
        !(await succeeds("merge-base", "--is-ancestor", tip, `${commit}^1`))
      )
        return true;
    return false;
  };
  let worked = false;
  for (const tip of tips) {
    if (await succeeds("merge-base", "--is-ancestor", tip, main)) {
      if (await takenBack(tip)) return false;
      worked ||= !straight.has(tip);
      continue;
    }
    // Not merged as it is: on main when merging it would change nothing.
    const merged = await git("merge-tree", "--write-tree", main, tip).catch(
      () => "",
    );
    const onMain = (await git("rev-parse", `${main}^{tree}`)).trim();
    if (merged.split("\n")[0] !== onMain) return false;
    worked ||= !(await succeeds("diff", "--quiet", `${main}...${tip}`));
  }
  return worked;
}
