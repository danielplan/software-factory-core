// How the Docs page reads a project's docs: which parts there are, where a
// page and a link lead, what of a file's text is shown, and search.

import { type DocPart, type DocRow, PARTS } from "../api/schemas/docs.ts";

const OPENING = /(^|\/)(index|README)$/;

// A part with nothing but an index ("None yet.") has no pages; docs that are
// indexes only still show the parts they open.
export function partsWithPages(pages: readonly DocRow[]): DocPart[] {
  const having = (some: readonly DocRow[]) =>
    PARTS.filter((part) => some.some((page) => page.part === part));
  const written = having(pages.filter((page) => !OPENING.test(page.path)));
  return written.length > 0 ? written : having(pages);
}

// A part's overview is its folder's index; Design's is wherever the design
// pages are.
export function overviewOf(
  part: DocPart,
  pages: readonly DocRow[],
): string | null {
  if (part !== "design") {
    const home = `${part}/index`;
    return pages.some((page) => page.path === home) ? home : null;
  }
  const indexes = pages
    .filter((page) => page.part === part && /(^|\/)index$/.test(page.path))
    .sort((a, b) => a.path.length - b.path.length);
  return indexes[0]?.path ?? null;
}

// Where a page opens: a part's own index is the part's overview.
export function addressOf(path: string, pages: readonly DocRow[]): string {
  const part = PARTS.find((one) => overviewOf(one, pages) === path);
  if (part) return `/docs/${part}`;
  return `/docs/read/${path.split("/").map(encodeURIComponent).join("/")}`;
}

// The page an address after /docs names, when it is a page's.
export function pathOfAddress(
  open: string | null,
  pages: readonly DocRow[],
): string | null {
  if (open?.startsWith("read/")) return open.slice("read/".length);
  const part = partOfAddress(open, pages);
  return part ? overviewOf(part, pages) : null;
}

// The part an address after /docs is in; the first one for /docs itself.
export function partOfAddress(
  open: string | null,
  pages: readonly DocRow[],
): DocPart | null {
  if (open === null) return partsWithPages(pages)[0] ?? null;
  if (open.startsWith("read/")) {
    const path = open.slice("read/".length);
    return pages.find((page) => page.path === path)?.part ?? null;
  }
  return PARTS.find((part) => part === open) ?? null;
}

export type DocLink = { to: string } | { out: string } | null;

// Where a link written in the page `from` leads: inside the docs, out to the
// web, or nowhere (a file outside docs/, shown as plain words).
export function linkOf(
  from: string,
  href: string,
  pages: readonly DocRow[],
): DocLink {
  if (/^(https?:|mailto:)/i.test(href)) return { out: href };
  if (/^[a-z][a-z0-9+.-]*:/i.test(href)) return null;
  if (href.startsWith("#")) return { to: href };
  const [file = "", anchor] = href.split("#");
  const parts = from.split("/").slice(0, -1);
  for (const bit of decodeURIComponent(file).split("/")) {
    if (bit === "..") {
      if (parts.length === 0) return null;
      parts.pop();
    } else if (bit !== "." && bit !== "") parts.push(bit);
  }
  const named = parts.join("/").replace(/\.md$/i, "");
  const path = [named, `${named}/index`].find((one) =>
    pages.some((page) => page.path === one),
  );
  if (!path) return null;
  const hash = anchor ? `#${anchor}` : "";
  return { to: `${addressOf(path, pages)}${hash}` };
}

// The file's text as the page shows it: without its front matter, comments
// and what the head above it says already.
export function readable(markdown: string): string {
  return markdown
    .replace(/^---\n[\s\S]*?\n---\n/, "")
    .replaceAll(/<!--[\s\S]*?-->/g, "")
    .replace(/^# .*\n/m, "")
    .replace(/^\[Knowledge base\].*\n/m, "")
    .replace(/^\*\*Type:\*\*.*(\n(?!\n).+)*\n/m, "")
    .replace(/^\*\*Use it for:\*\*.*(\n(?!\n).+)*\n?/m, "")
    .trim();
}

export const idOf = (words: string): string =>
  words
    .toLowerCase()
    .replaceAll(/[^\p{L}\p{N}]+/gu, "-")
    .replaceAll(/^-|-$/g, "");

export const decisionNumber = (path: string): number =>
  Number(/(?:^|\/)(\d+)[a-z]?-[^/]*$/.exec(path)?.[1] ?? 0);

const MOST_FOUND = 12;

// The pages whose title or question holds the words, a title that fits
// first. A folder's index is found through its folder, not here.
export function search(pages: readonly DocRow[], asked: string): DocRow[] {
  const words = asked.trim().toLowerCase();
  if (words.length < 2) return [];
  const rank = (page: DocRow) => {
    const title = page.title.toLowerCase();
    if (title === words) return 0;
    if (title.startsWith(words)) return 1;
    return title.includes(words) ? 2 : 3;
  };
  return pages
    .filter(
      (page) =>
        !/(^|\/)index$/.test(page.path) &&
        `${page.title} ${page.about}`.toLowerCase().includes(words),
    )
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, MOST_FOUND);
}
