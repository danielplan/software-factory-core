// How the product looks, told to Doodle each turn and to the prototype maker
// before it builds: the pages the factory names as the product's design
// pages (else those found in the usual places), each with its title, and the
// product's design tokens (colours, fonts, corners), so what is drawn or
// built looks like the product without searching for it.

import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  COMPANY_FILE,
  designOf,
  drawableLook,
  readCompany,
} from "@software-factory/core";

// Most tokens told at once, and the longest value: a few lines, never a page.
const MOST_TOKENS = 30;
const LONGEST_VALUE = 80;
// The fonts and corners come first: the colours that follow are many.
const SHAPE = /^--(font|radius)/;

function designIn(root: string, project: string) {
  const settings = root ? readCompany(join(root, COMPANY_FILE)) : null;
  const design = settings && "company" in settings ? settings.company : {};
  return designOf(project, design);
}

// The tokens worth telling: those a drawing can keep (core's rule, quote
// marks off), short, fonts and corners first.
function lookOf(tokens: Record<string, string>): [string, string][] {
  return Object.entries(drawableLook(tokens))
    .filter(([, value]) => value.length <= LONGEST_VALUE)
    .sort(([a], [b]) => Number(SHAPE.test(b)) - Number(SHAPE.test(a)))
    .slice(0, MOST_TOKENS);
}

// The product's tokens a drawing's frame shows (the same ones Doodle is told).
export function lookTokens(root: string, project: string) {
  return Object.fromEntries(lookOf(designIn(root, project).tokens));
}

export function designWords(root: string, project: string): string {
  const { pages, tokens } = designIn(root, project);
  const looks = lookOf(tokens);
  if (pages.length === 0 && looks.length === 0) return "";
  return [
    "## How the product looks",
    ...(pages.length > 0
      ? [
          "Its design pages (components, colours, words, layouts). Read the one that fits before you draw or build, so it looks like the product:",
          ...pages.map((path) => `- ${path}${titleOf(project, path)}`),
        ]
      : []),
    ...(looks.length > 0
      ? [
          "Its colours, fonts and corners, as CSS variables (use these values, not your own):",
          looks.map(([name, value]) => `${name}: ${value}`).join("; "),
        ]
      : []),
  ].join("\n");
}

// ": <the first heading>", or nothing when the page has none.
function titleOf(project: string, path: string): string {
  const heading = readFileSync(join(project, path), "utf8")
    .split("\n")
    .find((line) => line.startsWith("# "));
  return heading ? `: ${heading.slice(2).trim()}` : "";
}
