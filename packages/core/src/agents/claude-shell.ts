// What Claude Code is given for a shell of its own (own-shell.ts): the script
// its commands go through, the hook that lets them run unjudged, and the
// rules that keep its reading tools from what the shell hides.

import { statSync } from "node:fs";

import {
  type OwnShell,
  shellFolders,
  shellLimits,
  shellScript,
} from "./own-shell.ts";

// What a shell of its own does not have, Claude Code's reading tools (which
// run outside it) do not read either.
export function hiddenRules(shell: OwnShell): string[] {
  return shellLimits(shell).hidden.map(
    (path) => `Read(/${path}${statSync(path).isDirectory() ? "/**" : ""})`,
  );
}

// What a shell of its own is given: every command goes through the script
// that holds its limits, and the shell says which folder it is in in one it
// may write.
export function shellSettings(shell: OwnShell) {
  return {
    CLAUDE_CODE_SHELL_PREFIX: shellScript(shell),
    CLAUDE_CODE_TMPDIR: shellFolders(shell).tmp,
  };
}

// The hook that lets a shell of its own run and read the web unjudged (what
// is refused to it stays refused).
export const FREE = {
  matcher: "Bash|Read|Grep|Glob|WebSearch|WebFetch",
  hooks: [
    {
      type: "command",
      command: `echo '${JSON.stringify({
        hookSpecificOutput: {
          hookEventName: "PreToolUse",
          permissionDecision: "allow",
        },
      })}'`,
    },
  ],
};
