// The environment made a project (make.ts copied it): a git repository with
// its first commit, the branches of the prototypes its explorations made,
// and its board kept on this computer (the "This computer" add-on), so the
// factory opens on it with every stage of the board filled, with no account
// anywhere. Kobble starts on it, and the tests that cross parts run in a
// copy of it.

import { execFileSync } from "node:child_process";
import { join } from "node:path";

import { KobbleStore, readCompany, saveCompany } from "@software-factory/core";
import { GIT } from "@software-factory/knowledge-base";

import { saveBoard } from "../connect/board-file.ts";
import { localBoard } from "../extensions/local/index.ts";
import { makeHome } from "../extensions/local/home.ts";

const SIGNED = ["-c", "user.name=Kobble", "-c", "user.email=kobble@localhost"];

const git = (project: string, ...args: string[]) =>
  execFileSync(GIT, ["-C", project, ...args], { stdio: "ignore" });

// Makes the project at `project` (a copy of the environment) a working
// factory project; the folder of its home for the code, kept on this
// computer, is returned.
export async function openEnvironment(project: string): Promise<string> {
  const root = join(project, "factory");
  const read = readCompany(join(root, "factory.json"));
  if ("problem" in read) throw new Error(read.problem);
  saveCompany(root, { ...read.company, tracker: "local" });
  git(project, "init", "--quiet", "-b", "main");
  git(project, "add", "-A");
  git(project, ...SIGNED, "commit", "--quiet", "-m", "The environment");
  // A prototype whose branch is nowhere was never made.
  const store = new KobbleStore(root);
  for (const exploration of store.all("explorations"))
    for (const thing of store.board(exploration.id).things)
      if (thing.kind === "prototype") git(project, "branch", thing.branch);
  const home = await makeHome(project);
  saveBoard(root, { local: localBoard(home) });
  return home;
}
