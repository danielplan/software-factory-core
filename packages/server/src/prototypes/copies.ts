// Where prototypes live, for the `software-factory prototype` command
// (command.ts) and for prototype mode in Kobble (mode.ts): each in its own
// copy of the project's code, a git worktree next to the project in
// `<project>-prototypes/`, so the owner's folder, its branch and its data
// are never touched. A card's prototype is on the branch
// `factory/issue-<number>`; a version of an idea on `factory/<idea>/<key>`.
// What running one means is the project's own: the company file's
// `prototype` commands, run in the copy, which tell them which copy it is
// in FACTORY_* variables.

import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, rmSync } from "node:fs";
import { basename, dirname, join } from "node:path";

import { type Company, readCompany, Workspace } from "@software-factory/core";
import { GIT } from "@software-factory/knowledge-base";

import { baseBranchOf } from "../base-branch.ts";
import { changesIn, unpushedIn } from "../copy-changes.ts";
import { Refused } from "../refused.ts";
import { TRIAL_ENV } from "../feedback/trial-board.ts";

export type PrototypeCopy = {
  // What it is, in words: "card #7", "version B of “wish”".
  name: string;
  branch: string;
  folder: string;
  // What the project's commands are told, besides FACTORY_PROJECT.
  env: Record<string, string>;
};

// The line a start command prints to say where the running prototype is:
// `FACTORY_URL=http://localhost:5301`. The last one counts.
const URL_LINE = /^FACTORY_URL=(https?:\/\/\S+)\s*$/;

export function urlIn(line: string): string | null {
  return URL_LINE.exec(line.trim())?.[1] ?? null;
}

// The line that says where the real backend runs, so what is not mocked
// reaches it: `FACTORY_BACKEND_URL=http://127.0.0.1:5302`. Without one the
// whole backend counts as made up.
const BACKEND_LINE = /^FACTORY_BACKEND_URL=(https?:\/\/\S+)\s*$/;

export function backendIn(line: string): string | null {
  return BACKEND_LINE.exec(line.trim())?.[1] ?? null;
}

// The line that says where a phone on the same network opens it, when it
// can: `FACTORY_PHONE_URL=exp://192.168.1.20:8081` for Expo Go, or an
// http address for a web app. The last one counts.
const PHONE_LINE = /^FACTORY_PHONE_URL=((?:exps?|https?):\/\/\S+)\s*$/;

export function phoneUrlIn(line: string): string | null {
  return PHONE_LINE.exec(line.trim())?.[1] ?? null;
}

// The copies live next to the project, in `<project>-prototypes/`.
export function homeOf(project: string): string {
  return join(dirname(project), `${basename(project)}-prototypes`);
}

export function cardCopy(project: string, number: number): PrototypeCopy {
  const branch = `factory/issue-${String(number)}`;
  const folder = join(homeOf(project), `issue-${String(number)}`);
  return {
    name: `card #${String(number)}`,
    branch,
    folder,
    env: { FACTORY_CARD: String(number), ...envOf(project, branch, folder) },
  };
}

// Whether a folder is a card's copy (`<project>-prototypes/issue-<n>`).
export function cardCopyIn(project: string, path: string): boolean {
  return (
    dirname(path) === homeOf(project) && /^issue-\d+$/.test(basename(path))
  );
}

// The branch of a new version: `factory/<idea>/<key>`, the key in small
// letters (`factory/wish/b`).
export function versionBranch(idea: string, key: string): string {
  return `factory/${idea}/${key.toLowerCase()}`;
}

// A version's copy, in `<project>-prototypes/<idea>/<key>`, on its branch.
export function versionCopy(
  project: string,
  idea: string,
  key: string,
  branch = versionBranch(idea, key),
): PrototypeCopy {
  if (!/^[A-Za-z0-9][\w-]*$/.test(idea))
    throw new Refused(`“${idea}” cannot name an idea's prototypes.`);
  if (!/^[A-Za-z][A-Za-z0-9-]*$/.test(key))
    throw new Refused(`“${key}” cannot name a version.`);
  const folder = join(homeOf(project), idea, key.toLowerCase());
  return {
    name: `version ${key} of “${idea}”`,
    branch,
    folder,
    env: {
      FACTORY_IDEA: idea,
      FACTORY_VERSION: key,
      ...envOf(project, branch, folder),
    },
  };
}

function envOf(project: string, branch: string, folder: string) {
  return {
    FACTORY_BRANCH: branch,
    FACTORY_PROJECT: project,
    FACTORY_COPY: folder,
    // A Kobble started in the copy never reads the owner's list of projects,
    // and sends no feedback to the real board.
    SOFTWARE_FACTORY_HOME: `${folder}-home`,
    ...TRIAL_ENV,
  };
}

// The folders of an idea's copies.
export function ideaCopyFolders(project: string, idea: string): string[] {
  if (!/^[A-Za-z0-9][\w-]*$/.test(idea)) return [];
  const folder = join(homeOf(project), idea);
  if (!existsSync(folder)) return [];
  return readdirSync(folder)
    .map((entry) => join(folder, entry))
    .filter((copy) => existsSync(join(copy, ".git")));
}

// An idea's copies, once it is handed off or dropped: what a copy holds that
// its branch on the code host does not is committed and pushed there first,
// then each copy is taken off git's list of worktrees (its branch stays),
// then the idea's folder goes with what the project's commands left beside
// them (a demo project, say). A copy that cannot be kept that way is never
// removed (decision 0091): it stays, with the idea's folder, and is named in
// what comes back, with why.
export async function removeIdeaCopies(
  project: string,
  idea: string,
): Promise<{ path: string; why: string }[]> {
  if (!/^[A-Za-z0-9][\w-]*$/.test(idea)) return [];
  const folder = join(homeOf(project), idea);
  if (!existsSync(folder)) return [];
  const unkept: { path: string; why: string }[] = [];
  for (const copy of ideaCopyFolders(project, idea)) {
    const why = await keptOnHost(project, copy);
    if (why !== null) {
      unkept.push({ path: copy, why });
      continue;
    }
    try {
      git(project, ["worktree", "remove", "--force", copy]);
    } catch {
      // Removed with the folder below; prune forgets it.
    }
  }
  if (unkept.length > 0) return unkept;
  rmSync(folder, { recursive: true, force: true });
  try {
    git(project, ["worktree", "prune"]);
  } catch {
    // Nothing to forget.
  }
  return [];
}

// Puts what the copy holds on its branch on the code host (a project without
// an origin: on its own branch). Null when it is all there; else why not.
async function keptOnHost(
  project: string,
  copy: string,
): Promise<string | null> {
  try {
    const workspace = new Workspace(
      {
        source: project,
        workspaces: dirname(copy),
        baseBranch: await baseBranchOf(project),
      },
      basename(copy),
    );
    const changed = await changesIn(copy);
    if (!changed && !(await unpushedIn(copy))) return null;
    const branch = git(copy, ["branch", "--show-current"]).trim();
    if (branch === "") return "it holds work on no branch";
    if (changed)
      await workspace.commitAll(
        `Kept before the copy of ${branch} was taken away`,
      );
    if (!(await unpushedIn(copy))) return null;
    const why = await workspace.pushBranch(branch);
    return why === null
      ? null
      : `its work could not be pushed to ${branch} (${why.split("\n")[0] ?? why})`;
  } catch (error) {
    const said = error instanceof Error ? error.message : String(error);
    return `its work could not be saved (${said.split("\n")[0] ?? said})`;
  }
}

// Why git could not make a copy, in plain words: the two a new project
// meets (no git yet, no base branch yet), else git's own last line without
// the command and folder in front of it.
export function copyProblem(message: string, baseBranch: string): string {
  if (/not a git repository/i.test(message))
    return "the project folder is not a git repository yet. Someone on the team sets it up with git and a first commit.";
  if (
    /invalid reference|unknown revision|not a valid object name/i.test(message)
  )
    return `the project has no “${baseBranch}” branch to start from yet. Someone on the team makes a first commit on it.`;
  const last = message.trim().split("\n").at(-1) ?? message;
  return last.replace(/^git .*? failed: /, "").replace(/^fatal: /, "");
}

export function companyOf(root: string): Company {
  const read = readCompany(join(root, "factory.json"));
  if ("problem" in read) throw new Refused(read.problem);
  return read.company;
}

export function git(cwd: string, args: string[]): string {
  const result = spawnSync(GIT, args, { cwd, encoding: "utf8" });
  if (result.error) throw result.error;
  if (result.status !== 0)
    throw new Refused(
      `git ${args.slice(0, 2).join(" ")} failed: ${(result.stderr || result.stdout).trim()}`,
    );
  return result.stdout;
}

// One word for a shell, so an option with spaces or quotes stays one option.
export function shellWord(word: string): string {
  return `'${word.replaceAll("'", "'\\''")}'`;
}

// The words a project's command is said with, for the person.
export const NO_START =
  'Nothing starts in it: name the project\'s start command in factory.json ("prototype": { "start": "…" }).';
