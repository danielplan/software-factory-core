// 0.16.8: agents are no longer asked to write lessons pages. The ground rules
// are the project's own file, so only the template's own sentence is changed;
// a team's own wording stays as it is. No page is deleted.
// docs-by-topic: leave as it is (it names the old folders on purpose).

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OLD =
  "A convention or lesson of this company goes in the knowledge base (`docs/reference/conventions/`, `docs/reference/lessons/`); one";
const NOW =
  "A convention of this company goes in the knowledge base (`docs/reference/conventions/`); one";

export function lessonsNotAsked(root: string): {
  done: string[];
  left: string[];
} {
  const file = join(root, "AGENTS.md");
  const read = existsSync(file) ? readFileSync(file, "utf8") : "";
  if (!read.includes(OLD)) return { done: [], left: [] };
  writeFileSync(file, read.replace(OLD, NOW));
  return {
    done: ["The agents' ground rules no longer ask for lessons pages."],
    left: [],
  };
}
