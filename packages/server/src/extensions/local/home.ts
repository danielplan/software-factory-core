// Where a factory on this computer keeps its code: a bare repository inside
// the project's own git folder (kobble-home.git), which is the project's
// origin. The builder pushes a card's branch there and fetches main from
// there, as it would with GitHub; a merge request is merged there, without
// a working copy (git merge-tree), and the owner's folder takes the new
// main the way it takes merged work from GitHub (Settings › Updates).

import { execFile, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, extname, join } from "node:path";
import { promisify } from "node:util";

import { GIT } from "@software-factory/knowledge-base";

import { Refused } from "../../refused.ts";

const HOME_FOLDER = "kobble-home.git";

// Who signs a merge the factory makes, when git on this computer names
// nobody.
const SIGNER = {
  GIT_AUTHOR_NAME: "Kobble",
  GIT_AUTHOR_EMAIL: "kobble@this-computer",
  GIT_COMMITTER_NAME: "Kobble",
  GIT_COMMITTER_EMAIL: "kobble@this-computer",
};

const exec = promisify(execFile);

// Git's answer, or why it failed (in the error's message).
async function run(
  args: string[],
  env: NodeJS.ProcessEnv = {},
): Promise<string> {
  try {
    const { stdout } = await exec(GIT, args, {
      env: { ...process.env, ...env, GIT_TERMINAL_PROMPT: "0" },
      windowsHide: true,
    });
    return stdout;
  } catch (error) {
    const said = (error as { stderr?: string }).stderr?.trim();
    throw new Error(said || (error as Error).message, { cause: error });
  }
}

const git = (folder: string, ...args: string[]) => run(["-C", folder, ...args]);

async function answers(folder: string, ...args: string[]): Promise<string> {
  try {
    return (await git(folder, ...args)).trim();
  } catch {
    return "";
  }
}

// The project's home, made (and given the project's branch) when it has
// none yet; the project's origin from now on. Refused when the project
// already sends its code somewhere else.
export async function makeHome(project: string): Promise<string> {
  const common = await answers(
    project,
    "rev-parse",
    "--path-format=absolute",
    "--git-common-dir",
  );
  if (!common)
    throw new Refused(
      "This folder is not in git yet. Run `git init` and make a first commit, then connect again.",
    );
  const branch = await answers(project, "symbolic-ref", "--short", "HEAD");
  if (!branch || !(await answers(project, "rev-parse", "--verify", "HEAD")))
    throw new Refused(
      "The project has no commit on a branch yet. Make a first commit, then connect again.",
    );
  const home = join(common, HOME_FOLDER);
  const origin = await answers(project, "config", "--get", "remote.origin.url");
  if (origin && origin !== home)
    throw new Refused(
      `This project already sends its code to ${origin}. A factory on this computer keeps it here only: connect GitHub instead, or remove that origin first (\`git remote remove origin\`).`,
    );
  if (!existsSync(home)) {
    await run([
      "init",
      "--quiet",
      "--bare",
      `--initial-branch=${branch}`,
      home,
    ]);
  }
  if (!origin) await git(project, "remote", "add", "origin", home);
  await git(project, "push", "--quiet", "origin", branch);
  await git(project, "remote", "set-head", "origin", branch);
  await git(project, "branch", "--quiet", `--set-upstream-to=origin/${branch}`);
  return home;
}

// Why the copy does not push to this home, or null when it does.
export async function homeProblem(
  folder: string,
  home: string,
): Promise<string | null> {
  const origin = await answers(folder, "config", "--get", "remote.origin.url");
  if (origin === home) return null;
  const where = origin ? "`" + origin + "`" : "no origin";
  return `The builder's copy pushes to ${where}, not to the factory's home on this computer (${home}). Set the project's origin back (\`git remote set-url origin ${home}\` in the project), then answer here or move the card back to To do.`;
}

// The home's main branch.
export async function homeBranch(home: string): Promise<string> {
  return (await answers(home, "symbolic-ref", "--short", "HEAD")) || "main";
}

async function commitOf(home: string, ref: string): Promise<string> {
  const sha = await answers(home, "rev-parse", "--verify", `${ref}^{commit}`);
  if (!sha) throw new Refused(`There is no ${ref} in the factory's home.`);
  return sha;
}

// The tree of three commits put together, or null when they clash.
async function together(
  home: string,
  ours: string,
  theirs: string,
  base?: string,
): Promise<string | null> {
  try {
    const out = await git(
      home,
      "merge-tree",
      "--write-tree",
      ...(base ? [`--merge-base=${base}`] : []),
      ours,
      theirs,
    );
    return out.split("\n")[0]?.trim() ?? null;
  } catch {
    return null;
  }
}

// Whether the branch clashes with the base branch.
export async function clashes(
  home: string,
  base: string,
  branch: string,
): Promise<boolean> {
  const theirs = await answers(
    home,
    "rev-parse",
    "--verify",
    `${branch}^{commit}`,
  );
  if (!theirs) return false;
  return (await together(home, await commitOf(home, base), theirs)) === null;
}

async function signerEnv(home: string): Promise<NodeJS.ProcessEnv> {
  const named = await answers(home, "var", "GIT_COMMITTER_IDENT");
  return named ? {} : SIGNER;
}

// A commit of this tree on the base branch, moved only from the commit it
// was on (so a push in between is never lost).
async function commitOnto(
  home: string,
  base: string,
  commit: { was: string; tree: string; parents: string[]; message: string },
): Promise<string> {
  const { was, tree, parents, message } = commit;
  const sha = (
    await run(
      [
        "-C",
        home,
        "commit-tree",
        tree,
        ...parents.flatMap((parent) => ["-p", parent]),
        "-m",
        message,
      ],
      await signerEnv(home),
    )
  ).trim();
  await git(home, "update-ref", `refs/heads/${base}`, sha, was);
  return sha;
}

// Merges the branch into the base branch, as a merge commit; its sha.
// Refused when they clash.
export async function mergeBranch(
  home: string,
  base: string,
  branch: string,
  message: string,
): Promise<string> {
  const was = await commitOf(home, base);
  const theirs = await commitOf(home, branch);
  const tree = await together(home, was, theirs);
  if (tree === null)
    throw new Refused(
      `${branch} clashes with ${base}: bring ${base} into it first.`,
    );
  return await commitOnto(home, base, {
    was,
    tree,
    parents: [was, theirs],
    message,
  });
}

// Takes a merge back on the base branch, as a new commit (as `git revert`
// does); its sha. Refused when later work clashes with taking it back.
export async function revertMerge(
  home: string,
  base: string,
  merge: string,
  message: string,
): Promise<string> {
  const was = await commitOf(home, base);
  const before = await commitOf(home, `${merge}^1`);
  const tree = await together(home, was, before, merge);
  if (tree === null)
    throw new Refused(
      "Later work on the main branch builds on this merge, so it cannot be taken back by itself.",
    );
  return await commitOnto(home, base, { was, tree, parents: [was], message });
}

// What a branch brings over the base branch: its commits and the files it
// changes.
export async function whatItBrings(
  home: string,
  base: string,
  branch: string,
): Promise<{ commits: string[]; files: string[] }> {
  const range = `${base}...${branch}`;
  const lines = (text: string) => text.split("\n").filter(Boolean);
  return {
    commits: lines(await answers(home, "log", "--format=%h %s", range)),
    files: lines(await answers(home, "diff", "--stat", range)),
  };
}

// The home's tags that start with these letters.
export async function tagsOf(home: string, start: string): Promise<string[]> {
  return (await answers(home, "tag", "--list", `${start}*`))
    .split("\n")
    .filter(Boolean);
}

const TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
};

// A file on a branch, copied out of the home into a file of its own, with
// its type; null when the branch has no such file.
export function fileOnBranch(
  home: string,
  branch: string,
  path: string,
): { file: string; type: string } | null {
  if (path.includes("..") || branch.startsWith("-")) return null;
  const read = spawnSync(GIT, ["-C", home, "show", `${branch}:${path}`], {
    windowsHide: true,
  });
  if (read.status !== 0) return null;
  const file = join(
    mkdtempSync(join(tmpdir(), "kobble-file-")),
    basename(path),
  );
  writeFileSync(file, read.stdout);
  const type =
    TYPES[extname(path).toLowerCase()] ?? "text/plain; charset=utf-8";
  return { file, type };
}
