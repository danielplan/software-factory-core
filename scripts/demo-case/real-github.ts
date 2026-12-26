// `npm run demo:case -- real-github`: the demo tries things in a real GitHub
// project that is private and kept only for this, the one this computer's
// settings name (~/.software-factory/real-github.json):
//
//   { "repository": "owner/name", "board": 3 }
//
// Every other is refused. `demo:case -- end` clears away only what the run
// made (its cards carry a label of its own) and puts the demo back on this
// computer. What a run changed is kept beside the demo's folder, so it can be
// cleared also after the demo was made anew.

import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

import { readCompany, run, saveCompany } from "@software-factory/core";

import {
  readBoard,
  saveBoard,
} from "../../packages/server/src/connect/board-file.ts";
import { copiesFolder } from "../../packages/server/src/extensions/factory/builder/work-for.ts";
import { githubSetup } from "../../packages/server/src/extensions/github/board-setup.ts";
import { answer, type Cli } from "../../packages/server/src/github-cli.ts";
import { Refused } from "../../packages/server/src/refused.ts";
import { demoAt } from "./demo.ts";

export const NAMED = join(homedir(), ".software-factory", "real-github.json");

const RUN_LABEL = "kobble-run-";
// Marks the commits a run puts on the project's main.
const COMMIT = "Kobble demo run";

export type RealGitHub = {
  cli: Cli;
  // This computer's settings file.
  settings: string;
  // Where git reaches a repository (tests: a folder).
  remote: (repository: string) => string;
};

type Named = { repository: string; board: number };

// What a run changed, to take it back.
type Run = {
  repository: string;
  label: string;
  // main before the run; none when the repository was empty.
  before: string | null;
  // The demo's own main and origin before the run.
  head: string;
  origin: string;
};

const git = (folder: string, ...args: string[]) =>
  run("git", [
    "-C",
    folder,
    "-c",
    "user.name=Kobble",
    "-c",
    "user.email=kobble@localhost",
    "-c",
    "commit.gpgsign=false",
    ...args,
  ]);

const recordOf = (project: string) => `${project}-real-github.json`;

function named(settings: string): Named {
  const refuse = () =>
    new Refused(
      `No GitHub project is named for this on this computer, so nothing was connected and this stays not tried. Make a private, empty repository with a board, only for this, then write ${settings}: {"repository": "owner/name", "board": 3}`,
    );
  if (!existsSync(settings)) throw refuse();
  try {
    const read = JSON.parse(readFileSync(settings, "utf8")) as Partial<Named>;
    const { repository, board } = read;
    if (/^[\w.-]+\/[\w.-]+$/.test(repository ?? "") && Number.isInteger(board))
      return { repository: repository as string, board: board as number };
  } catch {
    // Said below.
  }
  throw refuse();
}

const gh = async (cli: Cli, ...args: string[]) => answer(await cli.run(args));

const json = async <T>(cli: Cli, ...args: string[]) =>
  JSON.parse(await gh(cli, ...args)) as T;

const labels = async (cli: Cli, repository: string) =>
  (
    await json<{ name: string }[]>(
      cli,
      ...["label", "list", "--repo", repository],
      ...["--limit", "200", "--json", "name"],
    )
  ).map((one) => one.name);

// The refs of the repository: name to commit.
async function refsOf(project: string, url: string) {
  const listed = await git(project, "ls-remote", url);
  return new Map(
    listed
      .split("\n")
      .filter(Boolean)
      .map((line) => {
        const [commit = "", ref = ""] = line.split("\t");
        return [ref, commit] as const;
      }),
  );
}

// Refuses a repository that is not private, holds something of its own, or has
// another run on it; else its main, null when it is empty.
async function mayUse(
  { cli, remote }: RealGitHub,
  project: string,
  repository: string,
): Promise<string | null> {
  const about = await json<{ private: boolean }>(
    cli,
    "api",
    `repos/${repository}`,
  );
  if (!about.private)
    throw new Refused(`${repository} is not private: nothing was connected.`);
  const other = (await labels(cli, repository)).find((name) =>
    name.startsWith(RUN_LABEL),
  );
  if (other)
    throw new Refused(
      `Another run is on ${repository} (label ${other}): end it first with \`npm run demo:case -- end\` where it was started, or delete the label once nothing of it is left.`,
    );
  const refs = await refsOf(project, remote(repository));
  const main = refs.get("refs/heads/main") ?? null;
  if (main) {
    await git(project, "fetch", "--quiet", remote(repository), "main");
    const ours = await git(project, "log", "--format=%s", "FETCH_HEAD");
    if (ours.includes(COMMIT)) return main;
  } else if (![...refs.keys()].some((ref) => ref.startsWith("refs/heads/")))
    return null;
  throw new Refused(
    `${repository} holds work that is not a demo's, so it is not the empty project for this: nothing was connected.`,
  );
}

// The demo's board and main, now on GitHub. `asked`: a repository named on
// the command, which must be the settings' one.
export async function connectRealGitHub(
  project: string,
  real: RealGitHub,
  asked?: string,
): Promise<string> {
  const { repository, board } = named(real.settings);
  if (asked && asked.toLowerCase() !== repository.toLowerCase())
    throw new Refused(
      `${asked} is not the project named on this computer (${repository}): nothing was connected.`,
    );
  if (existsSync(recordOf(project)))
    throw new Refused(
      "This demo is connected already: run `npm run demo:case -- end` first.",
    );
  await demoAt(project);
  const before = await mayUse(real, project, repository);
  const made: Run = {
    repository,
    label: `${RUN_LABEL}${randomBytes(3).toString("hex")}`,
    before,
    head: (await git(project, "rev-parse", "HEAD")).trim(),
    origin: (await git(project, "config", "--get", "remote.origin.url")).trim(),
  };
  // Kept first, so `end` takes back also a connect that stopped halfway.
  writeFileSync(recordOf(project), `${JSON.stringify(made)}\n`);
  await gh(
    real.cli,
    ...["label", "create", made.label, "--repo", repository],
    ...["--description", "Made by a Kobble demo; removed when it ends."],
  );
  await onGitHub(project, real, made, board);
  return `The demo is connected to ${repository}: its cards are issues there, labelled ${made.label}. Start the demo's builder to work on them. End with \`npm run demo:case -- end\`.`;
}

async function onGitHub(
  project: string,
  { cli, remote }: RealGitHub,
  made: Run,
  board: number,
): Promise<void> {
  const { repository, label, before } = made;
  await git(
    project,
    ...["config", "credential.https://github.com.helper"],
    "!gh auth git-credential",
  );
  await git(
    project,
    ...["remote", "set-url", "origin"],
    `https://github.com/${repository}.git`,
  );
  const { entry } = await githubSetup(cli).connect(project, {
    board,
    label,
    addColumns: true,
  });
  const root = join(project, "factory");
  const read = readCompany(join(root, "factory.json"));
  if ("problem" in read) throw new Refused(read.problem);
  saveBoard(root, { ...readBoard(root), github: entry });
  saveCompany(root, { ...read.company, tracker: "github" });
  // Not board.json: as on this computer, it stays the demo folder's own.
  await git(project, "add", "factory/factory.json");
  // On top of what an earlier run left there, so main only goes forward.
  const tree = (await git(project, "write-tree")).trim();
  const commit = (
    await git(
      project,
      ...["commit-tree", tree, "-m", `${COMMIT} ${label}`],
      ...(before ? ["-p", before] : []),
    )
  ).trim();
  await git(project, "reset", "--quiet", "--hard", commit);
  await git(project, "push", "--quiet", remote(repository), "HEAD:main");
  await git(project, "update-ref", "refs/remotes/origin/main", commit);
  await git(project, "branch", "--quiet", "-u", "origin/main");
}

// The cards the run made: their pull requests closed, their branches, saved
// work and claims removed, their issues deleted.
async function clearCards(
  project: string,
  { cli, remote }: RealGitHub,
  { repository, label }: Run,
): Promise<number[]> {
  const cards = (
    await json<{ number: number }[]>(
      cli,
      ...["issue", "list", "--repo", repository, "--label", label],
      ...["--state", "all", "--limit", "200", "--json", "number"],
    )
  ).map((one) => one.number);
  const refs = [...(await refsOf(project, remote(repository))).keys()];
  for (const number of cards) {
    const requests = await json<{ number: number }[]>(
      cli,
      ...["pr", "list", "--repo", repository, "--state", "open"],
      ...["--head", `factory/issue-${String(number)}`, "--json", "number"],
    );
    for (const one of requests)
      await gh(cli, "pr", "close", String(one.number), "--repo", repository);
    const gone = refs.filter((ref) => ref.endsWith(`/issue-${String(number)}`));
    if (gone.length > 0)
      await git(
        project,
        "push",
        "--quiet",
        remote(repository),
        ...gone.map((ref) => `:${ref}`),
      );
    await gh(
      cli,
      ...["issue", "delete", String(number), "--repo", repository, "--yes"],
    );
  }
  return cards;
}

// Ends the run of this demo, if one is on; what was done, in a line.
export async function clearRealGitHub(
  project: string,
  real: RealGitHub,
): Promise<string | null> {
  if (!existsSync(recordOf(project))) return null;
  const made = JSON.parse(readFileSync(recordOf(project), "utf8")) as Run;
  const { repository, label, before } = made;
  if (named(real.settings).repository !== repository)
    throw new Refused(
      `The run is on ${repository}, which this computer no longer names: nothing was cleared.`,
    );
  const cards = await clearCards(project, real, made);
  const url = real.remote(repository);
  // main goes back to where it was; an empty repository keeps its first main,
  // which GitHub does not let go.
  const main = (await refsOf(project, url)).get("refs/heads/main");
  if (before && main && main !== before)
    await git(
      project,
      ...["push", "--quiet", `--force-with-lease=main:${main}`, url],
      `${before}:refs/heads/main`,
    );
  if ((await labels(real.cli, repository)).includes(label))
    await gh(
      real.cli,
      ...["label", "delete", label, "--repo", repository, "--yes"],
    );
  await backHere(project, made, cards);
  rmSync(recordOf(project), { force: true });
  return `Cleared ${String(cards.length)} card(s) of this run from ${repository}; the demo is on this computer again.`;
}

// The demo back on its own board and code, when it is still the one the run
// was started on (a demo made anew never held the run's work).
async function backHere(
  project: string,
  { repository, head, origin }: Run,
  cards: number[],
): Promise<void> {
  const url = await git(project, "config", "--get", "remote.origin.url").catch(
    () => "",
  );
  if (url.trim() !== `https://github.com/${repository}.git`) return;
  await git(project, "remote", "set-url", "origin", origin);
  await git(project, "reset", "--quiet", "--hard", head);
  await git(project, "update-ref", "refs/remotes/origin/main", head);
  const root = join(project, "factory");
  const board = readBoard(root);
  delete board.github;
  saveBoard(root, board);
  for (const number of cards) {
    rmSync(join(copiesFolder(project), `card-${String(number)}`), {
      recursive: true,
      force: true,
    });
    await git(project, "worktree", "prune");
    await git(
      project,
      ...["branch", "--quiet", "-D", `factory/issue-${String(number)}`],
    ).catch(() => "");
  }
}
