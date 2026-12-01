// The builder's pull requests on GitHub, through the GitHub CLI: found by
// their branch (open, merged or closed), opened (once the checks pass),
// changed (back to a draft while new changes fail them), merged (merge on
// green), and everything said on one (its comments, its reviews and the comments on its lines),
// oldest first.

import type {
  Message,
  Opening,
  PullRequest,
  PullRequests,
} from "../../code-host.ts";
import { answer, type Cli } from "../../github-cli.ts";

type Json = <T>(args: string[]) => Promise<T>;
type Author = { login: string } | null;

export function githubPullRequests(cli: Cli, repository: string): PullRequests {
  const gh = async (args: string[]) => answer(await cli.run(args));
  const json: Json = async <T>(args: string[]) =>
    JSON.parse(await gh(args)) as T;
  const repo = ["--repo", repository];
  const find = async (branch: string) => {
    const found = await json<
      (PullRequest & { isDraft: boolean; mergeable?: string })[]
    >([
      "pr",
      "list",
      ...repo,
      "--head",
      branch,
      "--state",
      "all",
      "--json",
      "number,url,state,isDraft,mergeable",
    ]);
    const first = found[0];
    return first
      ? {
          number: first.number,
          url: first.url,
          state: first.state,
          draft: first.isDraft,
          conflicting: first.mergeable === "CONFLICTING",
        }
      : null;
  };
  return {
    baseBranch: () => defaultBranch(gh, repository),
    find,
    open: async (opening) => {
      await gh(createArgs(repo, opening));
      const made = await find(opening.branch);
      if (!made) throw new Error("GitHub did not show the new pull request.");
      return made;
    },
    update: async (number, body, draft) => {
      if (body !== null)
        await gh(["pr", "edit", String(number), ...repo, "--body", body]);
      await gh([
        "pr",
        "ready",
        String(number),
        ...repo,
        ...(draft ? ["--undo"] : []),
      ]).catch(() => "");
    },
    comment: async (number, text) => {
      await gh(["pr", "comment", String(number), ...repo, "--body", text]);
    },
    said: (number) => saidOn(json, repository, number),
    merge: (number) => merge(gh, json, [String(number), ...repo]),
  };
}

// Merges the pull request the first way the repository allows; the commit
// that merged it.
async function merge(
  gh: (args: string[]) => Promise<string>,
  json: Json,
  which: string[],
): Promise<string> {
  await mergeAllowed(gh, which);
  const merged = await json<{ mergeCommit: { oid: string } | null }>([
    "pr",
    "view",
    ...which,
    "--json",
    "mergeCommit",
  ]);
  if (!merged.mergeCommit)
    throw new Error("GitHub did not say which commit merged it.");
  return merged.mergeCommit.oid;
}

// A repository may allow only some ways of merging: a merge commit first,
// then a squash, then a rebase; the last refusal when none is allowed.
async function mergeAllowed(
  gh: (args: string[]) => Promise<string>,
  which: string[],
): Promise<void> {
  let refused: unknown = null;
  for (const way of ["--merge", "--squash", "--rebase"]) {
    try {
      await gh(["pr", "merge", ...which, way]);
      return;
    } catch (error) {
      refused = error;
    }
  }
  throw refused;
}

async function defaultBranch(
  gh: (args: string[]) => Promise<string>,
  repository: string,
): Promise<string> {
  const name = await gh([
    "repo",
    "view",
    repository,
    "--json",
    "defaultBranchRef",
    "--jq",
    ".defaultBranchRef.name",
  ]);
  return name.trim() || "main";
}

function createArgs(repo: string[], opening: Opening): string[] {
  return [
    "pr",
    "create",
    ...repo,
    "--head",
    opening.branch,
    "--base",
    opening.base,
    "--title",
    opening.title,
    "--body",
    opening.body,
    ...(opening.draft ? ["--draft"] : []),
  ];
}

// Everything said on a pull request, oldest first.
async function saidOn(
  json: Json,
  repository: string,
  number: number,
): Promise<Message[]> {
  const viewed = await json<{
    comments: { author: Author; body: string; createdAt: string }[];
    reviews: { author: Author; body: string; submittedAt: string }[];
  }>([
    "pr",
    "view",
    String(number),
    "--repo",
    repository,
    "--json",
    "comments,reviews",
  ]);
  const lines = await json<
    { user: Author; body: string; created_at: string; path?: string }[]
  >(["api", `repos/${repository}/pulls/${String(number)}/comments`]);
  const message = (author: Author, body: string, at: string): Message => ({
    author: author?.login ?? "",
    body,
    at,
    where: "pull request",
  });
  return [
    ...viewed.comments.map((c) => message(c.author, c.body, c.createdAt)),
    ...viewed.reviews
      .filter((r) => r.body.trim() !== "")
      .map((r) => message(r.author, r.body, r.submittedAt)),
    ...lines.map((c) =>
      message(c.user, c.path ? `(${c.path}) ${c.body}` : c.body, c.created_at),
    ),
  ].sort((a, b) => a.at.localeCompare(b.at));
}
