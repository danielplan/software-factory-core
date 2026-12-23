// Working copies: the factory's own copies of a company's repository, next
// to the owner's checkout, so the owner's files are never touched. Each job
// (a plan, a build, a prototype) works in one, on a branch of its own. All
// copies share one git store; git's lock is waited for, never broken. Files
// git does not keep (pictures, for example) can be linked in from the owner's
// checkout; settings files (.env) never are: a job gets its own.

import { existsSync, mkdirSync, rmSync, symlinkSync } from "node:fs";
import { dirname, join } from "node:path";

import { run } from "../processes.ts";
import { freeBranch, heldElsewhere } from "./free-branch.ts";
import { mergeMain, stillClashing } from "./main-merge.ts";
import { workIsOnMain } from "./on-main.ts";
import { fetchOrigin, latestOf } from "./origin.ts";
import { keepsFiles, linkedToGit, setAside, tellRemade } from "./set-aside.ts";
import { snapshotOf } from "./snapshot.ts";
import {
  changedFiles,
  leftOut,
  settingsFromExamples,
  settingsIn,
  stageAllButSettings,
} from "./settings-files.ts";

export type CopySettings = {
  // The owner's checkout, with the local-only files.
  source: string;
  // Where the factory's working copies live.
  workspaces: string;
  baseBranch: string;
  // Folders git does not keep, linked in from the owner's checkout.
  linked?: string[];
  // The factory's other copies' folders (its prototypes'): a branch one of
  // them holds is freed for this copy. A branch checked out anywhere else
  // (but in `workspaces`) is a person's, and is never taken.
  ownCopies?: string[];
  // Said when a copy that lost its link to git was remade: the copy, and
  // where its old folder was kept. By default a line on the server's log.
  onRemade?: (copy: string, kept: string) => void;
};

// All copies share one git store. Downloading into
// it at the same moment fails on git's lock, so the dashboard server's own downloads wait
// for each other, and one that meets another program's lock tries again.
let gitStoreQueue: Promise<unknown> = Promise.resolve();
function oneAtATime<T>(work: () => Promise<T>): Promise<T> {
  const next = gitStoreQueue.then(work, work);
  gitStoreQueue = next.catch(() => undefined);
  return next;
}

const LOCKED =
  /\.lock'?: File exists|cannot lock ref|Unable to create .*\.lock/;
const TRIES = 5;

export async function retryWhileLocked<T>(
  work: () => Promise<T>,
  wait: (ms: number) => Promise<void> = (ms) =>
    new Promise((done) => setTimeout(done, ms)),
): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await work();
    } catch (error) {
      const locked = error instanceof Error && LOCKED.test(error.message);
      if (!locked || attempt >= TRIES) throw error;
      await wait(attempt * 2000);
    }
  }
}

export class Workspace {
  readonly path: string;
  private settings: CopySettings;

  // name: the copy's folder, one per kind of job ("plans", "builds").
  constructor(settings: CopySettings, name: string) {
    if (!/^[a-z][a-z0-9-]*$/.test(name))
      throw new Error(`"${name}" cannot name a working copy.`);
    this.settings = settings;
    this.path = join(settings.workspaces, name);
  }

  // A clean copy of the latest main branch, for reading only.
  async prepareReadOnly(): Promise<void> {
    await this.download();
    await this.git(
      "checkout",
      "--quiet",
      "--force",
      "--detach",
      await latestOf(this.settings.source, this.settings.baseBranch),
    );
    await this.git("clean", "--quiet", "-fd");
    this.bringLocalFiles();
  }

  // A prototype's branch: continued when this computer has it, otherwise
  // started from origin's when a teammate pushed it (pushBranch), otherwise
  // from the latest main.
  async prepareLocalBranch(branch: string): Promise<void> {
    await this.download();
    const exists = await this.git("branch", "--list", branch);
    if (exists.trim() === "") {
      const pushed = await this.git(
        "branch",
        "--remotes",
        "--list",
        `origin/${branch}`,
      );
      const from = pushed.trim() === "" ? this.settings.baseBranch : branch;
      await this.git(
        "checkout",
        "--quiet",
        "--force",
        "-b",
        branch,
        await latestOf(this.settings.source, from),
      );
    } else await this.git("checkout", "--quiet", "--force", branch);
    await this.git("clean", "--quiet", "-fd");
    this.bringLocalFiles();
  }

  // A branch kept on GitHub (a card's build, the upgrade's): continued from
  // what GitHub has when it is there, otherwise started from the latest main.
  // Work this copy has that GitHub has not yet (a build stopped when the
  // factory closed) is continued as it is, uncommitted changes too; when
  // GitHub's branch went another way, that work is kept on a branch of its
  // own.
  async prepareSharedBranch(branch: string): Promise<void> {
    await this.download();
    await freeBranch(this.path, branch, this.path, this.ownFolders());
    const remote = await this.git(
      "branch",
      "--remotes",
      "--list",
      `origin/${branch}`,
    );
    const onGitHub = remote.trim() !== "";
    if (await this.continuesLocally(branch, onGitHub)) {
      this.bringLocalFiles();
      return;
    }
    const from = onGitHub ? branch : this.settings.baseBranch;
    await this.git(
      "checkout",
      "--quiet",
      "--force",
      "-B",
      branch,
      await latestOf(this.settings.source, from),
    );
    await this.git("clean", "--quiet", "-fd");
    this.bringLocalFiles();
  }

  // Where the branch is checked out outside the factory's own copies (a
  // person works on it there); none when it is not, or nowhere.
  async heldElsewhere(branch: string): Promise<string | null> {
    const from = existsSync(join(this.path, ".git"))
      ? this.path
      : this.settings.source;
    return await heldElsewhere(from, branch, this.path, this.ownFolders());
  }

  private ownFolders(): string[] {
    return [this.settings.workspaces, ...(this.settings.ownCopies ?? [])];
  }

  // Whether the card's branch has work of its own and all of it is on the
  // latest main (on-main.ts), with nothing left uncommitted on it here.
  async workOnMain(branch: string): Promise<boolean> {
    await this.download();
    const current = (await this.git("branch", "--show-current")).trim();
    if (current === branch && (await this.uncommitted()).length > 0)
      return false;
    const main = await latestOf(this.settings.source, this.settings.baseBranch);
    return await workIsOnMain(this.path, branch, main);
  }

  // Brings the latest main into the card's branch before more work on it.
  // Nothing to do when the branch has main already or has uncommitted work
  // (it is merged next time). A clash leaves the merge open for the agent:
  // the files that clash, none when it went in by itself (main-merge.ts).
  async bringInMain(): Promise<string[]> {
    const main = await latestOf(this.settings.source, this.settings.baseBranch);
    return await mergeMain(this.path, main, this.settings.baseBranch);
  }

  // The files a merge left clashing, or with conflict markers the branch
  // brought in (main-merge.ts).
  async clashing(): Promise<string[]> {
    const main = await latestOf(this.settings.source, this.settings.baseBranch);
    return await stillClashing(this.path, main);
  }

  // Gives up a merge the agent could not finish.
  async abortMerge(): Promise<void> {
    await this.succeeds("merge", "--abort");
  }

  // Commits everything as it is, even nothing, and returns the commit.
  async commitAll(message: string): Promise<string> {
    await stageAllButSettings(this.path);
    await this.gitWithoutHooks(
      "commit",
      "--quiet",
      "--allow-empty",
      "-m",
      message,
    );
    return (await this.git("rev-parse", "HEAD")).trim();
  }

  // The files with changes not committed yet (never its settings files);
  // empty when everything is kept on its branch.
  async uncommitted(): Promise<string[]> {
    return await changedFiles(this.path);
  }

  // What the branch changed against the base branch, file by file with how
  // much ("src/a.ts | 12 +++--"); empty when it cannot be told.
  async changes(): Promise<string> {
    try {
      return (
        await this.git("diff", "--stat", `${this.settings.baseBranch}...HEAD`)
      ).trim();
    } catch {
      return "";
    }
  }

  // Puts one commit on GitHub as a branch, replacing what the branch had.
  async pushCommit(commit: string, branch: string): Promise<void> {
    await this.gitWithoutHooks(
      "push",
      "--quiet",
      "--force",
      "origin",
      `${commit}:refs/heads/${branch}`,
    );
  }

  // Shares the copy's branch with the team: pushed to origin as it is, never
  // over a teammate's work (no force). Plain words for why it could not be,
  // or null when it was.
  async pushBranch(branch: string): Promise<string | null> {
    if (!(await this.succeeds("remote", "get-url", "origin")))
      return "the project has no origin to share it through";
    try {
      await this.gitWithoutHooks(
        "push",
        "--quiet",
        "origin",
        `HEAD:refs/heads/${branch}`,
      );
      return null;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return message.replace(/^git .*? failed: /, "");
    }
  }

  // Whether the copy carries on with its own branch: it holds everything
  // GitHub's has, or GitHub has none. When GitHub's went another way, what
  // the copy has of its own, uncommitted changes too, is kept as
  // <branch>-kept-<commit> before it is replaced.
  private async continuesLocally(
    branch: string,
    onGitHub: boolean,
  ): Promise<boolean> {
    if ((await this.git("branch", "--list", branch)).trim() === "")
      return false;
    const current = (await this.git("branch", "--show-current")).trim();
    const github = `origin/${branch}`;
    if (
      onGitHub &&
      !(await this.succeeds("merge-base", "--is-ancestor", github, branch))
    ) {
      await this.keepOwn(branch, github, current === branch);
      return false;
    }
    if (current !== branch) {
      await this.git("checkout", "--quiet", "--force", branch);
      await this.git("clean", "--quiet", "-fd");
    }
    return true;
  }

  private async keepOwn(
    branch: string,
    github: string,
    here: boolean,
  ): Promise<void> {
    const tip = (await this.git("rev-parse", branch)).trim();
    const changed = here && (await this.uncommitted()).length > 0;
    const own = await this.git("rev-list", `${github}..${tip}`);
    if (!changed && own.trim() === "") return;
    await this.git(
      "branch",
      "--force",
      `${branch}-kept-${tip.slice(0, 7)}`,
      changed ? await snapshotOf(this.path, "Not committed yet") : tip,
    );
  }

  private async succeeds(...args: string[]): Promise<boolean> {
    try {
      await this.git(...args);
      return true;
    } catch {
      return false;
    }
  }

  private async download(): Promise<void> {
    await oneAtATime(() =>
      retryWhileLocked(async () => {
        await this.ensure();
        await fetchOrigin(this.settings.source, this.path);
      }),
    );
  }

  private async ensure(): Promise<void> {
    if (await linkedToGit(this.path)) return;
    mkdirSync(this.settings.workspaces, { recursive: true });
    // A copy that lost its link to git is set aside, never deleted: it may
    // hold work that was not committed. Then it is made again as a first copy
    // is. `--force` takes over git's entry for a copy that is gone (set
    // aside or deleted), this one only.
    if (keepsFiles(this.path)) {
      const kept = setAside(this.path, this.settings.workspaces);
      (this.settings.onRemade ?? tellRemade)(this.path, kept);
    }
    await run("git", [
      "-C",
      this.settings.source,
      "worktree",
      "add",
      "--force",
      "--detach",
      this.path,
      await latestOf(this.settings.source, this.settings.baseBranch),
    ]);
  }

  private bringLocalFiles(): void {
    for (const folder of this.settings.linked ?? []) {
      const from = join(this.settings.source, folder);
      const to = join(this.path, folder);
      if (!existsSync(from) || existsSync(to)) continue;
      mkdirSync(dirname(to), { recursive: true });
      symlinkSync(from, to, "junction");
    }
    for (const file of settingsIn(this.path).filter(leftOut))
      rmSync(join(this.path, file), { force: true });
    settingsFromExamples(this.path);
  }

  private async git(...args: string[]): Promise<string> {
    return await run("git", ["-C", this.path, ...args]);
  }

  // A draft (a prototype version): its saving commit and push skip the git
  // hooks (lefthook reads LEFTHOOK=0).
  private async gitWithoutHooks(...args: string[]): Promise<string> {
    return await run("git", ["-C", this.path, ...args], {
      env: { LEFTHOOK: "0" },
    });
  }
}
