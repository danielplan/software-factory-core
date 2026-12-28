// A part of the docs as its folder: folders and pages by their titles, in
// the order each folder's index lists them (decisions newest first).

import type { DocPart, DocRow } from "../api/schemas/docs.ts";
import { decisionNumber } from "./docs.ts";

export type DocFile = { path: string; title: string; order: number };

export type DocFolder = {
  path: string;
  title: string;
  index: string | null;
  order: number;
  folders: DocFolder[];
  files: DocFile[];
};

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

// A page's words in a list: a lesson's without "Lessons on".
export const shortTitle = (page: Pick<DocRow, "name" | "title">): string =>
  capital(
    (page.name ?? page.title).replace(
      /^Lessons?(:| about| from| on| for)? (the )?/i,
      "",
    ),
  );

const folder = (path: string): DocFolder => ({
  path,
  title: capital(path.split("/").at(-1)?.replaceAll("-", " ") ?? ""),
  index: null,
  order: Number.POSITIVE_INFINITY,
  folders: [],
  files: [],
});

function fileOf(page: DocRow): DocFile {
  const number = page.part === "decisions" ? decisionNumber(page.path) : 0;
  return {
    path: page.path,
    title: number ? `${String(number)} ${page.title}` : shortTitle(page),
    order: page.order,
  };
}

function place(root: DocFolder, page: DocRow): void {
  const bits = page.path.split("/");
  const name = bits.pop();
  let at = root;
  for (const bit of bits) {
    const under = at.path ? `${at.path}/${bit}` : bit;
    const next = at.folders.find((one) => one.path === under) ?? folder(under);
    if (!at.folders.includes(next)) at.folders.push(next);
    at = next;
  }
  if (name !== "index") {
    at.files.push(fileOf(page));
    return;
  }
  at.index = page.path;
  at.order = page.order;
  at.title = shortTitle({ name: null, title: page.title });
}

export const pagesIn = (at: DocFolder): number =>
  at.files.length + at.folders.reduce((sum, inner) => sum + pagesIn(inner), 0);

function sort(at: DocFolder, part: DocPart): void {
  at.folders.forEach((one) => {
    sort(one, part);
  });
  // A folder with nothing but its index ("None yet.") has no pages.
  at.folders = at.folders.filter((one) => pagesIn(one) > 0);
  // A folder without an index stands where its first page is listed.
  for (const one of at.folders.filter((one) => one.index === null))
    one.order = Math.min(
      ...one.files.map((file) => file.order),
      ...one.folders.map((inner) => inner.order),
    );
  const byTitle = (a: { title: string }, b: { title: string }) =>
    a.title.localeCompare(b.title);
  at.folders.sort((a, b) => a.order - b.order || byTitle(a, b));
  at.files.sort(
    part === "decisions"
      ? (a, b) => decisionNumber(b.path) - decisionNumber(a.path)
      : (a, b) => a.order - b.order || byTitle(a, b),
  );
}

export function treeOf(part: DocPart, pages: readonly DocRow[]): DocFolder {
  let root = folder("");
  // The knowledge base's own first page is a page like any other.
  const home = pages.find((one) => one.path === "index" && one.part === part);
  for (const page of pages.filter((one) => one.part === part && one !== home))
    place(root, page);
  // Down to the part's own folder: nothing but one folder above it.
  while (!root.index && root.files.length === 0 && root.folders.length === 1) {
    const [only] = root.folders;
    if (only) root = only;
  }
  sort(root, part);
  if (home)
    root.files.unshift({ path: home.path, title: home.title, order: 0 });
  return root;
}

// The pages in the order they stand in the tree, a folder's overview first.
export const ordered = (at: DocFolder): string[] => [
  ...(at.index ? [at.index] : []),
  ...at.files.map((file) => file.path),
  ...at.folders.flatMap(ordered),
];

// The folders above a page, the ones the tree opens to show it.
export const foldersAbove = (path: string | null): string[] =>
  path
    ? path
        .split("/")
        .slice(0, -1)
        .map((_, at, all) => all.slice(0, at + 1).join("/"))
    : [];
