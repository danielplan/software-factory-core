// Paths written as words, in any text file: `docs/reference/ui/index.md` in a
// comment, a setting or a page, and, inside docs/, paths from docs/ or from
// the page in backticks (`reference/features/`). Only what clearly names the
// project's docs/ is changed: never a longer word, another site's address or
// another folder's docs/.
// docs-by-topic: leave as it is (it names the old folders on purpose).

import { pathIn } from "../paths.ts";
import type { Edit } from "./edits.ts";
import { OLD, placeAfter } from "./moves.ts";
import {
  between,
  DOCS,
  folderOf,
  hasOwnDocs,
  insideDocs,
  joined,
  type Page,
  placeOf,
  type Repo,
  wasAt,
} from "./place.ts";

// What a path may stand after: not a letter or another folder; a line break
// as JSON writes it (\n) counts as a break.
const START = String.raw`(?:(?<![\w/.@$~%+}\\-])|(?<=\\[nrt]))`;
const LEAD = String.raw`((?:\.{1,2}\/)*|\$\{?FACTORY_PROJECT\}?\/)`;
const REST = "[^\\s\"'`<>()[\\]{}|*,;:!?#$\\\\=&…]*";
const WRITTEN = new RegExp(
  `${START}${LEAD}${DOCS}/(${OLD}(?![\\w-])${REST})`,
  "g",
);

// After `reference/`, a pattern, a gap to fill in or the end of the line,
// where the path may go on below: that folder's pages go to more than one new
// folder, so nobody can say which is meant.
const isOpen = (path: string, next: string): boolean =>
  /^reference\/?$/.test(path) && /^(?:[*{<$…\n]|\.\.\.)/.test(next);

export function writtenEdits(repo: Repo, page: Page, text: string): Edit[] {
  return [...text.matchAll(WRITTEN)].flatMap((found) => {
    const [whole, lead = "", rest = ""] = found;
    // A full stop after the path ends the sentence.
    const path = withoutStops(rest);
    const end = found.index + whole.length - rest.length + path.length;
    const place = placeAfter(repo.moves, path);
    if (place === path || isOpen(path, text.slice(end, end + 3))) return [];
    const start = leadAfter(repo, page, lead, path);
    if (start === null) return [];
    return [{ from: found.index, to: end, text: `${start}${DOCS}/${place}` }];
  });
}

function withoutStops(path: string): string {
  let end = path.length;
  while (path[end - 1] === ".") end -= 1;
  return path.slice(0, end);
}

// What stands before docs/ after the move; null when it is another docs/.
function leadAfter(
  repo: Repo,
  page: Page,
  lead: string,
  inside: string,
): string | null {
  const from = wasAt(page);
  if (lead === "") return hasOwnDocs(repo, from, inside) ? null : lead;
  if (!lead.startsWith(".")) return lead;
  const docs = joined(folderOf(from), lead + DOCS);
  // Out of the project's folder: the docs of the repository around it.
  if (docs.startsWith("../")) return null;
  // Dots that lead nowhere count from another place (where a program runs).
  if (docs !== DOCS) return repo.before.has(docs) ? null : lead;
  return from === page.to ? lead : `${between(folderOf(page.to), ".")}/`;
}

const SPAN = /(?<!`)`([^`\n]+)`(?!`)/g;

// The paths in backticks of a page in docs/ that do not start with docs/.
export function spanEdits(repo: Repo, page: Page, text: string): Edit[] {
  if (insideDocs(page.to) === null) return [];
  return [...text.matchAll(SPAN)].flatMap((found) => {
    const code = found[1] ?? "";
    const now = spanAfter(repo, page, code);
    if (now === code) return [];
    const from = found.index + 1;
    return [{ from, to: from + code.length, text: now }];
  });
}

function spanAfter(repo: Repo, page: Page, code: string): string {
  const path = code.replace(/\/$/, "");
  // The old folder alone is left to a person: a sentence about it says how
  // the pages were sorted.
  if (repo.before.has(path) || new RegExp(`^${OLD}$`).test(path)) return code;
  const near = joined(folderOf(wasAt(page)), code);
  const clear = pathIn(code) !== null || /^\.\.\/[\w./-]+$/.test(code);
  if (!clear || insideDocs(near) === null || !repo.before.has(near)) {
    const now = fromDocs(repo, code);
    return now === code ? inFull(repo, page, code) : now;
  }
  const place = placeOf(repo.moves, near);
  if (joined(folderOf(page.to), code) === place) return code;
  const slash = code.endsWith("/") ? "/" : "";
  return code.startsWith("../")
    ? between(folderOf(page.to), place) + slash
    : (insideDocs(place) ?? place) + slash;
}

// A path from docs/ that goes on after the old folder, perhaps with a gap to
// fill in (`how-to/<task>.md`).
function fromDocs(repo: Repo, code: string): string {
  if (!new RegExp(`^${OLD}/.`).test(code) || /\s/.test(code)) return code;
  const path = /^[^<>*{}$…]*/.exec(code)?.[0] ?? "";
  if (isOpen(path, code.slice(path.length))) return code;
  return placeAfter(repo.moves, path) + code.slice(path.length);
}

// A path that never was about docs/ but reads so now (`features/cart/x.ts`,
// once there is docs/features/): written from the project's folder when only
// one place in the project can be meant.
function inFull(repo: Repo, page: Page, code: string): string {
  if (!readsAsDocs(repo, page, code)) return code;
  const end = `/${code.replace(/\/$/, "")}`;
  const places = [...repo.before].filter((path) => path.endsWith(end));
  const slash = code.endsWith("/") ? "/" : "";
  return places.length === 1 ? `${places[0] ?? ""}${slash}` : code;
}

// Whether a path in backticks seems to start in docs/ since the move, and
// leads nowhere there: the knowledge base's checks find it missing.
export function readsAsDocs(repo: Repo, page: Page, code: string): boolean {
  if (pathIn(code) === null) return false;
  const top = `${DOCS}/${code.split("/")[0] ?? ""}`;
  return (
    repo.after.has(top) &&
    !repo.before.has(top) &&
    ![joined(DOCS, code), joined(folderOf(page.to), code)].some((place) =>
      repo.after.has(place),
    )
  );
}

export const spansOf = (line: string): string[] =>
  [...line.matchAll(SPAN)].map((found) => found[1] ?? "");
