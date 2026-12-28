// Which part of Kobble's Docs page a page of a project's docs/ belongs to.
// A part is its folder; Design is also wherever `design` in factory.json
// says, and a folder that is in none goes under How it's built, so nothing is
// hidden.

export const DOC_PARTS = [
  "design",
  "features",
  "built",
  "guides",
  "decisions",
  "lessons",
] as const;

export type DocPart = (typeof DOC_PARTS)[number];

const DESIGN_FOLDERS = new Set(["ui", "brand", "design"]);

// The folders (or single pages) of docs/ that hold the design pages, without
// "docs/" and ".md", from the design pages' paths from the project's root.
export function designRoots(pages: readonly string[]): string[] {
  const roots = pages.flatMap((page) => {
    const inside = /^docs\/(.+)\.mdx?$/i.exec(page)?.[1];
    if (!inside) return [];
    const parts = inside.split("/");
    if (parts.at(-1) === "index") return [parts.slice(0, -1).join("/")];
    const folder = parts.findIndex((part) => DESIGN_FOLDERS.has(part));
    return [parts.slice(0, folder + 1).join("/") || inside];
  });
  return roots.length > 0 ? [...new Set(roots)] : ["design"];
}

const within = (path: string, root: string) =>
  path === root || path.startsWith(`${root}/`);

// The part of a page, by its path in docs/ without ".md".
export function partOfDoc(path: string, roots: readonly string[]): DocPart {
  if (roots.some((root) => root && within(path, root))) return "design";
  return DOC_PARTS.find((part) => within(path, part)) ?? "built";
}
