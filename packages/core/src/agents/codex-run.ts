// One app-server thread and turn, with the same session key Kobble uses for
// the corresponding conversation.

import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";

import { generalRoot, kobbleHome } from "../projects/home.ts";

import type { ClaudeResult } from "./events.ts";
import {
  CodexAppServer,
  usesRestrictedPermissions,
  type Wire,
} from "./codex-app-server.ts";
import { codexProgramFolders } from "./codex-program.ts";
import type { RunOptions } from "./claude.ts";

export type ActiveCodex = {
  server: CodexAppServer;
  threadId: string;
  turnId: string | null;
};

export async function runCodex(
  executable: string,
  options: RunOptions,
  threads: Map<string, string>,
  activeTurns: Map<string, ActiveCodex>,
): Promise<ClaudeResult> {
  let server: CodexAppServer | undefined;
  const sessionKey = options.session?.id;
  try {
    server = await CodexAppServer.start(executable, options);
    const threadId = await threadFor(server, executable, options, threads);
    if (sessionKey) {
      threads.set(sessionKey, threadId);
      storeThread(sessionKey, threadId, options.env);
    }
    const active: ActiveCodex = { server, threadId, turnId: null };
    if (sessionKey) activeTurns.set(sessionKey, active);
    return await turnWith(server, threadId, active, options);
  } catch (error) {
    return failure(error);
  } finally {
    if (sessionKey) activeTurns.delete(sessionKey);
    server?.close();
  }
}

async function threadFor(
  server: CodexAppServer,
  executable: string,
  options: RunOptions,
  threads: Map<string, string>,
): Promise<string> {
  const session = options.session;
  const remembered = session?.resume
    ? (threads.get(session.id) ?? storedThread(session.id, options.env))
    : undefined;
  const profile = restrictedProfile(executable, options);
  let sandbox = "workspace-write";
  if (options.readOnly) sandbox = "read-only";
  if (options.codexFullAccess) sandbox = "danger-full-access";
  const response = remembered
    ? await server.request("thread/resume", {
        threadId: remembered,
        excludeTurns: true,
        ...profile,
      })
    : await server.request("thread/start", {
        cwd: options.cwd,
        ...(options.model ? { model: options.model } : {}),
        approvalPolicy: "never",
        ...(profile ?? { sandbox }),
      });
  const thread = response.result?.thread as { id?: string } | undefined;
  if (!thread?.id) throw new Error("Codex did not return a thread id.");
  return thread.id;
}

function turnWith(
  server: CodexAppServer,
  threadId: string,
  active: ActiveCodex,
  options: RunOptions,
): Promise<ClaudeResult> {
  const output = { text: "" };
  let completed = false;
  let timer: NodeJS.Timeout | undefined;
  let finish!: (result: ClaudeResult) => void;
  const result = new Promise<ClaudeResult>((resolve) => {
    finish = (answer) => {
      if (completed) return;
      completed = true;
      resolve(answer);
    };
  });
  const unlisten = server.onMessage((message) => {
    output.text = hear(message, output.text, active, options, finish);
  });
  const started = beginTurn(server, threadId, options).then((turnId) => {
    active.turnId = turnId;
    if (!completed && options.timeLimitMs && options.timeLimitMs > 0)
      timer = timeLimit(server, active, options, output, finish);
  });
  void started.catch((error: unknown) => {
    finish(failure(error));
  });
  return result.finally(() => {
    unlisten();
    if (timer) clearTimeout(timer);
  });
}

async function beginTurn(
  server: CodexAppServer,
  threadId: string,
  options: RunOptions,
): Promise<string | null> {
  const response = await server.request("turn/start", {
    threadId,
    input: [{ type: "text", text: promptFor(options) }],
    cwd: options.cwd,
    ...(options.model ? { model: options.model } : {}),
    ...(options.effort ? { effort: options.effort } : {}),
    approvalPolicy: "never",
    ...(usesProfile(options)
      ? { permissions: RESTRICTED_PROFILE }
      : { sandboxPolicy: sandboxFor(options) }),
  });
  const turn = response.result?.turn as { id?: string } | undefined;
  return turn?.id ?? null;
}

function hear(
  message: Wire,
  writing: string,
  active: ActiveCodex,
  options: RunOptions,
  finish: (result: ClaudeResult) => void,
): string {
  const params = message.params ?? {};
  if (message.method === "turn/started") {
    const turn = params.turn as { id?: string } | undefined;
    if (turn?.id) active.turnId = turn.id;
  }
  if (message.method === "item/agentMessage/delta")
    writing = streamText(params.delta, writing, options.onText);
  if (message.method === "item/started") streamActivity(params.item, options);
  if (message.method === "turn/completed")
    finish(turnResult(params.turn, writing, active.threadId));
  return writing;
}

function streamText(
  delta: unknown,
  writing: string,
  onText: RunOptions["onText"],
): string {
  if (typeof delta !== "string") return writing;
  const next = writing + delta;
  onText?.(next);
  return next;
}

function streamActivity(item: unknown, options: RunOptions): void {
  if (!item || typeof item !== "object") return;
  const activity = item as { type?: string };
  const labels: Record<string, string> = {
    agentMessage: "Writing an update",
    reasoning: "Thinking through the next step",
    commandExecution: "Running a command",
    fileChange: "Updating files",
    mcpToolCall: "Using a connected tool",
    webSearch: "Searching the web",
    imageView: "Reviewing an image",
    plan: "Planning next steps",
  };
  options.onActivity(labels[activity.type ?? ""] ?? "Working");
}

function turnResult(
  value: unknown,
  text: string,
  session: string,
): ClaudeResult {
  const turn = value as
    { status?: string; error?: { message?: string } } | undefined;
  if (turn?.status === "completed") return { ok: true, text, session };
  return {
    ok: false,
    text,
    error: turn?.error?.message ?? `Codex turn ${turn?.status ?? "failed"}.`,
    session,
  };
}

function timeLimit(
  server: CodexAppServer,
  active: ActiveCodex,
  options: RunOptions,
  output: { text: string },
  finish: (result: ClaudeResult) => void,
): NodeJS.Timeout {
  const timer = setTimeout(() => {
    if (active.turnId)
      server.notify("turn/interrupt", {
        threadId: active.threadId,
        turnId: active.turnId,
      });
    const ending = setTimeout(() => {
      finish({
        ok: false,
        text: output.text,
        error: "Codex reached the time limit.",
        session: active.threadId,
      });
    }, 3_000);
    ending.unref();
  }, options.timeLimitMs);
  timer.unref();
  return timer;
}

const RESTRICTED_PROFILE = "factory-restricted";

function usesProfile(
  options: RunOptions,
): options is RunOptions & { editFolder: string } {
  return usesRestrictedPermissions(options);
}

function restrictedProfile(executable: string, options: RunOptions) {
  if (!usesProfile(options)) return undefined;
  const program = codexProgramFolders(executable, {
    path: options.env?.PATH ?? process.env.PATH,
  });
  return {
    permissions: RESTRICTED_PROFILE,
    config: {
      permissions: {
        [RESTRICTED_PROFILE]: {
          filesystem: {
            ":minimal": "read",
            ...Object.fromEntries(program.map((folder) => [folder, "read"])),
            [options.cwd]: "read",
            [options.editFolder]: "write",
          },
          network: { enabled: false },
        },
      },
    },
  };
}

function sandboxFor(options: RunOptions): Record<string, unknown> {
  if (options.codexFullAccess) return { type: "dangerFullAccess" };
  if (options.readOnly)
    return { type: "readOnly", access: { type: "fullAccess" } };
  return {
    type: "workspaceWrite",
    writableRoots: [
      options.cwd,
      ...(options.editFolder ? [options.editFolder] : []),
    ],
    networkAccess: false,
  };
}

function promptFor(options: RunOptions): string {
  const rules = [
    options.instructions,
    options.deny?.length
      ? `Do not use these tools or access these paths: ${options.deny.join(", ")}.`
      : undefined,
    options.allow?.length
      ? `The factory allows these commands without confirmation: ${options.allow.join(", ")}.`
      : undefined,
    options.tools
      ? `Use only these tool categories: ${options.tools.join(", ")}.`
      : undefined,
  ].filter(Boolean);
  return rules.length
    ? `${rules.join("\n\n")}\n\n${options.prompt}`
    : options.prompt;
}

function storedThread(
  session: string,
  env: RunOptions["env"],
): string | undefined {
  const path = threadFile(session, env);
  if (!existsSync(path)) return undefined;
  try {
    const saved = JSON.parse(readFileSync(path, "utf8")) as {
      threadId?: unknown;
    };
    return typeof saved.threadId === "string" ? saved.threadId : undefined;
  } catch {
    return undefined;
  }
}

function storeThread(
  session: string,
  threadId: string,
  env: RunOptions["env"],
): void {
  const path = threadFile(session, env);
  mkdirSync(dirname(path), { recursive: true });
  const temp = `${path}.${process.pid}.tmp`;
  writeFileSync(temp, JSON.stringify({ threadId }), { mode: 0o600 });
  renameSync(temp, path);
}

function threadFile(session: string, env: RunOptions["env"]): string {
  const key = createHash("sha256").update(session).digest("hex");
  const root = generalRoot(kobbleHome({ ...process.env, ...env }));
  return join(root, "settings", "codex-sessions", `${key}.json`);
}

function failure(error: unknown): ClaudeResult {
  const message = error instanceof Error ? error.message : String(error);
  return { ok: false, text: "", error: message };
}
