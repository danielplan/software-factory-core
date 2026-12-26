// The skills a software factory's agents follow: the skills (one folder each,
// with its SKILL.md), the templates a company's files start from, and the
// coaches' guides. A company gets them as files, since agents read them as
// files.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const skillsFolder = join(import.meta.dirname, "..", "skills");
export const templatesFolder = join(import.meta.dirname, "..", "templates");
// The instructions the factory's own coaches follow.
export const guidesFolder = join(import.meta.dirname, "..", "guides");
// Sieve's files: what it works from. A project's own factory/sieve/ folder
// replaces a file of the same name and adds new ones.
export const sieveFolder = join(import.meta.dirname, "..", "sieve");
// Doodle's and the Expert's files, the same way.
export const doodleFolder = join(import.meta.dirname, "..", "doodle");
export const expertFolder = join(import.meta.dirname, "..", "expert");
// Sprocket's, the same way.
export const sprocketFolder = join(import.meta.dirname, "..", "sprocket");
// The files the factory's two agent steps work from, in the same way:
// Build's and Try it's. They are skills too, for an agent in a chat.
export const buildFolder = join(skillsFolder, "build");
export const tryItFolder = join(skillsFolder, "try-it");

export type Skill = { name: string; description: string; file: string };

// Every skill, from the name and description in its frontmatter.
export function listSkills(folder = skillsFolder): Skill[] {
  return readdirSync(folder, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => {
      const file = join(folder, entry.name, "SKILL.md");
      const head = frontmatter(readFileSync(file, "utf8"));
      return {
        name: head.get("name") ?? "",
        description: head.get("description") ?? "",
        file,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

// The `key: value` lines between the first two `---` lines.
function frontmatter(text: string): Map<string, string> {
  const fields = new Map<string, string>();
  const lines = text.split(/\r?\n/);
  if (lines[0] !== "---") return fields;
  for (const line of lines.slice(1)) {
    if (line === "---") break;
    const colon = line.indexOf(":");
    if (colon > 0)
      fields.set(line.slice(0, colon).trim(), line.slice(colon + 1).trim());
  }
  return fields;
}
