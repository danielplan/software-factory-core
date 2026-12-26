// What the Expert's points are based on. Every point rests on one
// established principle from a published source: its name, its words in
// plain words and a page the team can read it up on, all brought by the
// Expert itself.

import type { ExpertRule } from "@software-factory/core";

// The principle as the Expert names it.
export type NamedRule =
  string | { name?: string | null; says?: string | null; link?: string | null };

const plain = (words: string | null | undefined) =>
  (words ?? "").replaceAll("`", "").trim();

// The rule a point rests on: the principle the Expert brought, when it has
// a name, its words and a web address to read it up; null otherwise.
export function ruleOf(named: NamedRule | null | undefined): ExpertRule | null {
  if (!named || typeof named === "string") return null;
  const name = plain(named.name);
  const says = plain(named.says);
  const link = plain(named.link);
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
