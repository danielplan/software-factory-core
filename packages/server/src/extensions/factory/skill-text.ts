// What a skill of the build line says, for "How it builds": its SKILL.md
// without its frontmatter, and the pages beside it, as the factory ships
// them (the skills package).

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

import { skillsFolder } from "@software-factory/skills";

import { Refused } from "../../refused.ts";

export type SkillText = {
  name: string;
  text: string;
  pages: { name: string; text: string }[];
};

// The text after the frontmatter.
function body(text: string): string {
  const match = /^---\r?\n[\s\S]*?\r?\n---\r?\n/.exec(text);
  return (match ? text.slice(match[0].length) : text).trim();
}

function pagesOf(folder: string): SkillText["pages"] {
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((one) => one.isFile() && one.name.endsWith(".md"))
    .map((one) => join(one.parentPath, one.name))
    .map((file) => ({
      name: relative(folder, file).split(sep).join("/"),
      file,
    }))
    .filter(({ name }) => name !== "SKILL.md")
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(({ name, file }) => ({ name, text: readFileSync(file, "utf8") }));
}

export function skillText(name: string, folder = skillsFolder): SkillText {
  if (!/^[a-z][a-z0-9-]*$/.test(name)) throw new Refused("Say which skill.");
  const file = join(folder, name, "SKILL.md");
  if (!existsSync(file)) throw new Refused(`There is no skill "${name}".`);
  return {
    name,
    text: body(readFileSync(file, "utf8")),
    pages: pagesOf(join(folder, name)),
  };
}
