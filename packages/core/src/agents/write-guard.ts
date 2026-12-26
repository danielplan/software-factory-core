// Claude Code's hook before a tool that writes a file, for an agent that
// only reads but may write some places (its shared memory, say): Claude
// Code's permission rules cannot say "everything but these", so the hook
// does. It gets the tool's call on standard input and the places as its
// arguments; it ends with 2, which refuses the tool, for a file outside
// them.

import { existsSync, readFileSync, realpathSync } from "node:fs";
import { basename, dirname, join, resolve, sep } from "node:path";

// The path with every link on it followed, also for a file not there yet.
function real(path: string): string {
  if (existsSync(path)) return realpathSync(path);
  const parent = dirname(path);
  return parent === path ? path : join(real(parent), basename(path));
}

function refused(): boolean {
  const call = JSON.parse(readFileSync(0, "utf8")) as {
    cwd?: string;
    tool_input?: { file_path?: string; notebook_path?: string };
  };
  const asked = call.tool_input?.file_path ?? call.tool_input?.notebook_path;
  if (!asked) return true;
  const file = real(resolve(call.cwd ?? process.cwd(), asked));
  return !process.argv.slice(2).some((place) => {
    const at = real(resolve(place));
    return file === at || file.startsWith(at + sep);
  });
}

let no = true;
try {
  no = refused();
} catch {
  // A call it cannot read is refused.
}
if (no) {
  process.stderr.write(
    "You may not write there: only the shared memory (factory/memory/), the design pages and, when you build a prototype, its copy.\n",
  );
  process.exitCode = 2;
}
