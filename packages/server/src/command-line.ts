// The options a software-factory command is given, read with the
// platform's parseArgs, and what is wrong with them said in a line: an
// option the command does not know, one that needs a value and has none, or
// a value given to one that takes none. Never Node's own message or a stack
// trace.

import { parseArgs, type ParseArgsOptionsConfig } from "node:util";

// The exit code of a command given wrongly (an unknown option or command),
// as shells and most commands use it; 1 stays for a command that ran and
// failed.
export const MISUSED = 2;

type Read = {
  values: Record<string, string | boolean | undefined>;
  positionals: string[];
};

// The options and the other words; or the problem with the first wrong
// option, in a line.
export function readOptions(
  args: string[],
  options: ParseArgsOptionsConfig,
  command: string,
): Read | { problem: string } {
  const { values, positionals, tokens } = parseArgs({
    args,
    options,
    allowPositionals: true,
    strict: false,
    tokens: true,
  });
  for (const token of tokens) {
    if (token.kind !== "option") continue;
    const option = options[token.name];
    const raw = token.rawName;
    if (!option)
      return { problem: `There is no option “${raw}” for ${command}.` };
    if (option.type === "string" && !valueIn(token.value, token.inlineValue))
      return { problem: `The option “${raw}” needs a value: ${raw} <value>.` };
    if (option.type === "boolean" && token.inlineValue)
      return { problem: `The option “${raw}” takes no value.` };
  }
  return { values, positionals };
}

// A port to listen on: a whole number from 1 to 65535; none for anything
// else ("abc", 99999, -1, 4300.5), which the command says in a line rather
// than letting the server fail on it.
export function portOf(text: string): number | null {
  if (!/^\d+$/.test(text.trim())) return null;
  const port = Number(text);
  return port >= 1 && port <= 65_535 ? port : null;
}

export function portProblem(raw: string): string {
  return `The option “${raw}” takes a port, a whole number from 1 to 65535: ${raw} 4300.`;
}

// A value given to an option: written after it, not empty, and not the next
// option (`--port --local` gives --port none).
function valueIn(
  value: string | undefined,
  inline: boolean | undefined,
): boolean {
  if (value === undefined || value === "") return false;
  return inline === true || !value.startsWith("-");
}
