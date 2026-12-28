// The trail: the line of links under a page's title that says where it sits
// ("[Knowledge base](../index.md) · [Features](index.md)"). A page that moves
// gets it from its new place: the knowledge base, then the index of each
// folder on the way. What a page adds after those stays, and so does its own
// wording of an index that is still on the way.

import { posix } from "node:path";

import type { Edit } from "./edits.ts";
import { relinked } from "./link-edits.ts";
import {
  between,
  DOCS,
  folderOf,
  joined,
  leadsTo,
  type Page,
  placeOf,
  type Repo,
  wasAt,
} from "./place.ts";

const TOP = `${DOCS}/index.md`;

// What the old sections were called: a page that git moved by itself may
// still say so.
const OLD_NAME = /^(?:Reference|Explanation|How-to(?: guides)?|Tutorials)$/i;

type Crumb = { label: string; target: string };
type Trail = { from: number; to: number; crumbs: Crumb[] };

// The trail of a page: the first paragraph under its title, when it is
// nothing but links with a dot between them.
export function trailOf(text: string): Trail | null {
  const title = /^# .*\n\s*/m.exec(text);
  if (!title) return null;
  const from = title.index + title[0].length;
  const paragraph = (text.slice(from).split(/\n[ \t\r]*\n/)[0] ?? "").trimEnd();
  const crumbs = paragraph.split("·").map((piece) => {
    const found = /^\[(.+)\]\(([^()\s]+)\)$/.exec(piece.trim());
    return { label: found?.[1] ?? "", target: found?.[2] ?? "" };
  });
  return crumbs.every(({ target }) => target !== "")
    ? { from, to: from + paragraph.length, crumbs }
    : null;
}

const crumbsOf = (text: string): Crumb[] => trailOf(text)?.crumbs ?? [];

// The page with the place its trail was written for first: a page git moved
// by itself, with a branch's words, still has the trail of its old place.
export function writtenFor(page: Page, text: string): Page {
  const first = crumbsOf(text)[0]?.target;
  if (first === undefined) return page;
  const right = page.from.filter(
    (from) => joined(folderOf(from), first) === TOP,
  );
  return { to: page.to, from: [...new Set([...right, ...page.from])] };
}

// `titles`: the title of each index after the move, by its path.
export function trailEdits(
  repo: Repo,
  page: Page,
  text: string,
  titles: Map<string, string>,
): Edit[] {
  const [first, ...more] = crumbsOf(text);
  const from = wasAt(page);
  if (!first || page.to === TOP) return [];
  if (from === page.to && !more.some(({ label }) => OLD_NAME.test(label)))
    return [];
  if (joined(folderOf(from), first.target) !== TOP) return [];
  const old = indexesTo(from);
  const crumbs = more.map((crumb) => ({
    ...crumb,
    was: joined(folderOf(from), crumb.target),
    is: leadsTo(repo, page, crumb.target.split("#")[0] ?? ""),
  }));
  // An index the page left out of its trail before stays out.
  const leftOut = old
    .filter((index) => !crumbs.some(({ was }) => was === index))
    .map((index) => placeOf(repo.moves, index));
  const way = indexesTo(page.to).filter(
    (index) =>
      index !== page.to && repo.after.has(index) && !leftOut.includes(index),
  );
  // Two sections that became one have a new title.
  const mixed = repo.moves.together.map(({ into }) => `${DOCS}/${into}`);
  const said = (index: string): string => {
    const own = crumbs.find((crumb) => crumb.is === index)?.label;
    const title = titles.get(index) ?? posix.basename(folderOf(index));
    return mixed.includes(index) || OLD_NAME.test(own ?? "")
      ? title
      : (own ?? title);
  };
  const to = (index: string) => between(folderOf(page.to), index);
  const trail = [
    `[${first.label}](${to(TOP)})`,
    ...way.map((index) => `[${said(index)}](${to(index)})`),
    ...crumbs
      .filter(({ was, is }) => !old.includes(was) && !way.includes(is))
      .map(
        (crumb) => `[${crumb.label}](${relinked(repo, page, crumb.target)})`,
      ),
  ].join(" · ");
  const { from: start, to: end } = trailOf(text) ?? { from: 0, to: 0 };
  return [{ from: start, to: end, text: trail }];
}

// The index of each folder of docs/ on the way to a page, from the top.
function indexesTo(page: string): string[] {
  const folders = folderOf(page).split("/").slice(1);
  return folders.map((_, at) =>
    posix.join(DOCS, ...folders.slice(0, at + 1), "index.md"),
  );
}
