// What the Expert's points are based on. Every point rests on one
// established principle from a published source, named, in plain words,
// with a page the team can read it up on. The rulebooks, one per area
// (product, screens, tech), are examples of such principles, not a limit:
// a rule from them is named by its id and brings its own words and source;
// any other principle the Expert brings with its name, its words and a
// link it found online.

import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { ExpertArea, ExpertRule } from "@software-factory/core";
import { guidesFolder } from "@software-factory/skills";

export const RULEBOOKS: Record<ExpertArea, string> = {
  product: "product-rulebook.md",
  screens: "ui-rulebook.md",
  tech: "tech-rulebook.md",
};

// The first web address in some words, without its angle brackets.
function linkIn(words: string): string | null {
  const start = words.indexOf("<http");
  if (start < 0) return null;
  const end = words.indexOf(">", start);
  return end < 0 ? null : words.slice(start + 1, end);
}

// Words without their web addresses in angle brackets.
function withoutLinks(words: string): string {
  let rest = words;
  for (let link = linkIn(rest); link; link = linkIn(rest))
    rest = rest.replace(`<${link}>`, "");
  return rest;
}

// One rule's line: "- `id` **Name.** its words. Check: …".
function ruleIn(block: string): ExpertRule | null {
  if (!block.startsWith("- `")) return null;
  const idEnd = block.indexOf("`", 3);
  const nameStart = block.indexOf("**", idEnd);
  const nameEnd = block.indexOf("**", nameStart + 2);
  if (idEnd < 0 || nameStart < 0 || nameEnd < 0) return null;
  const rest = block.slice(nameEnd + 2);
  const check = rest.indexOf("Check:");
  const words = withoutLinks(check < 0 ? rest : rest.slice(0, check));
  const link = linkIn(rest);
  return {
    id: block.slice(3, idEnd),
    name: block.slice(nameStart + 2, nameEnd).replace(/\.$/, ""),
    says: words.split(/\s+/).filter(Boolean).join(" "),
    ...(link ? { link } : {}),
  };
}

// The rules of one rulebook's text: each rule's id, name, words (without
// its check question and links) and source (its own link, or its
// section's).
export function rulesOf(text: string): ExpertRule[] {
  const rules: ExpertRule[] = [];
  let sectionLink: string | null = null;
  for (const block of blocksOf(text)) {
    const rule = ruleIn(block);
    if (rule) {
      const link = rule.link ?? sectionLink;
      rules.push({ ...rule, ...(link ? { link } : {}) });
      continue;
    }
    if (block.startsWith("#")) sectionLink = null;
    sectionLink = linkIn(block) ?? sectionLink;
  }
  return rules;
}

// A rulebook's text as blocks: a heading, a paragraph, or one list item
// with the lines that continue it.
function blocksOf(text: string): string[] {
  const blocks: string[] = [];
  for (const line of text.split("\n")) {
    const last = blocks.at(-1);
    if (last && /^\s\s+\S/.test(line))
      blocks[blocks.length - 1] = `${last} ${line.trim()}`;
    else blocks.push(line.trim());
  }
  return blocks.filter(Boolean);
}

// The example rules, by id and by name.
export function allRules(): Map<string, ExpertRule> {
  const rules = new Map<string, ExpertRule>();
  for (const book of Object.values(RULEBOOKS))
    for (const rule of rulesOf(
      readFileSync(join(guidesFolder, book), "utf8"),
    )) {
      rules.set(rule.id.toLowerCase(), rule);
      rules.set(rule.name.toLowerCase(), rule);
    }
  return rules;
}

// The principle as the Expert names it: an example rule's id or name, or
// its own name, words and link.
export type NamedRule =
  string | { name?: string | null; says?: string | null; link?: string | null };

const plain = (words: string | null | undefined) =>
  (words ?? "").replaceAll("`", "").trim();

// The rule a point rests on: an example rule found by its id or name, or
// the principle the Expert brought, when it has a name, its words and a
// web address to read it up; null otherwise.
export function ruleOf(
  rules: Map<string, ExpertRule>,
  named: NamedRule | null | undefined,
): ExpertRule | null {
  if (!named) return null;
  const given = typeof named === "string" ? { name: named } : named;
  const name = plain(given.name);
  const known = rules.get(name.toLowerCase());
  if (known) return known;
  const says = plain(given.says);
  const link = plain(given.link);
  if (!name || !says || !/^https?:\/\/\S+$/.test(link)) return null;
  return { id: name, name, says, link };
}

// Words a point must not use for a prototype: its letter ("A", "prototype
// B", "variant C"), named or in the middle of a sentence. The team reads
// "the prototype", or what it shows.
const NAMED = /\b(?:[Pp]rototype|[Vv]ariant|[Vv]ersion|[Ii]dea) [A-H]\b/;
const MID = /[a-z,;:] [A-H]\b/;

export function namesALetter(words: string): boolean {
  const spaced = words.split(/\s+/).join(" ");
  return NAMED.test(spaced) || MID.test(spaced);
}
