// The design pages: where a product's components, colours, words and layouts
// are described in the knowledge base, so Doodle's drawings and prototypes
// look like the product without searching for them each turn. The factory's
// settings name them once (`design` in factory.json, paths from the project's
// root: pages, and style files whose CSS variables are the product's design
// tokens). When none are named, the usual places are looked in: pages of
// docs/ called design*, and pages in a ui/, brand/ or design/ folder there.

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { fitsLookToken } from "../kobble/drawing.ts";
import { rootVariables } from "./design-tokens.ts";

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
export type DesignSettings = { design?: string[] };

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

// The CSS variables of the style files among the paths (design-tokens.ts),
// the way a drawing keeps them: quote marks taken off a font's name ("Inter
// Variable", sans-serif is the same font without them), and only what the
// board accepts (fitsLookToken, its one rule), so a drawing that borrows them
// is never refused for one.
export function designTokens(
  project: string,
  paths: string[],
): Record<string, string> {
  const written: Record<string, string> = {};
  for (const path of paths.filter(
    (one) => isStyle(one) && isFile(project, one),
  ))
    Object.assign(
      written,
      rootVariables(readFileSync(join(project, path), "utf8")),
    );
  return Object.fromEntries(
    Object.entries(written)
      .map(([name, value]) => [name, value.replaceAll(/["']/g, "").trim()])
      .filter(([name, value]) => value && fitsLookToken(name ?? "", value)),
  ) as Record<string, string>;
}

// Those of the paths that are not a file in the project.
export function missingDesignPaths(project: string, paths: string[]): string[] {
  return paths.filter((path) => !isFile(project, path));
}

function isStyle(path: string): boolean {
  return /\.css$/i.test(path);
}

function isFile(project: string, path: string): boolean {
  const file = join(project, path);
  return existsSync(file) && statSync(file).isFile();
}
