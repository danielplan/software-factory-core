// What makes a folder a demo project, and what every demo has for its cases
// (cases.ts). The mark is kept in the project's `.git`, so no commit carries
// it anywhere and a working copy of a demo has none: only the script that
// makes a demo writes it (make-environment.ts).

import {
  existsSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

import { run } from "@software-factory/core";

import { readBoard } from "../../packages/server/src/connect/board-file.ts";
import type { LocalBoard } from "../../packages/server/src/extensions/local/index.ts";
import { Refused } from "../../packages/server/src/refused.ts";

// The made-up product the cases' code goes in: no packages to install, and
// its tests run in a moment, so a card's checks are real and quick.
export const TILL = "till";

const TILL_FILES = {
  "product.json": `${JSON.stringify(
    {
      id: TILL,
      name: "Till",
      kind: "other-code",
      about: "Works out what an order costs and when it arrives.",
      commands: { verify: "node --test", testFile: "node --test {file}" },
    },
    null,
    2,
  )}\n`,
  "BLUEPRINT.md": [
    "# Till",
    "",
    "A few plain functions with their tests, each in a file of its own.",
    "",
  ].join("\n"),
};

// Before the demo's first commit: the product, listed in the company file.
export function addTill(project: string): void {
  mkdirSync(join(project, TILL), { recursive: true });
  for (const [file, text] of Object.entries(TILL_FILES))
    writeFileSync(join(project, TILL, file), text);
  const file = join(project, "factory", "factory.json");
  const company = JSON.parse(readFileSync(file, "utf8")) as {
    kits: string[];
    products: string[];
  };
  company.kits.push("other-code");
  company.products.push(TILL);
  writeFileSync(file, `${JSON.stringify(company, null, 2)}\n`);
}

export type Mark = {
  // Where the demo's running Kobble answers, and the project's name there.
  url?: string;
  project?: string;
};

const markOf = (project: string) => join(project, ".git", "kobble-demo.json");

export function markDemo(project: string, mark: Mark = {}): void {
  writeFileSync(markOf(project), `${JSON.stringify(mark)}\n`);
}

export function readMark(project: string): Mark | null {
  const git = join(project, ".git");
  if (!existsSync(git) || !statSync(git).isDirectory()) return null;
  if (!existsSync(markOf(project))) return null;
  return JSON.parse(readFileSync(markOf(project), "utf8")) as Mark;
}

export type Demo = { project: string; home: string; mark: Mark };

// The demo project at `project`; refused when it is none, or when its code
// would go anywhere but the made-up code host inside it.
export async function demoAt(project: string): Promise<Demo> {
  const mark = readMark(project);
  const refuse = () =>
    new Refused(
      `${project} is not a demo project, so nothing was changed. A case is made only in a demo, such as the one \`npm run acme\` starts.`,
    );
  if (!mark) throw refuse();
  // Folders are compared as they really are: git names them so, and a link
  // may lead to one (macOS's temporary folder).
  const real = (path: string) => (existsSync(path) ? realpathSync(path) : path);
  const home = real(join(project, ".git", "kobble-home.git"));
  const board = readBoard(join(project, "factory")).local as
    LocalBoard | undefined;
  const origin = await run("git", [
    "-C",
    project,
    "config",
    "--get",
    "remote.origin.url",
  ]).catch(() => "");
  if (real(board?.home ?? "") !== home || real(origin.trim()) !== home)
    throw refuse();
  return { project, home, mark };
}
