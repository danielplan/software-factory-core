// The design pages: where a product's components, colours, words and layouts
// are described in the knowledge base, so Doodle's drawings and prototypes
// look like the product without searching for them each turn. The factory's
// settings name them once (`design` in factory.json, paths from the project's
// root: pages, and style files whose CSS variables are the product's design
// tokens). When none are named, the usual places are looked in: pages of
// docs/ called design*, and pages in a ui/, brand/ or design/ folder there.

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

// Most pages named at once: Doodle reads them every turn.
const MOST_PAGES = 12;
const FOLDERS = new Set(["ui", "brand", "design"]);

// The pages the usual places hold, shallowest first, as paths from the
// project's root.
export function findDesignPages(project: string): string[] {
  if (!existsSync(join(project, "docs"))) return [];
  return pagesIn(project, "docs", false)
    .sort((a, b) => depth(a) - depth(b) || a.localeCompare(b))
    .slice(0, MOST_PAGES);
}

function pagesIn(project: string, folder: string, inside: boolean): string[] {
  return readdirSync(join(project, folder), { withFileTypes: true }).flatMap(
    (entry) => {
      const path = `${folder}/${entry.name}`;
      if (entry.isDirectory())
        return entry.name.startsWith(".")
          ? []
          : pagesIn(project, path, inside || FOLDERS.has(entry.name));
      const page = entry.isFile() && /\.mdx?$/i.test(entry.name);
      const named = /^design/i.test(entry.name);
      return page && (inside || named) ? [path] : [];
    },
  );
}

function depth(path: string): number {
  return path.split("/").length;
}

// What a factory's settings say about its design pages.
export type DesignSettings = { design?: string[] | undefined };

// The pages Doodle reads and the tokens a drawing borrows: the pages the
// settings name (those that are there), else the usual places' (an empty
// list is the team's word that the product has none; a list whose pages
// are all gone is as if none were named).
export function designOf(
  project: string,
  settings: DesignSettings,
): { pages: string[]; tokens: Record<string, string> } {
  const asked = settings.design;
  const named = asked?.filter((path) => isFile(project, path)) ?? [];
  const listed =
    asked && (asked.length === 0 || named.length > 0)
      ? named
      : findDesignPages(project);
  return {
    pages: listed.filter((path) => !isStyle(path)),
    tokens: designTokens(project, listed),
  };
}

// The CSS variables set on :root (the light ones, not those inside a media
// query) in the style files among the paths. A file's own words only: a
// few lines of reading, as no CSS parser is in the core's packages.
export function designTokens(
  project: string,
  paths: string[],
): Record<string, string> {
  const tokens: Record<string, string> = {};
  for (const path of paths.filter(isStyle))
    if (isFile(project, path))
      for (const block of rootBlocks(readFileSync(join(project, path), "utf8")))
        for (const found of block.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g))
          if (found[1] && found[2]) tokens[found[1]] = found[2].trim();
  return tokens;
}

function isStyle(path: string): boolean {
  return /\.css$/i.test(path);
}

function isFile(project: string, path: string): boolean {
  const file = join(project, path);
  return existsSync(file) && statSync(file).isFile();
}

// The insides of the `:root { … }` blocks at the top of a style file.
function rootBlocks(css: string): string[] {
  const blocks: string[] = [];
  let level = 0;
  let selector = "";
  let start = 0;
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, "");
  for (let at = 0; at < plain.length; at++) {
    const char = plain[at];
    if (char === "{") {
      if (level === 0) {
        selector = plain.slice(start, at).trim();
        start = at + 1;
      }
      level++;
    } else if (char === "}") {
      level--;
      if (level === 0) {
        if (selector === ":root") blocks.push(plain.slice(start, at));
        start = at + 1;
      }
    } else if (char === ";" && level === 0) start = at + 1;
  }
  return blocks;
}
