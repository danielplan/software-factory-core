// The factory as a service on a Linux server: a systemd user service that
// starts it with the server, starts it again when it stops, and keeps it
// reachable only on the server itself (--local). Its environment (PATH, so
// it finds node, git, gh and Claude Code; the logins given as tokens) is in
// a file of its own, readable by its owner only. Nothing here runs a
// program: the files' names and texts only (command.ts writes and starts
// them).

import { basename, join } from "node:path";

// The logins the factory's programs read from the environment, carried
// into the service when they are set where `server install` runs.
export const CARRIED = [
  "CLAUDE_CODE_OAUTH_TOKEN",
  "ANTHROPIC_API_KEY",
  "CLAUDE_PATH",
  "GH_TOKEN",
  "GITHUB_TOKEN",
] as const;

export type Service = {
  // The project's folder.
  project: string;
  port: number;
  // Node and the software-factory command the service starts.
  node: string;
  bin: string;
  // The user's home folder.
  home: string;
};

// The service's name: one per project, from its folder's name.
export function serviceName(project: string): string {
  const slug = basename(project)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `software-factory-${slug || "project"}`;
}

// Where systemd reads a user's own services.
export function unitFile(home: string, name: string): string {
  return join(home, ".config", "systemd", "user", `${name}.service`);
}

// Where the service's environment is kept.
export function envFile(home: string, name: string): string {
  return join(home, ".config", "software-factory", `${name}.env`);
}

export function unitText(service: Service): string {
  const name = serviceName(service.project);
  return [
    "[Unit]",
    `Description=The software factory for ${basename(service.project)}`,
    "After=network-online.target",
    "Wants=network-online.target",
    "",
    "[Service]",
    `WorkingDirectory=${service.project}`,
    `EnvironmentFile=${envFile(service.home, name)}`,
    `ExecStart=${quoted(service.node)} ${quoted(service.bin)} ${quoted(service.project)} --local --no-open --port ${String(service.port)}`,
    // Started again 10 s after it stops, for whatever reason. A new Kobble
    // starts again inside the same process (bin/command.ts).
    "Restart=always",
    "RestartSec=10",
    // Stopping it stops everything it started: products, Claude Code.
    "KillMode=control-group",
    "TimeoutStopSec=60",
    "",
    "[Install]",
    "WantedBy=default.target",
    "",
  ].join("\n");
}

// PATH as it is now, so the service finds the same programs, and the
// logins that are set.
export function envText(env: NodeJS.ProcessEnv): string {
  const lines = [`PATH=${env.PATH ?? "/usr/local/bin:/usr/bin:/bin"}`];
  for (const key of CARRIED) {
    const value = env[key];
    if (value) lines.push(`${key}=${value}`);
  }
  return `${lines.join("\n")}\n`;
}

// A path as systemd reads it in ExecStart: quoted when it has a space.
function quoted(path: string): string {
  return /\s/.test(path) ? `"${path}"` : path;
}
