import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  type Claude,
  defineKit,
  type RunOptions,
  run,
  Workspace,
} from "@software-factory/core";

import type { Stage } from "../src/api.ts";
import { finishLike } from "./pretend-finish.ts";
import { leaveProof, withProof } from "./pretend-check.ts";
import {
  BoardWork,
  type BoardWorkOptions,
} from "../src/extensions/factory/builder/board-work.ts";
import {
  copyName,
  Jobs,
  type JobsOptions,
} from "../src/extensions/factory/builder/jobs.ts";
import type { Message } from "../src/code-host.ts";
import { type CodeHost } from "../src/code-host.ts";
import { githubCodeHost } from "../src/extensions/github/code-host.ts";
import type { PullRequest } from "../src/code-host.ts";
import { realCli } from "../src/github-cli.ts";
import {
  type Card,
  type Cards,
  planOf,
  STUCK_LABEL,
  withPlan,
} from "../src/cards/cards.ts";

// The builder and the coach working a board: GitHub's board and pull
// requests are stand-ins that remember what they were told, Claude Code is
// a pretend one, the checks a pretend shell; the git copies are real.

process.env.GIT_AUTHOR_NAME = "t";
process.env.GIT_AUTHOR_EMAIL = "t@t";
process.env.GIT_COMMITTER_NAME = "t";
process.env.GIT_COMMITTER_EMAIL = "t@t";

const kit = defineKit({
  id: "web-kit",
  name: "Web kit",
  about: "A stand-in.",
  kind: "web-app",
  commands: { verify: "npm test" },
});
export const available = { kits: [kit], extensions: [] };

// `commands`: what the product's own product.json says (its prepare, say).
export async function project(commands: Record<string, string> = {}) {
  const folder = mkdtempSync(join(tmpdir(), "builder-"));
  const source = join(folder, "project");
  await run("git", ["init", "--quiet", "--bare", join(folder, "origin.git")]);
  await run("git", ["init", "--quiet", "-b", "main", source]);
  const write = (path: string, text: string) => {
    mkdirSync(join(source, path, ".."), { recursive: true });
    writeFileSync(join(source, path), text);
  };
  write(
    "factory/factory.json",
    JSON.stringify({
      name: "Co",
      about: "A test.",
      tracker: "github",
      kits: ["web-kit"],
      extensions: [],
      // The product is described next to its code (0.6.0): the builder's own
      // checks find it there.
      products: ["app"],
    }),
  );
  write(
    "app/product.json",
    JSON.stringify({
      id: "app",
      name: "App",
      kind: "web-app",
      about: "The app.",
      commands,
    }),
  );
  write("app/README.md", "The app\n");
  writeFileSync(join(source, ".gitignore"), "node_modules\n");
  writeFileSync(join(source, "app", "package-lock.json"), "{}");
  const git = (...args: string[]) => run("git", ["-C", source, ...args]);
  await git("add", ".");
  await git("commit", "--quiet", "-m", "start");
  // Origin is the board's repository on GitHub, as the builder checks; git
  // takes that name to the bare repository here.
  await git("remote", "add", "origin", "https://github.com/o/r.git");
  await git(
    "config",
    `url.${join(folder, "origin.git")}.insteadOf`,
    "https://github.com/o/r.git",
  );
  await git("push", "--quiet", "origin", "main");
  const copy = (name: string) =>
    Promise.resolve(
      new Workspace(
        { source, workspaces: join(folder, "copies"), baseBranch: "main" },
        name,
      ),
    );
  return { folder, source, copy };
}

let clock = 0;
export const now = () =>
  `2026-01-01T00:${String(Math.floor(clock / 60)).padStart(2, "0")}:${String(clock++ % 60).padStart(2, "0")}Z`;

export type Kept = {
  title: string;
  stage: Stage;
  body: string;
  comments: Message[];
  closed?: boolean;
  labels?: string[];
};

export function pretendBoard(kept: Map<number, Kept>) {
  const said: string[] = [];
  const cards: Cards = {
    list: () =>
      Promise.resolve(
        [...kept].map(([number, c]): Card => ({
          number,
          title: c.title,
          stage: c.stage,
          column: c.stage,
          url: `https://github.com/o/r/issues/${String(number)}`,
          labels: c.labels ?? [],
          closed: c.closed ?? false,
          waitsFor: [],
        })),
      ),
    show: async (number) => {
      const [card] = (await cards.list()).filter((c) => c.number === number);
      const c = kept.get(number);
      if (!card || !c) throw new Error("no card");
      return {
        ...card,
        body: c.body,
        agreed: planOf(c.body) !== null,
        comments: c.comments,
        dependsOn: [],
        neededBy: [],
        kept: null,
      };
    },
    move: (number, stage) => {
      const c = kept.get(number);
      if (c) c.stage = stage;
      said.push(`#${String(number)} → ${stage}`);
      return Promise.resolve();
    },
    comment: (number, text) => {
      kept
        .get(number)
        ?.comments.push({ author: "me", body: text, at: now(), where: "card" });
      return Promise.resolve();
    },
    // A comment kept up to date: the last matching one is rewritten.
    keepComment: (number, text, replaces) => {
      const c = kept.get(number);
      const old = c?.comments.findLast((m) => replaces(m.body));
      if (old) old.body = text;
      else
        c?.comments.push({
          author: "me",
          body: text,
          at: now(),
          where: "card",
        });
      said.push(`#${String(number)} kept`);
      return Promise.resolve();
    },
    // The last matching comment is taken away.
    deleteComment: (number, matches) => {
      const c = kept.get(number);
      const at = c?.comments.findLastIndex((m) => matches(m.body)) ?? -1;
      if (at !== -1) c?.comments.splice(at, 1);
      said.push(`#${String(number)} comment deleted`);
      return Promise.resolve();
    },
    // A new card, numbered after the last one.
    create: (title, body, stage) => {
      const number = Math.max(0, ...kept.keys()) + 1;
      kept.set(number, {
        title,
        stage: stage ?? "backlog",
        body,
        comments: [],
      });
      said.push(`#${String(number)} made`);
      return cards.show(number);
    },
    bring: () => Promise.reject(new Error("not here")),
    dependOn: () => Promise.reject(new Error("not here")),
    replace: () => Promise.reject(new Error("not here")),
    markStuck: (number, stuck) => {
      const c = kept.get(number);
      if (c)
        c.labels = stuck
          ? [...new Set([...(c.labels ?? []), STUCK_LABEL])]
          : (c.labels ?? []).filter((label) => label !== STUCK_LABEL);
      said.push(`#${String(number)} ${stuck ? "stuck" : "not stuck"}`);
      return Promise.resolve();
    },
    writePlan: (number, plan) => {
      const c = kept.get(number);
      if (c) c.body = withPlan(c.body, plan);
      return Promise.resolve();
    },
    addLabels: (number, labels) => {
      const c = kept.get(number);
      if (c) c.labels = [...new Set([...(c.labels ?? []), ...labels])];
      said.push(`#${String(number)} labelled ${labels.join(", ")}`);
      return Promise.resolve();
    },
    removeLabels: (number, labels) => {
      const c = kept.get(number);
      if (c) c.labels = (c.labels ?? []).filter((one) => !labels.includes(one));
      said.push(`#${String(number)} unlabelled ${labels.join(", ")}`);
      return Promise.resolve();
    },
  };
  return { cards, said };
}

export function pretendPullRequests() {
  const made: (PullRequest & {
    branch: string;
    body: string;
    thread: Message[];
  })[] = [];
  // GitHub's own origin check and links, on the made-up o/r.
  const github = githubCodeHost(realCli(), "o/r");
  const pullRequests: CodeHost = {
    name: "GitHub",
    originProblem: (folder) => github.originProblem(folder),
    fileLink: (commit, path) => github.fileLink(commit, path),
    // The builder makes no release.
    releases: github.releases,
    baseBranch: () => Promise.resolve("main"),
    find: (branch) =>
      Promise.resolve(made.find((p) => p.branch === branch) ?? null),
    open: (o) => {
      const pr = {
        number: 100 + made.length,
        url: `https://github.com/o/r/pull/${String(100 + made.length)}`,
        state: "OPEN" as const,
        draft: o.draft,
        branch: o.branch,
        body: o.body,
        thread: [],
      };
      made.push(pr);
      return Promise.resolve(pr);
    },
    update: (number, body, draft) => {
      const pr = made.find((p) => p.number === number);
      if (pr) Object.assign(pr, { draft, ...(body === null ? {} : { body }) });
      return Promise.resolve();
    },
    comment: (number, text) => {
      made
        .find((p) => p.number === number)
        ?.thread.push({
          author: "me",
          body: text,
          at: now(),
          where: "pull request",
        });
      return Promise.resolve();
    },
    said: (number) =>
      Promise.resolve(made.find((p) => p.number === number)?.thread ?? []),
  };
  return { pullRequests, made };
}

// Each turn: what it writes in its folder, and its answer.
export function pretendClaude(turn: (options: RunOptions) => string | null) {
  const prompts: string[] = [];
  const claude: Claude = {
    run: async (options) => {
      // As the real one (warm.ts): every conversation has its id.
      if (!options.session?.id)
        throw new Error("A warm conversation needs a session id.");
      prompts.push(options.prompt);
      options.onActivity("Reading");
      const text = turn(options);
      leaveProof(options, text);
      // A build session ends by calling its finish tool: what a pretend
      // builder says with a STATUS line is turned into that call.
      if (text !== null) await finishLike(options, text);
      return text === null
        ? { ok: false, text: "", error: "spawn claude ENOENT" }
        : { ok: true, text };
    },
  };
  return { claude, prompts };
}

export async function settled(work: BoardWork) {
  for (let i = 0; i < 400; i++) {
    await new Promise((done) => setTimeout(done, 25));
    const view = work.view();
    if (!view.builder.working && view.coach.working === null) {
      await work.refresh();
      const again = work.view();
      if (!again.builder.working && again.coach.working === null) return;
    }
  }
  throw new Error("The work did not settle.");
}

export function setUp(
  kept: Map<number, Kept>,
  claude: Claude,
  copy: (n: string) => Promise<Workspace>,
  shellOk: boolean[],
  places = 1,
  more: Partial<JobsOptions> = {},
  // What the work tells, besides the board's reading.
  told: Partial<BoardWorkOptions> = {},
) {
  const board = pretendBoard(kept);
  const prs = pretendPullRequests();
  const checks: string[] = [];
  const runs = join(mkdtempSync(join(tmpdir(), "runs-")), "build-runs.json");
  const jobs = new Jobs({
    cards: board.cards,
    codeHost: prs.pullRequests,
    claude: withProof(claude),
    available,
    runs,
    copies: {
      chat: (place) => copy(copyName("chat", place)),
      build: (place) => copy(copyName("build", place)),
    },
    shell: (cwd, command) => {
      checks.push(command);
      if (command === "npm ci")
        return Promise.resolve({ ok: true, output: "" });
      return Promise.resolve({
        ok: shellOk.shift() ?? true,
        output: "1 test failed\nexpected 2",
      });
    },
    ...more,
  });
  const work = new BoardWork({
    cards: board.cards,
    pullRequests: prs.pullRequests,
    jobs,
    onChange: () => undefined,
    now: () => new Date(0),
    places: () => places,
    ...told,
  });
  return { work, board, prs, checks, runs, jobs };
}

// The commit a link to `path` names in a text: a full commit id, never a
// branch; null when no link names one.
export function linkedCommit(text: string, path: string): string | null {
  const escaped = path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`/blob/([0-9a-f]{40})/${escaped}`).exec(text)?.[1] ?? null;
}

// The project's origin (the board's repository): a file as a commit has it,
// which must be one the branch holds; and the branch deleted, as when its
// pull request is merged.
export function origin(folder: string) {
  const git = (...args: string[]) =>
    run("git", ["-C", join(folder, "origin.git"), ...args]);
  return {
    show: async (branch: string, commit: string, path: string) => {
      await git("merge-base", "--is-ancestor", commit, branch);
      return await git("show", `${commit}:${path}`);
    },
    deleteBranch: async (branch: string) =>
      await git("branch", "--delete", "--force", branch),
    showNow: async (commit: string, path: string) =>
      await git("show", `${commit}:${path}`),
  };
}
