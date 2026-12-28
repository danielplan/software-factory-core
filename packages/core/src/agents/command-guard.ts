// Claude Code's hook before a shell command: a permission rule cannot add up
// pauses or tell one container command from another, so this does
// (command-rules.ts), ending with 2, which refuses the command and shows the
// agent why. A call it cannot read goes on to Claude Code's own judgement.

import { readFileSync } from "node:fs";

import { refusedCommand } from "./command-rules.ts";

try {
  const call = JSON.parse(readFileSync(0, "utf8")) as {
    tool_name?: string;
    tool_input?: { command?: unknown };
  };
  const command = call.tool_input?.command;
  const why =
    typeof command === "string"
      ? refusedCommand(command, call.tool_name === "PowerShell")
      : null;
  if (why) {
    process.stderr.write(`${why}\n`);
    process.exitCode = 2;
  }
} catch (error) {
  process.stderr.write(
    `Kobble could not read this command: ${String(error)}\n`,
  );
  process.exitCode = 1;
}
