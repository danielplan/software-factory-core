// The names the agents' ground rules (AGENTS.md) use for the factory's skills,
// brought to today's names, and a word on a project's own guides that nothing
// reads any more. Every upgrade does it, whatever version it comes from, like
// the skill folders themselves (install-skills.ts).

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { FACTORY_FOLDER } from "@software-factory/core";

import { REPLACED_FOLDER, SKILL_FOLDERS } from "../install-skills.ts";

type Migrated = { done: string[]; left: string[] };

// The line as earlier upgrades wrote it into the ground rules, as a whole.
const OLD_ROUTE =
  /`plan` → `(?:implement|build-test-first)` → `(?:refactor|review-structure)` → `(?:demo|show-result)` → `(?:record-learnings|update-context)`/g;
const ROUTE = "`plan` → `build` → `try-it` → `demo`";

const RENAMED_SKILLS: [string, string][] = [
  ["build-test-first", "build"],
  ["implement", "build"],
  ["review-structure", "build"],
  ["refactor", "build"],
  ["update-context", "build"],
  ["record-learnings", "build"],
  ["resolve-conflicts", "build"],
  ["fix-checks", "build"],
  ["check-main", "build"],
  ["check-feature", "try-it"],
  ["show-result", "demo"],
  ["kobble", "use-factory"],
];

// The skills the factory's two pages replaced, and the page that took over.
const RETIRED = RENAMED_SKILLS.filter(([old]) => old !== "show-result");

// A project's own guide under a name nothing reads any more: kept where it is,
// and said, with where what still matters belongs. The agents' skill folders
// are the project's, beside the factory's folder; a guide an earlier upgrade
// moved aside is inside it. Each is named from the project's folder.
function unusedGuides(root: string): string[] {
  const project = dirname(root);
  return RETIRED.flatMap(([old, now]) =>
    [
      ...SKILL_FOLDERS.map((folder) => join(folder, old)),
      ...["claude", "agents"].map((agent) =>
        join(FACTORY_FOLDER, REPLACED_FOLDER, agent, old),
      ),
    ]
      .filter((path) => existsSync(join(project, path)))
      .map(
        (path) =>
          `The factory no longer reads the guide in ${path}. Put what still matters into factory/${now === "try-it" ? "try-it" : "build"}/docs/our-way.md; the folder stays as it is.`,
      ),
  );
}

export function renamedSkills(root: string): Migrated {
  const left = unusedGuides(root);
  const file = join(root, "AGENTS.md");
  if (!existsSync(file)) return { done: [], left };
  const read = readFileSync(file, "utf8");
  const changed = RENAMED_SKILLS.reduce(
    (text, [old, now]) => text.replaceAll(`\`${old}\``, `\`${now}\``),
    read.replace(OLD_ROUTE, ROUTE),
  );
  if (changed === read) return { done: [], left };
  writeFileSync(file, changed);
  return {
    done: ["The agents' ground rules name the skills by their new names."],
    left,
  };
}
