// Merging cards tested together on GitHub (code-host.ts: `together`).

import { run } from "@software-factory/core";

import type { Together } from "../../code-host.ts";

type Json = <T>(args: string[]) => Promise<T>;

// A group needs its commits kept on main, so only a merge commit will do.
export async function mergesCommits(json: Json, repository: string) {
  const allowed = await json<{ mergeCommitAllowed?: boolean }>([
    "repo",
    "view",
    repository,
    "--json",
    "mergeCommitAllowed",
  ]);
  return allowed.mergeCommitAllowed === true;
}

// The group goes onto the last request's branch, and that request is merged
// with a merge commit: GitHub then shows the others as merged too, their
// commits being on main. A refusal puts the branch back as it was.
export async function mergeTogether(
  gh: (args: string[]) => Promise<string>,
  repo: string[],
  { folder, head, requests }: Together,
): Promise<void> {
  const last = requests.at(-1);
  if (!last) return;
  const git = (...args: string[]) => run("git", ["-C", folder, ...args]);
  const was = (await git("rev-parse", `origin/${last.branch}`)).trim();
  const to = `refs/heads/${last.branch}`;
  await git("push", "--quiet", "--no-verify", "origin", `${head}:${to}`);
  try {
    await gh([
      "pr",
      "merge",
      String(last.number),
      ...repo,
      "--merge",
      // Not the branch as GitHub saw it before the push.
      "--match-head-commit",
      head,
    ]);
  } catch (error) {
    await git(
      "push",
      "--quiet",
      "--no-verify",
      `--force-with-lease=${to}:${head}`,
      "origin",
      `${was}:${to}`,
    ).catch(() => "");
    throw error;
  }
}
