// How the factory runs Claude Code unattended in a working copy: the
// settings of one run (one turn of a conversation) for any agent.

import { extname, join } from "node:path";

import type { ClaudeResult } from "./events.ts";
import { instructionsFile } from "./instructions-file.ts";
import { FREE, hiddenRules, shellSettings } from "./claude-shell.ts";
import { autoModeFor, REFUSED_NOTE } from "./own-folder.ts";
import type { OwnShell } from "./own-shell.ts";

// What no agent may do. The factory's programs own every GitHub write, so it
// may not push or use gh.
const DISALLOWED = [
  "Bash(gh *)",
  "Bash(gh)",
  "Bash(git push *)",
  "Bash(git push)",
  // Also with the folder named first (`git -C <folder> push`).
  "Bash(git -C * push *)",
  "Bash(git -C * push)",
  "PowerShell(gh *)",
  "PowerShell(git push *)",
  // The test accounts' keys the owner set up for trying (the server's
  // trial-values.ts): the products read them, no agent does.
  "Read(~/.software-factory/trying/**)",
];
const READ_ONLY = ["Edit", "Write", "MultiEdit", "NotebookEdit"];

// What every agent may run without Claude Code's auto mode judging it:
// reading the board's cards, which its guides ask for. Its judge refused a
// card read chained to reading a skill page (#348).
// And short pauses (the hook, command-guard.ts, refuses long ones), so the
// judge never stops one.
const ALLOWED = [
  "Bash(sleep *)",
  "PowerShell(sleep *)",
  "PowerShell(Start-Sleep *)",
  "Bash(npx software-factory card show *)",
  "Bash(npx software-factory card list)",
  "Bash(npx software-factory card list *)",
];
// And an agent that changes its copy: committing there, which the build
// line expects of it. The judge refused committing a new test as
// "undermining oversight" (#273); the owner reviews every commit in the
// pull request, and the factory's checks run before anything is pushed.
// And setting up a case to try in a demo (`demo:case`): the command changes
// a demo project only and does its own pushes to the demo's made-up code
// host, so no agent needs to push for it. What follows `--` reaches the
// command alone, and a command chained to it is judged by itself.
const ALLOWED_WRITING = [
  "Bash(git add *)",
  "Bash(git commit *)",
  "Bash(npm run demo:case)",
  "Bash(npm run demo:case -- *)",
];

export type Effort = "low" | "medium" | "high" | "xhigh" | "max";

// The visible factory agents. Runs that do not name one use Sprocket's
// settings, which keeps existing integrations working while they migrate.
export type AgentId =
  "support" | "explorer" | "builder" | "tester" | "releaser" | "sorter";

export type Mcp = {
  name: string;
  url: string;
  headers: Record<string, string>;
  // Its tools, with their input rules, are in the agent's prompt from the
  // start. Claude Code otherwise keeps an MCP server's tools behind its tool
  // search: the agent first calls a tool without knowing its arguments, and
  // the call is refused (a browser's click, #441).
  alwaysLoad?: boolean;
  // A browser's: where a picture the agent opens is held until the
  // browser's calls are answered (picture-hold.ts).
  pictureHold?: string;
};

export type RunOptions = {
  agent?: AgentId;
  cwd: string;
  prompt: string;
  readOnly: boolean;
  onActivity: (line: string) => void;
  // Only these built-in tools, for example ["Read", "Grep", "Glob"], and no
  // MCP server beyond `mcp`.
  tools?: string[];
  // Start a conversation with this id, or continue it.
  session?: { id: string; resume: boolean };
  // Claude Code is closed as soon as it answers, with what it started,
  // instead of being kept open for a next turn (see warm.ts): a one-off
  // run, or a builder's step, which nothing may outlive. A next run still
  // continues the conversation (Claude Code keeps it).
  once?: boolean;
  // The reply so far, while it is being written.
  onText?: (text: string) => void;
  // Words told in the turn (`tell`) were taken in, `count` of them: what
  // was written before is complete, the reply from here on follows them.
  onTakenIn?: (count: number) => void;
  timeLimitMs?: number;
  // A model other than the account's default, for example "sonnet".
  model?: string;
  // How hard it thinks before it answers ("low" to "max"); none means the
  // account's own setting.
  effort?: Effort;
  // One MCP server over HTTP and no other (not even the account's own), whose
  // tools are allowed without asking.
  mcp?: Mcp;
  // More MCP servers beside `mcp`, allowed the same way (a browser).
  alsoMcp?: Mcp[];
  // With readOnly: the one folder, outside the working copy, where Edit and
  // Write are allowed (an agent that reads one copy and changes another).
  editFolder?: string;
  // With readOnly: files and folders inside the working copy it may write
  // all the same (the shared memory).
  writable?: string[];
  // With writable: what the agent is told right after it writes one of
  // those places.
  afterWrite?: string;
  // More tools it may not use, for example "Read(**/.env*)".
  deny?: string[];
  // More commands it may run without Claude Code's auto mode judging them,
  // for example "Bash(npm *)". A tool it may not use (above) wins.
  allow?: string[];
  // Instructions added to Claude Code's own, kept for the whole conversation.
  instructions?: string;
  // Settings for Claude Code and every command it runs, besides the
  // server's own (which working copy it is in, for example).
  env?: Record<string, string>;
  // A shell of its own (own-shell.ts): every command and web page without
  // being judged, inside limits the computer holds.
  shell?: OwnShell;
  // The folder that is the agent's own to work in (its copy): auto mode and
  // the agent are told so (own-folder.ts).
  ownFolder?: string;
  // Codex only: run without its workspace or network sandbox, from cwd.
  codexFullAccess?: boolean;
};

// Claude Code's options for a run; `input` makes it take turns over standard
// input (see warm.ts).
export function claudeArgs(options: RunOptions, input = false): string[] {
  const disallowed = disallowedFor(options);
  const args = ["-p"];
  if (input) args.push("--input-format", "stream-json");
  args.push(
    "--output-format",
    "stream-json",
    "--verbose",
    "--permission-mode",
    "auto",
  );
  // Only the tools named, so no MCP server either (not even the account's
  // own, such as a browser), except the one given below.
  if (options.tools) args.push("--tools", options.tools.join(","));
  if (options.tools && !options.mcp) args.push("--strict-mcp-config");
  if (options.model) args.push("--model", options.model);
  if (options.effort) args.push("--effort", options.effort);
  if (options.mcp)
    args.push(...mcpArgs([options.mcp, ...(options.alsoMcp ?? [])]));
  if (options.editFolder) args.push("--add-dir", options.editFolder);
  const settings = sessionSettings(options);
  if (settings) args.push("--settings", settings);
  args.push(...conversationArgs(options));
  // The prompt arrives on standard input, so the tool lists can come last.
  args.push("--allowedTools", ...allowedFor(options));
  args.push("--disallowedTools", ...disallowed);
  return args;
}

// The conversation: its id, its instructions, the reply while written.
function conversationArgs(options: RunOptions): string[] {
  const args: string[] = [];
  if (options.onText) args.push("--include-partial-messages");
  // Through a file: on Windows they would make the command too long.
  const instructions = [
    options.instructions,
    options.ownFolder ? REFUSED_NOTE : undefined,
  ]
    .filter(Boolean)
    .join("\n\n");
  if (instructions)
    args.push("--append-system-prompt-file", instructionsFile(instructions));
  if (options.session)
    args.push(
      options.session.resume ? "--resume" : "--session-id",
      options.session.id,
    );
  return args;
}

// What it may do without asking: its MCP servers' tools (one argument,
// first) and the commands above.
function allowedFor(options: RunOptions): string[] {
  const servers = options.mcp ? [options.mcp, ...(options.alsoMcp ?? [])] : [];
  return [
    ...(servers.length > 0
      ? [servers.map(({ name }) => `mcp__${name}`).join(",")]
      : []),
    ...ALLOWED,
    ...(options.readOnly ? [] : ALLOWED_WRITING),
    ...(options.allow ?? []),
  ];
}

// How long an agent waits for a tool of an MCP server to answer. Claude Code
// and Codex otherwise give up after a minute or so while the server carries
// on, and the agent hears that it failed. Longer than the longest wait a
// tool accepts (the builder's `wait_for`: ten minutes).
export const MCP_TOOL_TIMEOUT_MS = 11 * 60_000;

// The MCP servers, and no other.
function mcpArgs(servers: Mcp[]) {
  const mcpServers = Object.fromEntries(
    servers.map(({ name, url, headers, alwaysLoad }) => [
      name,
      {
        type: "http",
        url,
        headers,
        timeout: MCP_TOOL_TIMEOUT_MS,
        ...(alwaysLoad ? { alwaysLoad } : {}),
      },
    ]),
  );
  return [
    "--mcp-config",
    JSON.stringify({ mcpServers }),
    "--strict-mcp-config",
  ];
}

// Read-only: no editing tool at all, or, with an edit folder, no editing
// inside the working copy itself (an Edit rule covers every editing tool),
// so edits land only in that folder. The working copy is named by its full
// path ("//" in Claude Code's rules): "./" counts from where the shell is
// now, so once the agent went into its edit folder (cd), the rule shut
// that folder too, and a prototype could not be finished.
function disallowedFor(options: RunOptions): string[] {
  const deny = [
    ...DISALLOWED,
    ...(options.shell ? hiddenRules(options.shell) : []),
    ...(options.deny ?? []),
  ];
  if (!options.readOnly) return deny;
  if (guards(options)) return [...deny, "NotebookEdit"];
  if (!options.editFolder) return [...deny, ...READ_ONLY];
  return [...deny, "NotebookEdit", `Edit(/${options.cwd}/**)`];
}

// An agent that only reads, but writes some places in its copy. With a shell
// of its own too: a rule against editing the copy would also refuse the
// shell's commands by their words, which its own limits hold.
function guards(options: RunOptions): boolean {
  return Boolean(
    options.readOnly && (options.writable?.length || options.shell),
  );
}

// The command of a hook that is one of these files (compiled to .js in a
// release).
function hookCommand(script: string, words: string[]): string {
  const file = join(
    import.meta.dirname,
    `${script}${extname(import.meta.filename)}`,
  );
  return [process.execPath, file, ...words]
    .map((word) => JSON.stringify(word))
    .join(" ");
}

// Longer than a picture is ever held back (the server's picture-wait.ts).
const PICTURE_HOLD_SECONDS = 6 * 60;

// The hook before a picture is opened, for a run with a browser that holds
// one back (picture-hold.ts); null for any other run.
export function pictureHook(options: RunOptions) {
  const held = [options.mcp, ...(options.alsoMcp ?? [])].find(
    (server) => server?.pictureHold,
  )?.pictureHold;
  return held
    ? {
        command: hookCommand("picture-hold", [held]),
        timeout: PICTURE_HOLD_SECONDS,
      }
    : null;
}

// What Claude Code is given besides: its hooks, and, for an agent with a
// folder of its own, what auto mode should know about it.
function sessionSettings(options: RunOptions): string | null {
  const hooks = hooksOf(options);
  const autoMode = options.ownFolder
    ? autoModeFor(options.ownFolder, options.env?.FACTORY_CHECK_RESTART_URL)
    : null;
  if (!hooks && !autoMode) return null;
  return JSON.stringify({
    ...(options.shell ? { env: shellSettings(options.shell) } : {}),
    ...(hooks ? { hooks } : {}),
    ...(autoMode ? { autoMode } : {}),
  });
}

// Claude Code's hooks for the run: what judges a shell command
// (command-guard.ts), what keeps a reading agent's writing to its places
// (write-guard.ts), and what holds a picture back.
function hooksOf(options: RunOptions) {
  const { writable = [], editFolder, afterWrite } = options;
  const places = [...writable, ...(editFolder ? [editFolder] : [])];
  const picture = pictureHook(options);
  const before = [
    ...(options.shell ? [FREE] : []),
    ...(guards(options) ? [guardHook(places)] : []),
    ...(picture
      ? [{ matcher: "Read", hooks: [{ type: "command", ...picture }] }]
      : []),
    ...(judged(options) ? [commandHook()] : []),
  ];
  const after =
    guards(options) && afterWrite
      ? [guardHook(["--after", afterWrite, ...writable])]
      : [];
  if (before.length === 0) return null;
  return {
    PreToolUse: before,
    ...(after.length > 0 ? { PostToolUse: after } : {}),
  };
}

// Whether its shell commands are judged before they run. Not a shell of its
// own: no command there is refused by its form, and its limits keep it from
// the containers.
function judged({ shell, tools }: RunOptions): boolean {
  if (shell) return false;
  return !tools || tools.some((tool) => /^(Bash|PowerShell)$/.test(tool));
}

// The hook before a shell command.
function commandHook() {
  return {
    matcher: "Bash|PowerShell",
    hooks: [{ type: "command", command: hookCommand("command-guard", []) }],
  };
}

// The hook that keeps its writing to those places.
function guardHook(words: string[]) {
  return {
    matcher: "Edit|Write|MultiEdit|NotebookEdit",
    hooks: [{ type: "command", command: hookCommand("write-guard", words) }],
  };
}

// What an agent needs from Claude Code: one turn of a conversation (a real
// Claude Code, or a pretend one in the tests).
export interface Claude {
  run(options: RunOptions): Promise<ClaudeResult>;
  // Adds a message to the turn a conversation is in now, which takes it in
  // at its next step instead of after it ends; false when that conversation
  // is in no turn (or this Claude Code cannot).
  tell?(session: string, message: string): boolean;
  // Stops the turn a conversation is in now (the person pressed Stop); the
  // conversation goes on with the next turn. False when it is in no turn
  // (or this Claude Code cannot). Why is written into Kobble's log.
  interrupt?(session: string, why: string): boolean;
  // True while any conversation is in a turn (an agent at work); none
  // where this Claude Code cannot tell.
  working?(): boolean;
  // Why the program that answers `agent` cannot be run now; null when it
  // can. None where it cannot tell.
  problem?(agent?: AgentId): Promise<string | null>;
}
