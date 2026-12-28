// JSON-RPC connection to Codex's local app-server.

import { logEvent, whereOf } from "../log/log.ts";
import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { createInterface } from "node:readline";

import {
  type Mcp,
  MCP_TOOL_TIMEOUT_MS,
  pictureHook,
  type RunOptions,
} from "./claude.ts";
import { usesRestrictedPermissions } from "./codex-limits.ts";
import { runBehind } from "../run-behind.ts";

export type Wire = {
  id?: number;
  method?: string;
  params?: Record<string, unknown>;
  result?: Record<string, unknown>;
  error?: { message?: string };
};

type Pending = {
  resolve(value: Wire): void;
  reject(error: Error): void;
};

export class CodexAppServer {
  private readonly child: ChildProcessWithoutNullStreams;
  private readonly pending = new Map<number, Pending>();
  private readonly listeners = new Set<(message: Wire) => void>();
  private requestId = 0;
  private errors = "";
  // Why Kobble closed it; none: it stopped by itself.
  why: string | null = null;
  // The folder a turn runs in, for the log; none for a look at the models.
  private where: ReturnType<typeof whereOf> | null = null;

  // Says in the log that the turn's Codex ended, once.
  saidEnded(exit: number | null): void {
    if (!this.where) return;
    logEvent({
      what: "agent.ended",
      why: this.why ?? "Codex stopped",
      ...this.where,
      exit,
    });
    this.where = null;
  }

  private constructor(child: ChildProcessWithoutNullStreams) {
    this.child = child;
    createInterface({ input: child.stdout }).on("line", (line) => {
      this.received(line);
    });
    child.stderr.on("data", (part: Buffer) => {
      this.errors += part.toString();
    });
    child.on("close", (code) => {
      this.saidEnded(code);
      const error = new Error(
        this.errors.trim() || `Codex app-server exited (${code ?? "unknown"}).`,
      );
      for (const pending of this.pending.values()) pending.reject(error);
      this.pending.clear();
    });
  }

  static async start(
    executable: string,
    options?: RunOptions,
  ): Promise<CodexAppServer> {
    const child = spawn(executable, argsFor(options), {
      ...(options ? { cwd: options.cwd } : {}),
      stdio: ["pipe", "pipe", "pipe"],
      env: { ...process.env, ...options?.env },
    });
    runBehind(child.pid);
    const server = new CodexAppServer(child);
    if (options) {
      server.where = whereOf(options.cwd);
      logEvent({
        what: "agent.begun",
        why: "A conversation with Codex starts",
        ...server.where,
      });
    }
    try {
      await server.request("initialize", {
        clientInfo: {
          name: "software_factory",
          title: "Software Factory",
          version: "0.1.0",
        },
        ...(usesRestrictedPermissions(options)
          ? { capabilities: { experimentalApi: true } }
          : {}),
      });
      server.notify("initialized", {});
      return server;
    } catch (error) {
      server.close();
      throw error;
    }
  }

  request(method: string, params: Record<string, unknown>): Promise<Wire> {
    return new Promise((resolve, reject) => {
      const id = ++this.requestId;
      this.pending.set(id, { resolve, reject });
      this.write({ method, id, params });
    });
  }

  notify(method: string, params: Record<string, unknown>): void {
    this.write({ method, params });
  }

  onMessage(listener: (message: Wire) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  close(): void {
    this.child.stdin.end();
    const timer = setTimeout(() => this.child.kill("SIGTERM"), 1_000);
    timer.unref();
  }

  private write(message: Record<string, unknown>): void {
    this.child.stdin.write(`${JSON.stringify(message)}\n`);
  }

  private received(line: string): void {
    let message: Wire;
    try {
      message = JSON.parse(line) as Wire;
    } catch {
      return;
    }
    this.reply(message);
    for (const listener of this.listeners) listener(message);
  }

  private reply(message: Wire): void {
    if (typeof message.id !== "number") return;
    const pending = this.pending.get(message.id);
    if (!pending) return;
    this.pending.delete(message.id);
    if (message.error)
      pending.reject(
        new Error(message.error.message ?? "Codex app-server failed."),
      );
    else pending.resolve(message);
  }
}

function argsFor(options?: RunOptions): string[] {
  const args = [
    "app-server",
    "--listen",
    "stdio://",
    "--config",
    "mcp_servers={}",
  ];
  const servers = options
    ? [options.mcp, ...(options.alsoMcp ?? [])].filter(
        (one): one is Mcp => one !== undefined,
      )
    : [];
  for (const server of servers) args.push("--config", mcpConfig(server));
  const picture = options ? pictureHook(options) : null;
  if (picture)
    args.push(
      "--config",
      `hooks.PreToolUse=[{ matcher = "^view_image$", hooks = [{ type = "command", command = ${toml(picture.command)}, timeout = ${String(picture.timeout)} }] }]`,
    );
  return args;
}

function mcpConfig(server: Mcp): string {
  const headers = Object.entries(server.headers)
    .map(([name, value]) => `${toml(name)} = ${toml(value)}`)
    .join(", ");
  const fields = [
    `url = ${toml(server.url)}`,
    `http_headers = { ${headers} }`,
    "enabled = true",
    `tool_timeout_sec = ${String(MCP_TOOL_TIMEOUT_MS / 1000)}`,
    'default_tools_approval_mode = "approve"',
  ];
  // The name stays bare: Codex splits the key at dots and keeps any quotes.
  return `mcp_servers.${server.name} = { ${fields.join(", ")} }`;
}

function toml(value: string): string {
  return JSON.stringify(value);
}
