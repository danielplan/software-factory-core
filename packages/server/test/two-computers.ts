// Two computers that build from one board, for the tests: each with its own
// clone of the project and its factory's copies, and one origin.

import { mkdirSync, mkdtempSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { Workspace } from "@software-factory/core";

import { CardCopies } from "../src/extensions/factory/builder/card-copies.ts";
import { git, inGit } from "./git-project.ts";

export const BRANCH = "factory/issue-7";
type Stage = "backlog" | "doing" | "review" | "todo";
export const board = (stage: Stage) => [{ number: 7, stage, closed: false }];
export const idle = new Set<number>();

// A computer with its own clone of the project, and its factory.
// `fresh` false: its Kobble started again, on the clone it has.
export function computer(
  folder: string,
  name: string,
  clone = true,
  fresh = clone,
) {
  const source = clone ? join(folder, name) : join(folder, "first");
  if (fresh) {
    git(folder, "clone", "--quiet", join(folder, "origin.git"), source);
    git(source, "config", "user.email", "test@example.com");
    git(source, "config", "user.name", name);
  }
  const copies = `${join(folder, name)}-factory-copies`;
  const said: string[] = [];
  const cards = new CardCopies({
    project: source,
    copies,
    by: () => ({ builder: `id-${name}`, computer: name }),
    copyOf: (one) =>
      Promise.resolve(
        new Workspace({ source, workspaces: copies, baseBranch: "main" }, one),
      ),
    say: (line) => said.push(line),
  });
  const copy = join(copies, "card-7");
  const open = async () => {
    await (await cards.build(7)).prepareSharedBranch(BRANCH);
    return copy;
  };
  return { source, copies, cards, copy, open, said };
}

export function twoComputers() {
  const folder = realpathSync(mkdtempSync(join(tmpdir(), "one-owner-")));
  const first = join(folder, "start");
  mkdirSync(first);
  writeFileSync(join(first, ".gitignore"), "node_modules\nlocal.db\n");
  writeFileSync(join(first, "app.txt"), "one\n");
  writeFileSync(join(first, "old.txt"), "old\n");
  inGit(first);
  const refs = () => git(join(folder, "origin.git"), "for-each-ref");
  return {
    folder,
    a: computer(folder, "mac"),
    b: computer(folder, "server"),
    refs,
  };
}
