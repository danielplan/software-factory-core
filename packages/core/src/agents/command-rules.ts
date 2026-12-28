// What no agent's command may do, beyond what a permission rule can say: a
// pause longer than a few seconds (an agent asleep sees neither an early
// finish nor a failure, and one spent most of an hour so), and starting or
// removing a database container (Kobble starts the throwaway ones, and only
// removes its own). command-guard.ts holds Claude Code to it; Doodle's
// refusals count these as the protection working.

import { type Command, commandsOf } from "./shell-commands.ts";

export const LONGEST_PAUSE_S = 10;

// A number such as `5`, `.5` or `1.5`; null for anything else.
function numberOf(word: string): number | null {
  const value = Number(word);
  return word !== "" && /^[\d.]+$/.test(word) && !Number.isNaN(value)
    ? value
    : null;
}

const UNIT_S: Record<string, number> = {
  s: 1,
  m: 60,
  h: 3600,
  d: 86_400,
};

// Programs that run the command after them.
const WRAPPERS = new Set(["env", "nohup", "command", "exec", "sudo"]);
const SHELLS = new Set(["sh", "bash", "zsh", "dash", "pwsh", "powershell"]);

// A program's name without its folder and `.exe`.
const nameOf = (word: string) =>
  (word.split(/[\\/]/).at(-1) ?? "").replace(/\.exe$/i, "").toLowerCase();

// Past `xargs`'s options; these ones take the next word as their value.
function pastOptions(words: string[], from: number): number {
  let at = from;
  while (words[at]?.startsWith("-"))
    at += /^-[adEILnPs]$/.test(words[at] ?? "") ? 2 : 1;
  return at;
}

// The words from the program on: past settings (`A=1`), wrappers, `xargs`
// with its options and `timeout <time>`.
function program(words: string[]): string[] {
  let at = 0;
  while (at < words.length) {
    const word = words[at] ?? "";
    if (/^\w+=/.test(word) || WRAPPERS.has(nameOf(word))) at += 1;
    else if (nameOf(word) === "xargs") at = pastOptions(words, at + 1);
    else if (nameOf(word) === "timeout") {
      at += 1;
      while (words[at]?.startsWith("-")) at += 1;
      at += 1;
    } else break;
  }
  return words.slice(at);
}

// The command a shell is given to run (`sh -c "…"`).
function givenTo([name = "", ...args]: string[]): string | null {
  if (!SHELLS.has(nameOf(name))) return null;
  const at = args.findIndex((arg) => /^-(\w*c|command)$/i.test(arg));
  return at < 0 ? null : (args[at + 1] ?? null);
}

// Every command of the line, those given to another shell too.
function all(text: string, times: number | null = 1): Command[] {
  return commandsOf(text).flatMap((one) => {
    const words = program(one.words);
    const repeated =
      times === null || one.times === null ? null : times * one.times;
    const given = givenTo(words);
    return given === null ? [{ words, times: repeated }] : all(given, repeated);
  });
}

// The seconds `sleep` waits for its arguments; none when they cannot be told.
function sleepSeconds(args: string[]): number | null {
  let sum = 0;
  for (const arg of args) {
    // A redirection (`2>/dev/null`) ends the arguments.
    if (arg.includes(">")) break;
    const unit = UNIT_S[arg.slice(-1)];
    const value = numberOf(unit === undefined ? arg : arg.slice(0, -1));
    if (value === null) return null;
    sum += value * (unit ?? 1);
  }
  return sum;
}

// The same for PowerShell's `Start-Sleep [-Seconds|-Milliseconds] n`.
function startSleepSeconds(args: string[]): number | null {
  const [first = "", second = ""] = args;
  const named = first.startsWith("-");
  const value = named ? second : first;
  const flag = named ? first.slice(1).toLowerCase() : "seconds";
  let factor: number | null = null;
  if ("seconds".startsWith(flag)) factor = 1;
  if (flag === "ms" || (flag.length > 1 && "milliseconds".startsWith(flag)))
    factor = 0.001;
  const amount = numberOf(value);
  return factor === null || amount === null ? null : amount * factor;
}

function pauseOf([name = "", ...args]: string[]): number | null {
  const called = nameOf(name);
  if (called === "start-sleep") return startSleepSeconds(args);
  if (called !== "sleep") return 0;
  return args[0]?.startsWith("-")
    ? startSleepSeconds(args)
    : sleepSeconds(args);
}

// PowerShell's loops are not read: a pause inside one cannot be added up.
const POWERSHELL_LOOP = /^(while|for|foreach|do|foreach-object|%)(?![\w-])/i;

const loopsInPowershell = (text: string) =>
  text.split(/[;{|(\n]/).some((part) => POWERSHELL_LOOP.test(part.trim()));

// The seconds the line pauses in all; none when that cannot be told.
export function pauseSeconds(text: string, powershell = false): number | null {
  let sum = 0;
  for (const { words, times } of all(text)) {
    const seconds = pauseOf(words);
    if (seconds === 0) continue;
    if (seconds === null || times === null) return null;
    sum += seconds * times;
  }
  return sum > 0 && powershell && loopsInPowershell(text) ? null : sum;
}

const DATABASE_IMAGE =
  /(^|\/)(postgres|postgis|mysql|mariadb|mongo|redis|timescaledb)([:@/]|$)/;

const has = (words: string[], pattern: RegExp) =>
  words.some((word) => pattern.test(word));

// Whether `docker` (or `podman`) words start or remove a database container,
// or remove containers or their data at all.
function touchesContainers([name = "", ...args]: string[]): boolean {
  const called = nameOf(name);
  if (called === "npm") return args.join(" ").startsWith("run db:start");
  if (!/^(docker|podman)(-compose)?$/.test(called)) return false;
  const verbs = args.filter((arg) => !arg.startsWith("-"));
  if (called.endsWith("-compose") || verbs[0] === "compose")
    return has(verbs, /^(up|down|rm|run|create|start)$/);
  return removes(verbs) || startsDatabase(verbs, args);
}

function removes([first = "", second = ""]: string[]): boolean {
  if (/^(rm|stop|kill)$/.test(first)) return true;
  return (
    /^(container|volume|system)$/.test(first) &&
    /^(rm|prune|stop|kill)$/.test(second)
  );
}

function startsDatabase(verbs: string[], args: string[]): boolean {
  const verb = verbs[0] === "container" ? verbs[1] : verbs[0];
  return /^(run|create)$/.test(verb ?? "") && has(args, DATABASE_IMAGE);
}

// Why the command is refused and what to do instead; null when it may run.
export function refusedCommand(
  command: string,
  powershell = false,
): string | null {
  const seconds = pauseSeconds(command, powershell);
  if (seconds === null || seconds > LONGEST_PAUSE_S) {
    const long =
      seconds === null
        ? "how long this one waits cannot be told"
        : `this one adds up to ${String(Math.round(seconds))} seconds`;
    return `Kobble refuses pauses longer than ${String(LONGEST_PAUSE_S)} seconds, and ${long}. Instead: run the command you wait for and let it finish, use the factory's \`wait_for\` where you have it, or pause once for at most ${String(LONGEST_PAUSE_S)} seconds and look again.`;
  }
  return all(command).some(({ words }) => touchesContainers(words))
    ? "Kobble refuses starting, stopping or removing database containers, so no database anyone works with is lost. " +
        "Instead: ask Kobble's `test_database` tool for a throwaway one (it removes it itself); without that tool, or when it cannot start one, test another way and say that the database was not tested."
    : null;
}
