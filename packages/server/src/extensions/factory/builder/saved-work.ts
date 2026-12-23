// A card's work that is not on its branch where the code lives yet, saved
// there all the same each time its build stops, so any computer can carry on
// with it: one commit with everything in the copy (core snapshot.ts), its
// parent the commit the copy is on, on the card's own ref (card-refs.ts). It
// is no branch: decision 0007 holds, only work whose checks pass is pushed
// on the card's branch. It goes once the branch where the code lives has
// everything.

import { putBack, run, snapshotOf, Workspace } from "@software-factory/core";

import { branchOf } from "../../../cards/cards.ts";
import { CardRefs, type Signed, signed } from "./card-refs.ts";
import { SavedMarks } from "./saved-marks.ts";

type Copy = Pick<Workspace, "path" | "uncommitted">;

export class SavedWork {
  private readonly refs: CardRefs;
  private readonly by: () => Signed;

  constructor(project: string, by: () => Signed) {
    this.refs = new CardRefs(project, "saved");
    this.by = by;
  }

  // Saves what the copy holds that the code host does not; when that is
  // nothing, what this copy saved before goes. False when the work stays in
  // the copy only: what is saved now is not what this copy last put back or
  // wrote (saved-marks.ts), so it may be newer, and is never touched.
  async save(copy: Copy, number: number): Promise<boolean> {
    const marks = new SavedMarks(copy.path);
    const saved = await this.refs.at(number);
    const known = await marks.know(saved);
    if (!(await holdsOwnWork(copy))) {
      if (saved && known && (await this.refs.move(number, saved, null)))
        await marks.clear();
      return true;
    }
    if (!known) return false;
    const title = `Work on card #${String(number)}, not finished yet`;
    const made = await snapshotOf(copy.path, signed(title, this.by()));
    await marks.next(made);
    if (!(await this.refs.move(number, saved, made))) return false;
    await marks.set(made);
    return true;
  }

  // Before a copy that is not on the card's branch is put on it: it knows
  // nothing of the card's saved work until that is put back (restore). Work
  // still in it is kept on a branch of this computer.
  async startOver(copy: Copy, number: number): Promise<void> {
    if (await holdsOwnWork(copy))
      await keep(
        copy.path,
        branchOf(number),
        await snapshotOf(copy.path, "Left in the copy"),
      );
    await new SavedMarks(copy.path).clear();
  }

  // Puts the card's saved work in its copy, which is on the card's branch.
  // `carriedOn`: the copy was on it already, so when it knows what is saved,
  // what it holds now is newer. What the copy holds itself, when it is
  // replaced, is kept on a branch of this computer.
  async restore(copy: Copy, number: number, carriedOn: boolean): Promise<void> {
    const marks = new SavedMarks(copy.path);
    const saved = await this.refs.at(number);
    if (saved === null) {
      await marks.clear();
      return;
    }
    if (carriedOn && (await marks.know(saved))) return;
    const { builder } = await this.refs.says(saved);
    const mine = builder === this.by().builder;
    const branch = branchOf(number);
    if (await movedOn(copy.path, saved, branch, mine)) {
      await keep(copy.path, branch, saved);
      await marks.set(saved);
      return;
    }
    const own = await snapshotOf(copy.path, "Replaced by newer saved work");
    if (await adds(copy, own, saved)) await keep(copy.path, branch, own);
    await putBack(copy.path, saved, branch);
    // Only now: stopped before this, the copy never moves what is saved.
    await marks.set(saved);
    // From now on it is this factory's, and this copy is the newest.
    if (!mine) await this.save(copy, number);
  }
}

// Whether the copy holds anything the code host does not: changes not
// committed (installed packages never count), or commits not pushed. A
// project without an origin has its commits on its own branches.
export async function holdsOwnWork(copy: Copy): Promise<boolean> {
  const changed = (await copy.uncommitted()).filter(
    (file) => !/(^|\/)node_modules(\.cloning)?(\/|$)/.test(file),
  );
  if (changed.length > 0) return true;
  const git = (...args: string[]) => run("git", ["-C", copy.path, ...args]);
  const known = await git("remote", "get-url", "origin").then(
    () => "--remotes=origin",
    () => "--branches",
  );
  return (await git("rev-list", "-1", "HEAD", "--not", known)).trim() !== "";
}

// Whether the card's branch went on, or another way, after the work was
// saved: where the code lives, or here when this factory saved it.
async function movedOn(
  folder: string,
  saved: string,
  branch: string,
  mine: boolean,
): Promise<boolean> {
  const git = (...args: string[]) =>
    run("git", ["-C", folder, ...args]).then(
      (out) => out.trim(),
      () => null,
    );
  const base = `${saved}^`;
  const pushed = await git(
    "rev-parse",
    "--verify",
    "--quiet",
    `origin/${branch}`,
  );
  if (
    pushed &&
    (await git("merge-base", "--is-ancestor", pushed, base)) === null
  )
    return true;
  const more = await git("rev-list", "-1", `${base}..${branch}`);
  const less = await git("rev-list", "-1", `${branch}..${base}`);
  return mine && more !== "" && less === "";
}

// Whether the copy's own work has anything the saved work has not.
async function adds(copy: Copy, own: string, saved: string): Promise<boolean> {
  const git = (...args: string[]) => run("git", ["-C", copy.path, ...args]);
  const commits = await git("rev-list", "-1", "HEAD", "--not", saved);
  return commits.trim() !== "" || (await copy.uncommitted()).length > 0
    ? (await git("diff", "--name-only", own, saved)).trim() !== ""
    : false;
}

// Kept on a branch of this computer, never thrown away.
async function keep(folder: string, branch: string, work: string) {
  const name = `${branch}-kept-${work.slice(0, 7)}`;
  await run("git", ["-C", folder, "branch", "--force", name, work]);
}
