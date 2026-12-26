// The project's shared memory: small Markdown files in factory/memory/, one
// subject each, that everybody and every agent there uses. It starts nearly
// empty: three folders and a README on what belongs where. Every other file
// and folder is made by whoever has something to put in it.

import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// In the factory's folder.
export const MEMORY = "memory";

export const MEMORY_FOLDERS = ["taste", "facts", "rules"] as const;

const README = [
  "# What we remember about this project, and where it goes",
  "",
  "One file is one subject, and its first line says what it is about. People and agents read it, change it and add to it.",
  "",
  "- `taste/`: how people here like things decided, in product, design and tech.",
  "- `facts/`: what is true. About people and the business, say how it is known (“the team said so”, “heard in four interviews”) and when.",
  "- `rules/`: what must always hold. A rule is asked first, because it binds everybody.",
  "",
  "A new subject is a new file, or a new folder when nothing here fits: for example the people who use the product, the business and how its days go, competitors, the team's own words.",
  "",
  "## What goes in",
  "",
  "- Only what a person said or picked, with why. Never a guess, and not a one-off.",
  "- No names, no quotes, nothing about a single person: “people who order for a whole office”, not who they are.",
  "- What somebody says now goes before what is written. Newer replaces older.",
  "- A file stays short enough to read in one go. When it gets too long, it becomes two.",
  "- Look whether a file fits before you make one. Move, join or delete files only when a person asks.",
  "- How a part of the screen looks goes into its design page, not into a file here.",
  "- Lessons about building the project go into the knowledge base's lessons, not here.",
  "",
  "## What is shared",
  "",
  "Kobble shares what is here with everybody, on the branch `factory/memory`. When the project is public, only `taste/`, `rules/` and the design pages are shared by themselves: every other folder stays on this computer until a person says it may be shared.",
  "",
  "To keep a folder private, or to share one, write a line of its own below, starting with `Private:` or `May be shared:` and then the folder's name.",
  "",
].join("\n");

// Makes the memory where there is none; whether it did. One that is there is
// never changed, also not to give back a folder the team took out.
export function startMemory(factory: string): boolean {
  const memory = join(factory, MEMORY);
  if (existsSync(memory)) return false;
  for (const folder of MEMORY_FOLDERS) {
    mkdirSync(join(memory, folder), { recursive: true });
    // git keeps no empty folder.
    writeFileSync(join(memory, folder, ".gitkeep"), "");
  }
  writeFileSync(join(memory, "README.md"), README);
  return true;
}
