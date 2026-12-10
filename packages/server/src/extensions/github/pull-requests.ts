// The builder's pull requests on GitHub, through the GitHub CLI: found by
// their branch (open, merged or closed), opened (once the checks pass),
// changed (back to a draft while new changes fail them), merged (merge on
// green), and everything said on one (its comments, its reviews and the comments on its lines),
// oldest first. A reading of the board looks up many cards' pull requests:
// they come from one listing of the repository's newest ones, and what was
// said on one is read again only once it changed, so the factory asks
// GitHub little (several factories share one account's hourly limit).

import type {
  Message,
  Opening,
  PullRequest,
  PullRequests,
} from "../../code-host.ts";
import { answer, type Cli } from "../../github-cli.ts";

type Json = <T>(args: string[]) => Promise<T>;
type Author = { login: string } | null;

// A pull request as one listing of the repository's gives it.
type Listed = PullRequest & { branch: string; changedAt: string };

// How long one listing of the repository's pull requests answers every
// look-up: a reading of the board looks up each card's, so they share it.
export const LISTING_FRESH_MS = 30_000;
// The pull requests one listing reads, newest first: a card's pull request
// older than these is looked up on its own.
const LISTED = 100;

export function githubPullRequests(
  cli: Cli,
  repository: string,
  now: () => number = Date.now,
): PullRequests {
  const gh = async (args: string[]) => answer(await cli.run(args));
  const json: Json = async <T>(args: string[]) =>
    JSON.parse(await gh(args)) as T;
  const repo = ["--repo", repository];
  const look = lookUps(json, repository, now);
  return {
    baseBranch: () => defaultBranch(gh, repository),
    find: look.find,
    open: async (opening) => {
      await look.changing(gh(createArgs(repo, opening)));
      const made = await look.findOne(opening.branch);
      if (!made) throw new Error("GitHub did not show the new pull request.");
      return made;
    },
    update: async (number, body, draft) => {
      if (body !== null)
        await look.changing(
          gh(["pr", "edit", String(number), ...repo, "--body", body]),
        );
      await look
        .changing(
          gh([
            "pr",
            "ready",
            String(number),
            ...repo,
            ...(draft ? ["--undo"] : []),
          ]),
        )
        .catch(() => "");
    },
    comment: async (number, text) => {
      await look.changing(
        gh(["pr", "comment", String(number), ...repo, "--body", text]),
      );
    },
    said: look.said,
    merge: (number) =>
      look.changing(merge(gh, json, [String(number), ...repo])),
  };
}

// Looking up pull requests through one shared listing; what the factory
// changes on GitHub, the next look-up reads again.
function lookUps(json: Json, repository: string, now: () => number) {
  const repo = ["--repo", repository];
  const shared = new SharedListing(json, repo, now);
  const findOne = async (branch: string) => {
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
    return first ? pullRequestOf(first) : null;
  };
  const find = async (branch: string) => {
    const listing = await shared.read();
    const listed = listing.byBranch.get(branch);
    if (listed) return withoutListing(listed);
    return listing.complete ? null : findOne(branch);
  };
  // What the factory changes on GitHub, the next look-up reads again.
  const changing = async <T>(change: Promise<T>): Promise<T> => {
    try {
      return await change;
    } finally {
      shared.forget();
    }
  };
  const said = new SaidKept();
  return {
    find,
    findOne,
    said: async (number: number) => {
      const changedAt = (await shared.read()).byNumber.get(number)?.changedAt;
      return said.of(number, changedAt, () => saidOn(json, repository, number));
    },
    changing,
  };
}

function pullRequestOf(
  found: PullRequest & { isDraft: boolean; mergeable?: string },
): PullRequest {
  return {
    number: found.number,
    url: found.url,
    state: found.state,
    draft: found.isDraft,
    conflicting: found.mergeable === "CONFLICTING",
  };
}

function withoutListing({
  branch: _branch,
  changedAt: _changedAt,
  ...pullRequest
}: Listed): PullRequest {
  return pullRequest;
}

type Listing = {
  byBranch: Map<string, Listed>;
  byNumber: Map<number, Listed>;
  // Every pull request of the repository is in it (fewer than one page).
  complete: boolean;
};

// The repository's newest pull requests, read once for all the look-ups
// of a reading (one question to GitHub instead of one per card), again
// after LISTING_FRESH_MS or after the factory changed one.
class SharedListing {
  private readonly json: Json;
  private readonly repo: string[];
  private readonly now: () => number;
  private kept: { at: number; listing: Promise<Listing> } | null = null;

  constructor(json: Json, repo: string[], now: () => number) {
    this.json = json;
    this.repo = repo;
    this.now = now;
  }

  read(): Promise<Listing> {
    const at = this.now();
    if (this.kept && at - this.kept.at < LISTING_FRESH_MS)
      return this.kept.listing;
    const listing = this.list();
    this.kept = { at, listing };
    listing.catch(() => {
      if (this.kept?.listing === listing) this.kept = null;
    });
    return listing;
  }

  forget(): void {
    this.kept = null;
  }

  private async list(): Promise<Listing> {
    const found = await this.json<
      (PullRequest & {
        isDraft: boolean;
        mergeable?: string;
        headRefName: string;
        updatedAt: string;
      })[]
    >([
      "pr",
      "list",
      ...this.repo,
      "--state",
      "all",
      "--limit",
      String(LISTED),
      "--json",
      "number,url,state,isDraft,mergeable,headRefName,updatedAt",
    ]);
    const byBranch = new Map<string, Listed>();
    const byNumber = new Map<number, Listed>();
    for (const one of found) {
      const listed = {
        ...pullRequestOf(one),
        branch: one.headRefName,
        changedAt: one.updatedAt,
      };
      // Newest first: a branch used again keeps its newest pull request.
      if (!byBranch.has(listed.branch)) byBranch.set(listed.branch, listed);
      byNumber.set(listed.number, listed);
    }
    return { byBranch, byNumber, complete: found.length < LISTED };
  }
}

// What was said on each pull request, kept until it changes on GitHub
// (its time of last change): a reading of the board asks again only about
// the ones that did.
class SaidKept {
  private readonly kept = new Map<
    number,
    { changedAt: string; said: Message[] }
  >();

  async of(
    number: number,
    changedAt: string | undefined,
    read: () => Promise<Message[]>,
  ): Promise<Message[]> {
    const there = this.kept.get(number);
    if (changedAt && there?.changedAt === changedAt) return there.said;
    const said = await read();
    if (changedAt) this.kept.set(number, { changedAt, said });
    return said;
  }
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
