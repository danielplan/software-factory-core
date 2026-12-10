// Runs a command-line tool (git, gh) and returns what it printed.

import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";

// "npm" and "npx" run through this computer's Node directly: on Windows they
// are npm.cmd and npx.cmd, and a plain spawn of "npm" fails there with ENOENT
// (the launcher's resolveCommand does the same).
function resolved(command: string, args: string[]): [string, string[]] {
  if (command !== "npm" && command !== "npx") return [command, args];
  const cli = join(
    dirname(process.execPath),
    "node_modules",
    "npm",
    "bin",
    `${command}-cli.js`,
  );
  return existsSync(cli) ? [process.execPath, [cli, ...args]] : [command, args];
}

export async function run(
  command: string,
  args: string[],
  options: { cwd?: string; input?: string; env?: NodeJS.ProcessEnv } = {},
): Promise<string> {
  return await new Promise((resolve, reject) => {
    const [file, fileArgs] = resolved(command, args);
    const child = spawn(file, fileArgs, {
      cwd: options.cwd,
      windowsHide: true,
      env: options.env ? { ...process.env, ...options.env } : process.env,
    });
    let out = "";
    let err = "";
    child.stdout.on("data", (chunk: Buffer) => (out += chunk.toString()));
    child.stderr.on("data", (chunk: Buffer) => (err += chunk.toString()));
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve(out);
      else
        reject(
          new Error(
            `${command} ${args.slice(0, 3).join(" ")} failed: ${(err || out).trim()}`,
          ),
        );
    });
    // A tool that exits without reading its input closes the pipe; writing
    // to it then fails (EPIPE) and would crash. Its exit code decides.
    child.stdin.on("error", () => undefined);
    child.stdin.end(options.input ?? "");
  });
}
