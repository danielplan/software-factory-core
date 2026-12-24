// What a Linux server needs before the factory can run there as a service,
// each said in a line with what to do when it is missing: systemd, Node,
// git, the GitHub CLI signed in, Claude Code signed in, the browser the
// builder looks with, and the project's own packages. Each check runs a
// program through `run`, so the tests give answers of their own.

import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { claudeCommand } from "@software-factory/core";

export type Ran = { code: number; out: string };
export type Run = (command: string, args: string[]) => Ran;

export type Need = { name: string; ok: boolean; fix: string };

export type Here = {
  run: Run;
  env: NodeJS.ProcessEnv;
  home: string;
  project: string;
  // Node's version, as process.versions.node gives it.
  node: string;
};

const NODE_MAJOR = 24;

export function needs(here: Here): Need[] {
  const { run, env, home } = here;
  const claude = claudeCommand(env.CLAUDE_PATH, env, home);
  return [
    {
      name: "systemd",
      ok: run("systemctl", ["--user", "--version"]).code === 0,
      fix: "This command is for a Linux server with systemd (Ubuntu, Debian and most others).",
    },
    {
      name: `Node ${String(NODE_MAJOR)} or newer`,
      ok: Number(here.node.split(".")[0]) >= NODE_MAJOR,
      fix: "Install Node 24: https://nodejs.org/en/download (on Ubuntu: the NodeSource packages).",
    },
    {
      name: "git",
      ok: run("git", ["--version"]).code === 0,
      fix: "Install git: sudo apt-get install -y git",
    },
    {
      name: "GitHub CLI, signed in",
      ok: run("gh", ["auth", "status"]).code === 0,
      fix: "Install it (sudo apt-get install -y gh), then: gh auth login && gh auth setup-git",
    },
    {
      name: "Claude Code",
      ok: run(claude, ["--version"]).code === 0,
      fix: "Install it: curl -fsSL https://claude.ai/install.sh | bash",
    },
    {
      name: "Claude Code, signed in",
      ok: claudeSignedIn(env, home),
      fix: "Sign in with: claude, then /login. Or make a token on any computer with claude setup-token and run this command again with CLAUDE_CODE_OAUTH_TOKEN=<token> in front.",
    },
    {
      name: "The builder's browser (Chromium)",
      ok: hasChromium(env, home),
      fix: "Install it: sudo npx --yes playwright install-deps chromium && npx --yes playwright install chromium",
    },
    {
      name: "The project's packages",
      ok: existsSync(join(here.project, "node_modules")),
      fix: `Install them: cd ${here.project} && npm ci`,
    },
  ];
}

// Signed in: a token in the environment, or Claude Code's own sign-in.
function claudeSignedIn(env: NodeJS.ProcessEnv, home: string): boolean {
  return (
    Boolean(env.CLAUDE_CODE_OAUTH_TOKEN) ||
    Boolean(env.ANTHROPIC_API_KEY) ||
    existsSync(join(home, ".claude", ".credentials.json"))
  );
}

// Playwright keeps its browsers in ~/.cache/ms-playwright unless told
// another place.
function hasChromium(env: NodeJS.ProcessEnv, home: string): boolean {
  const folder =
    env.PLAYWRIGHT_BROWSERS_PATH ?? join(home, ".cache", "ms-playwright");
  if (!existsSync(folder)) return false;
  return readdirSync(folder).some((name) => name.startsWith("chromium"));
}
