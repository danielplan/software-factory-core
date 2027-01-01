// Turns Claude Code's stream of events into short plain lines the owner sees.

export type ActivityEvent = {
  type?: string;
  subtype?: string;
  is_error?: boolean;
  duration_ms?: number;
  // A request to Claude tried again (`system`, `api_retry`): which try, and
  // the status Claude answered with, null when nothing answered at all.
  attempt?: number;
  error_status?: number | null;
  message?: {
    content?: {
      type?: string;
      name?: string;
      text?: string;
      input?: Record<string, unknown>;
      // A tool call's id, repeated by its answer.
      id?: string;
      tool_use_id?: string;
      is_error?: boolean;
      // A tool's answer: its words, or parts of them.
      content?: string | { type?: string; text?: string }[];
    }[];
  };
};

// A command in plain words: what it is for when Claude said so, otherwise
// what kind of command it is and what it works on (the files, the tests, the
// package, git's own command); never the raw command line.
const KINDS_OF_COMMAND: [RegExp, string, (command: string) => string[]][] = [
  [
    /\b(test|vitest|jest|playwright)\b|--test\b/,
    "Running the tests",
    (command) =>
      pathsIn(command).filter((path) => /\.(test|spec)\./.test(path)),
  ],
  [/\b(eslint|lint|prettier)\b/, "Checking the code's style", pathsIn],
  [/\b(tsc|typecheck)\b/, "Checking the types", () => []],
  [/\b(npm|pnpm|yarn) (ci|install|i)\b/, "Installing packages", () => []],
  [/\brun build\b|\bvite build\b/, "Building", packagesIn],
  [/^\s*git\b/, "Working with git", gitWords],
  [
    /^\s*(ls|cat|head|tail|grep|rg|find|sed|wc|diff)\b/,
    "Looking through",
    pathsIn,
  ],
];

// "cd <folder>" in front of a command only says where it runs.
function withoutCd(command: string): string {
  let rest = command.trimStart();
  for (;;) {
    const cd = /^cd\s+[^\s;&]+\s*(?:&&|;)/.exec(rest);
    if (!cd) return rest;
    rest = rest.slice(cd[0].length).trimStart();
  }
}

// The files and folders a command names, by their last part, at most three.
function pathsIn(command: string): string[] {
  const paths = command
    .split(/[\s;|&<>()]+/)
    .map(
      (word) =>
        word.replaceAll('"', "").replaceAll("'", "").split(":")[0] ?? "",
    )
    .filter(
      (word) =>
        !word.startsWith("-") &&
        !word.includes("node_modules") &&
        !word.startsWith("/dev/") &&
        !word.includes("*") &&
        (word.includes("/") || /\.[a-z]{1,5}$/i.test(word)) &&
        /[a-z]/i.test(word),
    )
    .map((word) => word.replace(/\/$/, "").split("/").at(-1) ?? word)
    .filter((word) => word && word !== "." && word !== "..");
  return [...new Set(paths)];
}

// The packages a build names (npm run build -w @scope/name: "name").
function packagesIn(command: string): string[] {
  return [...command.matchAll(/(?:-w|--workspace)[= ]\s*(\S+)/g)].map((found) =>
    (found[1] ?? "").replace(/^@[^/]+\//, ""),
  );
}

// Git's own command and what it is on: "diff main...proto/X-5-e".
function gitWords(command: string): string[] {
  const found = /^\s*git\s+([\w-]+)((?:\s+[^-\s;&|][^\s;&|]*)?)/.exec(command);
  return found ? [`${found[1] ?? ""}${found[2] ?? ""}`] : [];
}

// A tool of an MCP server (mcp__<server>__<tool>) in words: the browser's
// as what it does there ("In the browser: click"), any other by its name.
// What an MCP tool's input is about, in a few words: its title, question or
// text, so a step says what it worked on ("Using draw (board): Thank-you page").
const ABOUT = ["title", "question", "statement", "text", "name", "label"];

function aboutOf(input: Record<string, unknown>): string {
  const found = ABOUT.map((key) => input[key]).find(
    (value): value is string =>
      typeof value === "string" && value.trim() !== "",
  );
  return found ? `: ${shorten(found.trim().replace(/\s+/g, " "), 70)}` : "";
}

function otherTool(name: string, input: Record<string, unknown> = {}): string {
  if (!name.startsWith("mcp__")) return `Using ${name}`;
  const rest = name.slice(5);
  const cut = rest.lastIndexOf("__");
  if (cut <= 0) return `Using ${name}`;
  const server = rest.slice(0, cut);
  const tool = rest.slice(cut + 2);
  const words = tool.replace(/^browser_/, "").replaceAll("_", " ");
  return /playwright|browser/.test(server)
    ? `In the browser: ${words}`
    : `Using ${words} (${server.replace(/^plugin_/, "")})${aboutOf(input)}`;
}

function commandWords(description: string, command: string): string {
  if (description) return `Running: ${shorten(description, 120)}`;
  const plain = withoutCd(command);
  const kind = KINDS_OF_COMMAND.find(([pattern]) => pattern.test(plain));
  if (!kind) return "Running a command";
  const [, words, what] = kind;
  const on = what(plain);
  const named = on.slice(0, 3).join(", ") + (on.length > 3 ? ", …" : "");
  if (!named)
    return words === "Looking through" ? "Looking through files" : words;
  return shorten(`${words}: ${named}`, 120);
}

// The line while Claude cannot be reached and is asked again. The page knows
// it and says it in its own words.
export const CLAUDE_UNREACHABLE = "Claude could not be reached: trying again";

// The card's line while its checks get only a small share of the computer,
// as a card is being merged (cores.ts). It stays until MERGE_HOLD_OVER,
// whatever lines come in between (server: running.ts).
export const MERGE_GOES_FIRST =
  "A card being merged goes first: these checks take longer until it is through";
export const MERGE_HOLD_OVER =
  "These checks are no longer held back by a merge";

// The first try that got no answer at all (Claude Code then tries for some
// minutes without another word). One line, not one for each try.
const outOfReach = (event: ActivityEvent) =>
  event.subtype === "api_retry" &&
  event.error_status === null &&
  event.attempt === 1;

export function describeEvent(
  event: ActivityEvent,
  workspace: string,
): string[] {
  return describeCalls(event, workspace).map(({ line }) => line);
}

// A line, with the id of the tool call it is about when there is one.
export type Described = { line: string; call?: string };

export function describeCalls(
  event: ActivityEvent,
  workspace: string,
): Described[] {
  if (event.type === "user") return describeFailures(event);
  if (event.type === "assistant") return describeMessage(event, workspace);
  return describeOther(event).map((line) => ({ line }));
}

function describeOther(event: ActivityEvent): string[] {
  if (event.type === "system" && event.subtype === "init")
    return ["Getting started"];
  if (event.type === "system" && outOfReach(event)) return [CLAUDE_UNREACHABLE];
  if (event.type === "result") return [describeResult(event)];
  return [];
}

const calledAs = (line: string, call: string | undefined): Described =>
  call ? { line, call } : { line };

function describeMessage(event: ActivityEvent, workspace: string): Described[] {
  const lines: Described[] = [];
  for (const block of event.message?.content ?? []) {
    if (block.type === "text" && block.text?.trim())
      lines.push({
        line: shorten(block.text.trim().replace(/\s+/g, " "), 160),
      });
    if (block.type === "tool_use")
      lines.push(
        calledAs(
          describeTool(block.name ?? "", block.input ?? {}, workspace),
          block.id,
        ),
      );
  }
  return lines;
}

// A tool that answered with an error (its words say why): the line starts
// with TOOL_FAILED, so whoever keeps the steps can show the one before as
// failed.
export const TOOL_FAILED = "A tool failed: ";

function describeFailures(event: ActivityEvent): Described[] {
  const lines: Described[] = [];
  for (const block of event.message?.content ?? []) {
    if (block.type !== "tool_result" || !block.is_error) continue;
    const said = Array.isArray(block.content)
      ? block.content.map((part) => part.text ?? "").join(" ")
      : (block.content ?? "");
    lines.push(calledAs(failureLine(said), block.tool_use_id));
  }
  return lines;
}

export function failureLine(said: string): string {
  return TOOL_FAILED + shorten(said.trim().replace(/\s+/g, " "), 160);
}

function describeResult(event: ActivityEvent): string {
  const time = formatDuration(event.duration_ms ?? 0);
  return event.is_error || event.subtype !== "success"
    ? `Stopped with an error after ${time}`
    : `Finished in ${time}`;
}

type ToolInput = { text: (key: string) => string; path: string };

// One plain line per tool Claude uses; any other tool is "Using <name>".
const TOOL_LINES: Record<string, (input: ToolInput) => string> = {
  Read: ({ path }) => `Reading ${path}`,
  Edit: ({ path }) => `Editing ${path}`,
  MultiEdit: ({ path }) => `Editing ${path}`,
  NotebookEdit: ({ path }) => `Editing ${path}`,
  Write: ({ path }) => `Writing ${path}`,
  Bash: ({ text }) => commandWords(text("description"), text("command")),
  PowerShell: ({ text }) => commandWords(text("description"), text("command")),
  Grep: ({ text }) => `Searching for “${shorten(text("pattern"), 60)}”`,
  Glob: ({ text }) => `Looking for files ${shorten(text("pattern"), 60)}`,
  Skill: ({ text }) => `Using the ${text("skill")} skill`,
  Agent: ({ text }) => `Asking a helper: ${shorten(text("description"), 80)}`,
  Task: ({ text }) => `Asking a helper: ${shorten(text("description"), 80)}`,
  TodoWrite: () => "Updating its to-do list",
  WebFetch: ({ text }) =>
    `Looking up ${shorten(text("url") || text("query"), 80)}`,
  WebSearch: ({ text }) =>
    `Looking up ${shorten(text("url") || text("query"), 80)}`,
};

function describeTool(
  name: string,
  input: Record<string, unknown>,
  workspace: string,
): string {
  const text = (key: string) => {
    const value = input[key];
    return typeof value === "string" ? value : "";
  };
  const path = relative(
    text("file_path") || text("path") || text("notebook_path"),
    workspace,
  );
  const line = Object.hasOwn(TOOL_LINES, name) ? TOOL_LINES[name] : undefined;
  return line ? line({ text, path }) : otherTool(name, input);
}

function relative(path: string, workspace: string): string {
  const normal = (value: string) => value.replaceAll("\\", "/");
  const base = normal(workspace).replace(/\/$/, "") + "/";
  const full = normal(path);
  return full.toLowerCase().startsWith(base.toLowerCase())
    ? full.slice(base.length)
    : full;
}

function shorten(text: string, length: number): string {
  return text.length > length ? `${text.slice(0, length)}…` : text;
}

export function formatDuration(ms: number): string {
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return `${seconds} s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ${seconds % 60} s`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}
