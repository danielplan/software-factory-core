// What the builder gets with the plan of an idea tried on the real backend:
// every mock on the prototype's branch, read from the files themselves, so
// none is missing, and that each is to be built for real. The factory's checks
// hold the card to it (check-reports.ts, mocksReport).

import { execFile } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { prototypeEnv } from "../../outside/closed-copy.ts";
import { MOCKS_FOLDER } from "./files.ts";

const DESCRIBE = fileURLToPath(
  new URL(
    `describe${import.meta.url.endsWith(".ts") ? ".ts" : ".js"}`,
    import.meta.url,
  ),
);
const exec = promisify(execFile);

type Described = {
  file: string;
  name: string;
  request?: string;
  takes?: string;
  gives?: string;
  notYet?: string;
};

const git = async (project: string, args: string[]) =>
  (await exec("git", ["-C", project, ...args])).stdout;

// The branch's mock files, as they read; none when it has none or cannot be
// read.
async function mocksOn(project: string, branch: string): Promise<Described[]> {
  const folder = mkdtempSync(join(tmpdir(), "mocks-"));
  try {
    const files = (
      await git(project, [
        "ls-tree",
        "--name-only",
        branch,
        "--",
        `${MOCKS_FOLDER}/`,
      ])
    )
      .split("\n")
      .filter((file) => file.endsWith(".mjs"));
    if (files.length === 0) return [];
    for (const file of files)
      writeFileSync(
        join(folder, basename(file)),
        await git(project, ["show", `${branch}:./${file}`]),
      );
    const { stdout } = await exec(process.execPath, [DESCRIBE, folder], {
      env: prototypeEnv(process.env, folder, {}),
      timeout: 15_000,
    });
    return JSON.parse(stdout) as Described[];
  } catch {
    return [];
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

function line(one: Described): string {
  const parts = [
    one.request ? `\`${one.request}\`` : "stays made up today",
    one.takes ? `in: ${one.takes}` : "",
    one.gives ? `out: ${one.gives}` : "",
    one.notYet ? `not known yet: ${one.notYet}` : "",
    `file \`${MOCKS_FOLDER}/${one.file}\``,
  ];
  return `- **${one.name}**: ${parts.filter(Boolean).join("; ")}`;
}

// The part added to the card; "" when the branch mocks nothing.
export async function mocksSection(
  project: string,
  branch: string,
): Promise<string> {
  const mocks = await mocksOn(project, branch);
  if (mocks.length === 0) return "";
  return [
    "",
    "",
    "## What the prototype mocks",
    "",
    `Start from the prototype: \`git merge ${branch}\`. Build each of these for real, then delete its file.`,
    `The factory's checks refuse to finish while \`${MOCKS_FOLDER}/\` has a mock; a card that builds only a part brings in only its own.`,
    "",
    ...mocks.map(line),
  ].join("\n");
}
