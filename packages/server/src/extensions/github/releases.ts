// A repository's releases on GitHub, through the GitHub CLI: its tags, its
// releases with their notes, the pull requests merged into the main branch
// since a tag, a file on the main branch (where the code says its
// version), and making a release (a tag on the main branch's latest
// commit and a GitHub release on it).

import type {
  CodeReleases,
  HostRelease,
  MergedRequest,
} from "../../code-host.ts";
import { branchOf } from "../../cards/cards.ts";
import { answer, type Cli } from "../../github-cli.ts";
import { githubRuns } from "./release-runs.ts";

type Json = <T>(args: string[]) => Promise<T>;
type Gh = (args: string[]) => Promise<string>;

const MOST = 300;

export function githubReleases(
  cli: Cli,
  repository: string,
  baseBranch: () => Promise<string>,
): CodeReleases {
  const gh: Gh = async (args) => answer(await cli.run(args));
  const json: Json = async <T>(args: string[]) =>
    JSON.parse(await gh(args)) as T;
  return {
    tags: async (start) => {
      const refs = await gh([
        "api",
        `repos/${repository}/git/matching-refs/tags/${start}`,
        "--paginate",
        "--jq",
        ".[].ref",
      ]);
      return lines(refs).map((ref) => ref.replace(/^refs\/tags\//, ""));
    },
    list: () => listed(json, repository),
    ...githubRuns(cli, repository, baseBranch),
    mergedSince: async (tag) =>
      mergedSince(gh, json, repository, await baseBranch(), tag),
    fileOnMain: async (path) => {
      const ran = await cli.run([
        "api",
        `repos/${repository}/contents/${path}?ref=${await baseBranch()}`,
        "-H",
        "Accept: application/vnd.github.raw",
      ]);
      return ran.code === 0 ? ran.out : null;
    },
    branchWith: async (change) => {
      const base = await baseBranch();
      await branchWith(cli, gh, repository, base, change);
    },
    create: async ({ tag, title, body, commit }) => {
      await gh([
        "release",
        "create",
        tag,
        "--repo",
        repository,
        "--target",
        commit ?? (await baseBranch()),
        "--title",
        title,
        "--notes",
        body,
      ]);
    },
  };
}

type Change = Parameters<NonNullable<CodeReleases["branchWith"]>>[0];

// A branch of its own from the base branch's latest commit, with one file
// changed in a commit of its own, made through the API (no copy of the
// repository is needed). A branch there already is moved to the base first.
async function branchWith(
  cli: Cli,
  gh: Gh,
  repository: string,
  base: string,
  change: Change,
): Promise<void> {
  await branchFromBase(cli, gh, repository, base, change.branch);
  const file = `repos/${repository}/contents/${change.path}`;
  const text = await gh([
    "api",
    `${file}?ref=${base}`,
    "-H",
    "Accept: application/vnd.github.raw",
  ]);
  const blob = (
    await gh(["api", `${file}?ref=${base}`, "--jq", ".sha"])
  ).trim();
  await gh([
    "api",
    file,
    "--method",
    "PUT",
    "-f",
    `message=${change.message}`,
    "-f",
    `content=${Buffer.from(change.edit(text), "utf8").toString("base64")}`,
    "-f",
    `branch=${change.branch}`,
    "-f",
    `sha=${blob}`,
  ]);
}

// The branch at the base branch's latest commit: made, or moved there when
// it is there already (an earlier try left it).
async function branchFromBase(
  cli: Cli,
  gh: Gh,
  repository: string,
  base: string,
  branch: string,
): Promise<void> {
  const head = (name: string) => `repos/${repository}/git/ref/heads/${name}`;
  const sha = (await gh(["api", head(base), "--jq", ".object.sha"])).trim();
  const there = await cli.run(["api", head(branch), "--jq", ".object.sha"]);
  if (there.code === 0)
    await gh([
      "api",
      `repos/${repository}/git/refs/heads/${branch}`,
      "--method",
      "PATCH",
      "-f",
      `sha=${sha}`,
      "-F",
      "force=true",
    ]);
  else
    await gh([
      "api",
      `repos/${repository}/git/refs`,
      "--method",
      "POST",
      "-f",
      `ref=refs/heads/${branch}`,
      "-f",
      `sha=${sha}`,
    ]);
}

const lines = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "");

async function listed(json: Json, repository: string): Promise<HostRelease[]> {
  const found = await json<
    {
      tag_name: string;
      body: string | null;
      published_at: string | null;
      html_url: string;
      draft: boolean;
    }[]
  >(["api", `repos/${repository}/releases?per_page=100`]);
  return found.map((release) => ({
    tag: release.tag_name,
    date: release.published_at ?? "",
    url: release.html_url,
    body: release.body ?? "",
    draft: release.draft,
  }));
}

type PullRequest = {
  number: number;
  title: string;
  body: string;
  url: string;
  headRefName: string;
  mergeCommit: { oid: string } | null;
  labels: { name: string }[];
};

// The pull requests merged into the main branch after the tag: those whose
// merge commit is among the commits the tag lacks.
async function mergedSince(
  gh: Gh,
  json: Json,
  repository: string,
  base: string,
  tag: string | null,
): Promise<MergedRequest[]> {
  const requests = await json<PullRequest[]>([
    "pr",
    "list",
    "--repo",
    repository,
    "--state",
    "merged",
    "--base",
    base,
    "--limit",
    String(MOST),
    "--json",
    "number,title,body,url,headRefName,mergeCommit,labels",
  ]);
  const after = tag
    ? new Set(
        lines(
          await gh([
            "api",
            `repos/${repository}/compare/${tag}...${base}`,
            "--paginate",
            "--jq",
            ".commits[].sha",
          ]),
        ),
      )
    : null;
  const wanted = requests
    .filter(
      (one) => !after || (one.mergeCommit && after.has(one.mergeCommit.oid)),
    )
    .sort((a, b) => a.number - b.number);
  if (wanted.length === 0) return [];
  const cards = await cardLabels(json, repository);
  return wanted.map((one) => ({
    number: one.number,
    title: one.title,
    url: one.url,
    body: one.body,
    labels: [
      ...one.labels.map((label) => label.name),
      ...(cards.get(one.headRefName) ?? []),
    ],
  }));
}

// The labels of each card (an issue), by the branch it is built on.
async function cardLabels(
  json: Json,
  repository: string,
): Promise<Map<string, string[]>> {
  const issues = await json<{ number: number; labels: { name: string }[] }[]>([
    "issue",
    "list",
    "--repo",
    repository,
    "--state",
    "all",
    "--limit",
    String(MOST),
    "--json",
    "number,labels",
  ]);
  return new Map(
    issues.map((issue) => [
      branchOf(issue.number),
      issue.labels.map((label) => label.name),
    ]),
  );
}
