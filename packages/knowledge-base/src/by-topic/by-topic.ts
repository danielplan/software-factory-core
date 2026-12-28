// A project's docs/ sorted by topic instead of by kind (layout.ts), worked
// out without touching a file: which files move, and the new text of every
// file in the repository that points at one that moved. Whoever calls it
// writes the result (the server's docs-by-topic command, the upgrade).

import { posix } from "node:path";

import { isMarkdown } from "../files.ts";
import { newPlace } from "../layout.ts";
import { isOverview, writtenOverview } from "../overviews.ts";
import { astray } from "./astray.ts";
import { edited } from "./edits.ts";
import { linkEdits } from "./link-edits.ts";
import { isIndex, type Moves, movesOf, type Together } from "./moves.ts";
import {
  EXPLAINERS,
  isUntouched,
  saysNothingYet,
  sentenceNow,
} from "./old-template.ts";
import { DOCS, insideDocs, pageOf, repoOf } from "./place.ts";
import type { Repo } from "./place.ts";
import { stillNamed } from "./still-named.ts";
import { retitled, titleOf, together } from "./together.ts";
import { trailEdits, writtenFor } from "./trail.ts";
import { spanEdits, writtenEdits } from "./written.ts";

export type ToMove = {
  // Every file the project keeps, from its folder, with those in docs/.
  files: string[];
  // A file's content.
  read: (file: string) => Buffer;
  // The new template's page, by its path inside docs/.
  template: (page: string) => string;
};

export type ByTopic = {
  // Old path to new; files that are not in a new place of their own (an
  // index brought into another, a file already there) are in `gone`.
  moved: Map<string, string>;
  gone: string[];
  // The new text of each file that changes, by its new path.
  texts: Map<string, string>;
  // Files that moved nowhere or moved, with a link or path corrected.
  corrected: string[];
  together: Together[];
  renamed: Moves["renamed"];
  // Pages from the old template, unchanged, that are the new one's now.
  replaced: string[];
  // Pages of the team's own that explain the old folders.
  explain: string[];
  // Lines that still name an old folder, by file.
  named: Map<string, number[]>;
};

// Words that keep a file as it is: one that names the old folders on purpose.
export const KEEP_MARK = "docs-by-topic: leave as it is";

const LOCK_FILE =
  /(?:^|\/)(?:package-lock\.json|npm-shrinkwrap\.json|pnpm-lock\.yaml|bun\.lockb?|[^/]*\.lock|[^/]*\.lockfile|go\.sum)$/;

export const isSortedByKind = (inside: string[]): boolean =>
  inside.some((path) => newPlace(path) !== null);

export function byTopic(given: ToMove): ByTopic {
  const inside = given.files.flatMap((file) => insideDocs(file) ?? []);
  const texts = textsOf(given);
  const lost = astray(
    new Map([...texts].map(([file, text]) => [insideDocs(file) ?? "", text])),
  );
  const first = worked(given, texts, movesOf(inside, lost));
  // A file that is at its new place already, word for word, was moved before
  // and brought back by a branch: the one there stands for it.
  const twins = first.renamed
    .filter(({ from, wanted, to }) => sameNow(given, first, from, wanted, to))
    .map(({ from }) => from);
  return twins.length === 0
    ? first
    : worked(
        given,
        texts,
        movesOf(inside, lost, new Set(twins)),
        new Set(twins),
      );
}

function sameNow(
  given: ToMove,
  now: ByTopic,
  from: string,
  wanted: string,
  to: string,
): boolean {
  const there = `${DOCS}/${wanted}`;
  if (!given.files.includes(there)) return false;
  const text = (place: string, file: string) =>
    now.texts.get(`${DOCS}/${place}`) ?? given.read(file).toString("latin1");
  return text(to, `${DOCS}/${from}`) === text(wanted, there);
}

// The text files the move may change, by their path before it.
function textsOf({ files, read }: ToMove): Map<string, string> {
  const texts = new Map<string, string>();
  for (const file of files) {
    if (LOCK_FILE.test(file) || file.startsWith(`${DOCS}/sources/`)) continue;
    const text = asText(read(file));
    if (text !== null && !text.includes(KEEP_MARK)) texts.set(file, text);
  }
  return texts;
}

function asText(content: Buffer): string | null {
  if (content.includes(0)) return null;
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
      content,
    );
  } catch {
    return null;
  }
}

function worked(
  given: ToMove,
  before: Map<string, string>,
  moves: Moves,
  twins = new Set<string>(),
): ByTopic {
  const repo = repoOf(given.files, moves);
  const titles = titlesAfter(repo, before);
  const now = new Map<string, string>();
  const replaced: string[] = [];
  for (const [file, text] of before) {
    const fresh = freshPage(given, repo, file, text);
    if (fresh !== null) replaced.push(pageOf(repo, file).to);
    now.set(file, fresh ?? corrected(repo, file, text, titles));
  }
  const after = new Map<string, string>();
  for (const [file, text] of now)
    if (!isTogether(moves, file) && !twins.has(insideDocs(file) ?? ""))
      after.set(pageOf(repo, file).to, text);
  for (const one of moves.together) {
    const [text, fresh] = broughtTogether(given, one, before, now);
    after.set(`${DOCS}/${one.into}`, text);
    if (fresh) replaced.push(`${DOCS}/${one.into}`);
  }
  listed(given, after);
  return result(repo, { given, before, now, after, twins, replaced });
}

// The new template's page, for one that explains the old folders as the old
// template did; null for any other.
function freshPage(
  given: ToMove,
  repo: Repo,
  file: string,
  text: string,
): string | null {
  const inside = insideDocs(file) ?? "";
  if (!EXPLAINERS.includes(inside) || !isUntouched(inside, text)) return null;
  return given.template(insideDocs(pageOf(repo, file).to) ?? inside);
}

const isTogether = (moves: Moves, file: string): boolean =>
  moves.together.some(
    ({ into, from }) =>
      file === `${DOCS}/${into}` || from.includes(insideDocs(file) ?? ""),
  );

// One file's text with everything in it that points at a moved file set.
function corrected(
  repo: Repo,
  file: string,
  text: string,
  titles: Map<string, string>,
): string {
  const markdown = /\.(?:md|mdx|markdown)$/i.test(file);
  const page = markdown
    ? writtenFor(pageOf(repo, file), text)
    : pageOf(repo, file);
  const edits = markdown
    ? [
        ...trailEdits(repo, page, text, titles),
        ...linkEdits(repo, page, text),
        ...writtenEdits(repo, page, text),
        ...spanEdits(repo, page, text),
      ]
    : writtenEdits(repo, page, text);
  const now = sentenceNow(edited(text, edits));
  const inside = insideDocs(page.to) ?? "";
  const alone = !repo.moves.together.some(({ into }) => into === inside);
  return alone && page.from[0] !== page.to ? retitled(inside, now) : now;
}

// The title of each index after the move, by its path: of two brought
// together, the first one's.
function titlesAfter(
  repo: Repo,
  texts: Map<string, string>,
): Map<string, string> {
  const titles = new Map<string, string>();
  for (const [file, text] of texts) {
    const inside = insideDocs(pageOf(repo, file).to);
    if (inside === null || !isIndex(inside)) continue;
    const one = repo.moves.together.find(({ into }) => into === inside);
    const first = one && !one.there ? one.from[0] : undefined;
    if (one?.there === true && file !== `${DOCS}/${inside}`) continue;
    if (first !== undefined && file !== `${DOCS}/${first}`) continue;
    const title = titleOf(retitled(inside, text));
    if (title !== undefined) titles.set(`${DOCS}/${inside}`, title);
  }
  return titles;
}

// The page several indexes become, and whether it is the new template's:
// where every one is as the old template had it. One that only said "none
// yet" adds nothing.
function broughtTogether(
  given: ToMove,
  { into, from, there }: Together,
  before: Map<string, string>,
  now: Map<string, string>,
): [string, boolean] {
  const old = (page: string) => before.get(`${DOCS}/${page}`) ?? "";
  if (!there && from.every((page) => isUntouched(page, old(page))))
    return [given.template(into), true];
  const say = from.filter((page) => !saysNothingYet(page, old(page)));
  const pages = [...(there ? [into] : []), ...say].map(
    (page) => now.get(`${DOCS}/${page}`) ?? "",
  );
  const [first = "", ...more] = pages;
  const start = there ? first : retitled(into, first);
  return [
    more.reduce((page, next) => together(page, next, there), start),
    false,
  ];
}

// The overviews written again from the pages where they are now.
function listed(given: ToMove, after: Map<string, string>): void {
  const pages = new Map<string, string>();
  for (const [file, text] of after) {
    const inside = insideDocs(file);
    if (inside !== null && isMarkdown(inside)) pages.set(inside, text);
  }
  // The pages kept as they are count too.
  for (const file of given.files) {
    const inside = insideDocs(file);
    if (inside === null || !isMarkdown(inside) || newPlace(inside)) continue;
    if (!pages.has(inside)) pages.set(inside, given.read(file).toString());
  }
  for (const [page, text] of pages) {
    if (!isIndex(page) || !isOverview(text)) continue;
    const written = writtenOverview(page, pages);
    pages.set(page, written);
    after.set(posix.join(DOCS, page), written);
  }
}

type Work = {
  given: ToMove;
  before: Map<string, string>;
  now: Map<string, string>;
  after: Map<string, string>;
  twins: Set<string>;
  replaced: string[];
};

function result(repo: Repo, work: Work): ByTopic {
  const { given, before, now, after, twins, replaced } = work;
  const { files, together: brought, renamed } = repo.moves;
  const moved = new Map<string, string>();
  const gone: string[] = [];
  const places = new Set(given.files);
  for (const [from, to] of files) {
    const place = `${DOCS}/${to}`;
    if (twins.has(from) || places.has(place)) gone.push(`${DOCS}/${from}`);
    else moved.set(`${DOCS}/${from}`, place);
    places.add(place);
  }
  const was = new Map(
    [...before].map(([file, text]) => [moved.get(file) ?? file, text]),
  );
  const texts = new Map(
    [...after].filter(([place, text]) => was.get(place) !== text),
  );
  const named = new Map<string, number[]>();
  const explain = EXPLAINERS.map(
    (page) => pageOf(repo, `${DOCS}/${page}`).to,
  ).filter(
    (page) =>
      !replaced.includes(page) && /di[aá]taxis/i.test(after.get(page) ?? ""),
  );
  for (const [file, text] of after) {
    const lines = explain.includes(file) ? [] : stillNamed(repo, file, text);
    if (lines.length > 0) named.set(file, lines);
  }
  return {
    moved,
    gone,
    texts,
    corrected: [...now]
      .filter(([file, text]) => before.get(file) !== text)
      .map(([file]) => file),
    together: brought,
    renamed,
    replaced,
    explain,
    named,
  };
}
