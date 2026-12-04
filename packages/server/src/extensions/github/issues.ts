// A repository's issues on GitHub, through the GitHub CLI with the
// person's own sign-in: found by their text, opened, given a 👍. The
// public feedback board (feedback/board.ts) is the issues of the core's
// own repository.

import type { HostIssue, HostIssues } from "../../code-host.ts";
import type { Cli } from "../../github-cli.ts";
import { Refused } from "../../refused.ts";

// An issue as GitHub's API gives it.
type Issue = {
  number: number;
  title: string;
  body: string | null;
  state: string;
  created_at: string;
  html_url: string;
  user?: { login?: string } | null;
  labels: ({ name: string } | string)[];
  reactions?: { "+1"?: number };
  pull_request?: unknown;
};

export function githubIssues(cli: Cli, repository: string): HostIssues {
  return {
    url: `https://github.com/${repository}/issues`,
    search: async (text) => {
      const query = `repo:${repository} is:issue in:body "${text}"`;
      const ran = await cli
        .run([
          "api",
          `search/issues?q=${encodeURIComponent(query)}&sort=created&order=desc&per_page=100`,
          "--jq",
          ".items",
        ])
        .catch(() => null);
      if (ran?.code !== 0) return null;
      const issues = JSON.parse(ran.out || "[]") as Issue[];
      return issues.filter((one) => !one.pull_request).map(issueOf);
    },
    open: async ({ title, body, labels }) => {
      const ran = await cli.run([
        "api",
        "--method",
        "POST",
        `repos/${repository}/issues`,
        "-f",
        `title=${title}`,
        "-f",
        `body=${body}`,
        ...labels.flatMap((label) => ["-f", `labels[]=${label}`]),
      ]);
      if (ran.code !== 0) throw new Refused(problemOf(ran.err));
      return issueOf(JSON.parse(ran.out) as Issue);
    },
    thumb: async (number) => {
      const ran = await cli.run([
        "api",
        "--method",
        "POST",
        `repos/${repository}/issues/${String(number)}/reactions`,
        "-f",
        "content=+1",
      ]);
      if (ran.code !== 0) throw new Refused(problemOf(ran.err));
    },
  };
}

// Who is signed in to GitHub on this computer, if anyone.
export async function githubLogin(cli: Cli): Promise<string | null> {
  const ran = await cli
    .run(["api", "user", "--jq", ".login"])
    .catch(() => null);
  return ran?.code === 0 ? ran.out.trim() || null : null;
}

function issueOf(issue: Issue): HostIssue {
  return {
    number: issue.number,
    title: issue.title,
    body: issue.body ?? "",
    open: issue.state !== "closed",
    labels: issue.labels.map((one) =>
      typeof one === "string" ? one : one.name,
    ),
    at: issue.created_at,
    url: issue.html_url,
    by: issue.user?.login ?? "",
    thumbs: issue.reactions?.["+1"] ?? 0,
  };
}

function problemOf(err: string): string {
  if (/404|not found/i.test(err))
    return "The feedback board could not be reached: the core's repository was not found.";
  if (/auth|login|401|403/i.test(err))
    return "GitHub did not accept the sign-in: sign in again and try once more.";
  return err.trim() || "GitHub did not answer.";
}
