// software-factory server install|status|logs|remove [folder] [--port <port>]
//
// The project's factory as a service on a Linux server: installed once, it
// starts with the server and again whenever it stops, reachable only on
// the server itself (looked at through an SSH tunnel). Install checks what
// the server needs first and installs nothing while something is missing.

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { homedir, userInfo } from "node:os";
import { dirname, join, resolve } from "node:path";

import { findFactory } from "@software-factory/core";

import { needs, type Ran, type Run } from "./needs.ts";
import {
  envFile,
  envText,
  serviceName,
  unitFile,
  unitText,
} from "./service-file.ts";

export const SERVER_USAGE = `software-factory server install [folder] [--port <port>]
                                             on a Linux server: the factory as a service that starts with
                                             the server and again when it stops (only reachable there)
software-factory server status|logs|remove [folder]
                                             whether it runs · what it says · take the service away`;

type Out = (line: string) => void;

// What the command reaches on this computer; the tests give their own.
export type Host = {
  run: Run;
  // A program whose output goes straight to the terminal (logs).
  follow: (command: string, args: string[]) => number;
  platform: NodeJS.Platform;
  env: NodeJS.ProcessEnv;
  home: string;
  user: string;
  node: string;
  nodePath: string;
  // The software-factory command this process was started as.
  self: string;
};

const DEFAULT_PORT = 4300;

export function serverCommand(
  from: string,
  rest: string[],
  port: string | undefined,
  out: Out,
  host: Host = thisComputer(),
): number {
  const [verb, folder] = rest;
  if (host.platform !== "linux") {
    out("software-factory server is for a Linux server with systemd.");
    return 1;
  }
  const factory = findFactory(resolve(from, folder ?? "."));
  if (!factory) {
    out(
      "There is no factory here. Set it up once with its page (on any computer), push it, clone the project here, and run this command inside it.",
    );
    return 1;
  }
  const project = dirname(factory);
  const name = serviceName(project);
  if (verb === "install")
    return install(project, Number(port ?? DEFAULT_PORT), out, host);
  if (verb === "status") return status(name, out, host);
  if (verb === "logs")
    return host.follow("journalctl", ["--user", "-u", name, "-f"]);
  if (verb === "remove") return remove(name, out, host);
  out(SERVER_USAGE);
  return 2;
}

function install(project: string, port: number, out: Out, host: Host): number {
  const checked = needs({ ...host, project });
  for (const need of checked)
    out(need.ok ? `✓ ${need.name}` : `✗ ${need.name}\n    ${need.fix}`);
  if (checked.some((need) => !need.ok)) {
    out(
      "\nNothing is installed yet: do what is said above, then run this again.",
    );
    return 1;
  }
  const name = serviceName(project);
  writeFile(envFile(host.home, name), envText(host.env), 0o600);
  writeFile(
    unitFile(host.home, name),
    unitText({
      project,
      port,
      node: host.nodePath,
      bin: binIn(project, host.self),
      home: host.home,
    }),
    0o644,
  );
  const steps: [string, string[]][] = [
    ["systemctl", ["--user", "daemon-reload"]],
    ["systemctl", ["--user", "enable", name]],
    ["systemctl", ["--user", "restart", name]],
  ];
  for (const [command, args] of steps) {
    const ran = host.run(command, args);
    if (ran.code !== 0) return failed(`${command} ${args.join(" ")}`, ran, out);
  }
  const lingers = linger(host);
  out(
    [
      "",
      `The factory runs as the service ${name}, on port ${String(port)}, only on this server.`,
      lingers
        ? "It starts with the server, and again whenever it stops."
        : `It runs while you are signed in. To start it with the server too, ask someone with sudo to run once: sudo loginctl enable-linger ${host.user}`,
      "",
      `To look at it from your computer: ssh -L ${String(port)}:localhost:${String(port)} ${host.user}@<this server>, then open http://localhost:${String(port)}`,
      "What it says: software-factory server logs · whether it runs: software-factory server status",
      "Where your team explores on its own computers, turn the builder off on their Factory page: it stays off, and this server builds.",
    ].join("\n"),
  );
  return 0;
}

function status(name: string, out: Out, host: Host): number {
  const ran = host.run("systemctl", ["--user", "is-active", name]);
  const state = ran.out.trim() || "not installed";
  out(
    state === "active"
      ? `${name} runs. What it says: software-factory server logs`
      : `${name} does not run (${state}). What it said last: software-factory server logs`,
  );
  return state === "active" ? 0 : 1;
}

function remove(name: string, out: Out, host: Host): number {
  host.run("systemctl", ["--user", "disable", "--now", name]);
  rmSync(unitFile(host.home, name), { force: true });
  rmSync(envFile(host.home, name), { force: true });
  host.run("systemctl", ["--user", "daemon-reload"]);
  out(`${name} is stopped and taken away. The project and its factory stay.`);
  return 0;
}

// The user's services keep running when nobody is signed in only with
// lingering on; a user may switch it on for themselves on most servers.
function linger(host: Host): boolean {
  const shown = host.run("loginctl", [
    "show-user",
    host.user,
    "--property=Linger",
  ]);
  if (shown.out.includes("Linger=yes")) return true;
  return host.run("loginctl", ["enable-linger", host.user]).code === 0;
}

// The project's own software-factory command, which an upgrade replaces in
// place; the one running now when the project has none (the core itself).
function binIn(project: string, self: string): string {
  const own = join(project, "node_modules", ".bin", "software-factory");
  return existsSync(own) ? own : self;
}

function writeFile(path: string, text: string, mode: number): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text, { mode });
}

function failed(what: string, ran: Ran, out: Out): number {
  out(`${what} failed:\n${ran.out.trim()}`);
  return 1;
}

function thisComputer(): Host {
  const run: Run = (command, args) => {
    const ran = spawnSync(command, args, { encoding: "utf8" });
    return {
      code: ran.error ? 127 : (ran.status ?? 1),
      out: `${ran.stdout}${ran.stderr}`,
    };
  };
  return {
    run,
    follow: (command, args) =>
      spawnSync(command, args, { stdio: "inherit" }).status ?? 1,
    platform: process.platform,
    env: process.env,
    home: homedir(),
    user: process.env.USER ?? userInfo().username,
    node: process.versions.node,
    nodePath: process.execPath,
    self: resolve(process.argv[1] ?? "software-factory"),
  };
}
