// software-factory docs-by-topic [--dry-run]: what is still in the old
// folders of the project's docs/ (tutorials/, how-to/, reference/,
// explanation/) goes to the ones named by topic, with every link and path in
// the project set. The upgrade does it for the whole project; by hand it
// shows beforehand what that will do, and brings over what a branch from
// before the move still has in the old folders. It does not commit.

import { existsSync } from "node:fs";
import { dirname } from "node:path";

import { findFactory, knowledgeBaseOf } from "@software-factory/core";

import { gitSays, moved, planned } from "./move.ts";
import { saidOf } from "./said.ts";

type Out = (line: string) => void;

export const DOCS_BY_TOPIC = {
  usage: `software-factory docs-by-topic [--dry-run]   moves what is in the old folders of docs/ to the ones by topic,
                                             links too (--dry-run: only says what it would do)`,
  options: { "dry-run": { type: "boolean" } } as const,
  answer: (
    from: string,
    _rest: string[],
    out: Out,
    values: Record<string, string | boolean | undefined>,
  ): number => docsByTopicHere(from, values["dry-run"] === true, out),
};

function docsByTopicHere(from: string, dry: boolean, out: Out): number {
  const factory = findFactory(from);
  const project = factory === null ? "" : dirname(factory);
  const refused = factory ? refusal(project, factory) : NO_FACTORY;
  if (refused !== null) {
    out(refused);
    return 1;
  }
  const tracked = gitSays(project, ["ls-files", "-z"]).split("\0");
  const plan = planned(project, new Set(tracked));
  if (plan.moved.size + plan.gone.length + plan.texts.size === 0) {
    out("Nothing to do: the docs are in the folders named by topic already.");
    return 0;
  }
  if (!dry) {
    moved(project, plan);
    // Nothing else was changed, so all of it is this.
    gitSays(project, ["add", "--update", "--", "."]);
  }
  const { done, left } = saidOf(plan);
  for (const line of done) out(line);
  if (left.length > 0) out("\nStill needs a person:");
  for (const line of left) out(`- ${line}`);
  out(
    dry
      ? "\nThis was only a look: nothing is changed. Without --dry-run it is done."
      : "\nLook at the changes, then commit them.",
  );
  return 0;
}

const NO_FACTORY = "There is no factory here: run it in a project.";

// Why the docs cannot be moved now, or null.
function refusal(project: string, factory: string): string | null {
  if (!existsSync(knowledgeBaseOf(factory)))
    return "There is no docs/ folder in this project, so there is nothing to move.";
  try {
    const changed = gitSays(project, [
      "status",
      "--porcelain",
      "--untracked-files=no",
      "--",
      ".",
    ]);
    return changed.trim() === ""
      ? null
      : "Some files have changes that are not committed yet. Commit them first, so the move stands on its own and can be taken back; nothing was changed.";
  } catch {
    return "This project is not in git, so the move could not be taken back: put it in git first. Nothing was changed.";
  }
}
