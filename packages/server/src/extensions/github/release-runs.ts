// The GitHub Actions runs a release started: the workflows of the project
// that run on a release or on its tag, found by themselves, with no setup.
// Kobble gets no access to any server: it reads what GitHub says, shows why
// a failed one failed, and asks GitHub to run it again.

import type { CodeReleases, ReleaseRun } from "../../code-host.ts";
import { lastLines } from "../../factory-hooks.ts";
import { answer, type Cli } from "../../github-cli.ts";

type Run = {
  id: number;
  workflow_id: number;
  name: string;
  event: string;
  head_branch: string | null;
  status: string;
  conclusion: string | null;
  html_url: string;
};

// What a release starts: its own event, and a push of its tag.
const STARTED_BY = ["release", "push"];
// Ended with nothing to show: it did not run.
const NOT_RUN = ["skipped", "neutral"];

type Gh = (args: string[]) => Promise<string>;

export function githubRuns(
  cli: Cli,
  repository: string,
  baseBranch: () => Promise<string>,
): Required<Pick<CodeReleases, "head" | "runs" | "runAgain">> {
  const gh: Gh = async (args) => answer(await cli.run(["api", ...args]));
  const base = `repos/${repository}`;
  return {
    head: async () => {
      const ref = `${base}/git/ref/heads/${await baseBranch()}`;
      return (await gh([ref, "--jq", ".object.sha"])).trim();
    },
    runs: (tag) => runsOf(gh, base, tag),
    runAgain: async (id) => {
      await gh([
        `${base}/actions/runs/${String(id)}/rerun-failed-jobs`,
        "--method",
        "POST",
      ]);
    },
  };
}

async function read<T>(gh: Gh, path: string): Promise<T> {
  return JSON.parse(await gh([path])) as T;
}

async function runsOf(
  gh: Gh,
  base: string,
  tag: string,
): Promise<ReleaseRun[]> {
  const sha = (await gh([`${base}/commits/${tag}`, "--jq", ".sha"])).trim();
  const found = await read<{ workflow_runs?: Run[] }>(
    gh,
    `${base}/actions/runs?head_sha=${sha}&per_page=50`,
  );
  const started = latestOfEach(
    (found.workflow_runs ?? []).filter(
      (run) =>
        run.head_branch === tag &&
        STARTED_BY.includes(run.event) &&
        !NOT_RUN.includes(run.conclusion ?? ""),
    ),
  );
  if (started.length === 0) return [];
  const again = await mayRunAgain(gh, base);
  return Promise.all(
    started.map(async (run): Promise<ReleaseRun> => {
      const state = stateOf(run);
      return {
        id: run.id,
        name: run.name,
        state,
        url: run.html_url,
        said: state === "failed" ? await whyFailed(gh, base, run.id) : null,
        again,
      };
    }),
  );
}

async function mayRunAgain(gh: Gh, base: string): Promise<boolean> {
  try {
    return (await gh([base, "--jq", ".permissions.push"])).trim() === "true";
  } catch {
    return false;
  }
}

// The last lines of the first job that failed.
async function whyFailed(
  gh: Gh,
  base: string,
  id: number,
): Promise<string | null> {
  try {
    const { jobs } = await read<{
      jobs: { id: number; conclusion: string | null }[];
    }>(gh, `${base}/actions/runs/${String(id)}/jobs`);
    const job = jobs.find((one) => one.conclusion === "failure");
    if (!job) return null;
    const log = await gh([`${base}/actions/jobs/${String(job.id)}/logs`]);
    return lastLines(log.replace(/^\S+Z /gm, "").trimEnd());
  } catch {
    return null;
  }
}

// The newest run of each workflow, in the order they started.
function latestOfEach(runs: Run[]): Run[] {
  const latest = new Map<number, Run>();
  for (const run of [...runs].sort((a, b) => a.id - b.id))
    latest.set(run.workflow_id, run);
  return [...latest.values()];
}

function stateOf(run: Run): ReleaseRun["state"] {
  if (run.status !== "completed") return "running";
  return run.conclusion === "success" ? "done" : "failed";
}
