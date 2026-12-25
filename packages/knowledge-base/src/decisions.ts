// Decision records and their list. A decision takes the number of its card
// (card 962 records `0962-title.md`; a second one, or one whose number an
// older decision has, `0962b`, then `0962c`), so cards built side by side
// never take the same one. The list in `decisions/index.md` is written from
// the records, so two cards never clash on it (main-merge.ts in the core
// writes it again when main is brought in). A list that has grown long may
// be split: an index in a folder of its own (`decisions/first-fifty/`)
// keeps the records it names, and the main list holds all others.

import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// At least four digits, then a letter for a second decision, then a title.
export const DECISION_NAME = /^(\d{4,})([a-z]?)-([a-z0-9-]+)\.md$/;

export const LIST_COMMAND = "npx software-factory check-docs --write";

export const DECISION_INDEX = "index.md";

// The line above the list. Its date is when the numbering changed: records
// from before it keep their old order, ahead of the ones numbered by card,
// whose numbers can be lower in a young project.
const MARKER = "<!-- Written from the records";
const MARKED_SINCE = /after (\d{4}-\d{2}-\d{2})/;
const markerOf = (since: string): string =>
  `${MARKER} by \`${LIST_COMMAND}\`. Numbered by card after ${since}. -->`;

// A link, as a list item of a record has it.
const LINK = /\]\(([^()\s]+)\)/;

type Numbered = {
  file: string;
  number: number;
  digits: string;
  letter: string;
  date: string;
  title: string;
  note: string;
};

function field(text: string, name: string): string {
  const front = /^---\n([\s\S]*?)\n---\n/.exec(text)?.[1] ?? "";
  const value = new RegExp(`^${name}: *(.+)$`, "m").exec(front)?.[1] ?? "";
  return value.trim().replace(/^(["'])(.*)\1$/, "$2");
}

// What the list says after a record: what supersedes it, say. Nothing for a
// record that is plainly accepted.
const noteOf = (status: string): string =>
  status.replace(/^accepted(\s*[,;]\s*|$)/i, "");

// The records among these files (by name, with their text).
function numbered(records: Map<string, string>): Numbered[] {
  return [...records].flatMap(([file, text]) => {
    const [, digits, letter = "", slug = ""] = DECISION_NAME.exec(file) ?? [];
    if (!digits) return [];
    const heading = /^# (.*)$/m.exec(text)?.[1]?.trim() ?? slug;
    return [
      {
        file,
        number: Number(digits),
        digits,
        letter,
        date: field(text, "date"),
        title: heading.replace(/^\d{4,}[a-z]?: */, ""),
        note: noteOf(field(text, "status")),
      },
    ];
  });
}

const latestDate = (records: Map<string, string>): string =>
  numbered(records)
    .map((one) => one.date)
    .reduce((a, b) => (a > b ? a : b), "");

const byNumber = (a: Numbered, b: Numbered): number =>
  a.number - b.number ||
  a.letter.localeCompare(b.letter) ||
  a.file.localeCompare(b.file);

const itemOf = (one: Numbered, up: string): string => {
  const title = one.title.replace(/[[\]]/g, "\\$&");
  const note = one.note ? ` (${one.note})` : "";
  return `- [${one.digits}${one.letter}: ${title}](${up}${one.file})${note}`;
};

// A page's lines, an item of a list together with the lines that carry it on.
function blocksOf(page: string): string[] {
  const blocks: string[] = [];
  for (const line of page.trimEnd().split("\n")) {
    const last = blocks.at(-1);
    const carriesOn = /^\s/.test(line) && line.trim() !== "";
    if (carriesOn && last?.startsWith("- "))
      blocks[blocks.length - 1] = `${last}\n${line}`;
    else blocks.push(line);
  }
  return blocks;
}

// The record a list item links to, beside the list or one folder up, and
// where the link ends; none for any other line.
function linkOf(block: string): { file: string; end: number } | null {
  const link = block.startsWith("- ") ? LINK.exec(block) : null;
  const file = link?.[1]?.replace(/^\.\.?\//, "") ?? "";
  return link && DECISION_NAME.test(file)
    ? { file, end: link.index + link[0].length }
    : null;
}

// The records the list names, each with what the list says after its link.
export function listedRecords(
  index: string,
): { file: string; after: string }[] {
  return blocksOf(index).flatMap((block) => {
    const link = linkOf(block);
    if (!link) return [];
    return [{ file: link.file, after: block.slice(link.end).trim() }];
  });
}

// The index without its list: what stands around it, and where it stood.
function aroundList(index: string): {
  lines: string[];
  at: number;
  since: string | undefined;
} {
  const lines: string[] = [];
  let at = -1;
  let since: string | undefined;
  for (const block of blocksOf(index)) {
    const marker = block.startsWith(MARKER);
    if (marker || linkOf(block)) {
      if (at < 0) at = lines.length;
      if (marker) since ??= MARKED_SINCE.exec(block)?.[1];
    } else if (block !== "" || lines.at(-1) !== "") lines.push(block);
  }
  return { lines, at: at < 0 ? lines.length : at, since };
}

export const sinceOf = (index: string): string | undefined =>
  aroundList(index).since;

// The index with only the line above its list left, where the list stood:
// what two sides of a merge wrote by hand.
export function listAside(index: string, since: string): string {
  const { lines, at } = aroundList(index);
  return [...lines.slice(0, at), markerOf(since), ...lines.slice(at), ""].join(
    "\n",
  );
}

// The index with its list written from the records; as it is when there are
// none. `since` stands in when the index names no date yet.
export function writtenList(
  index: string,
  records: Map<string, string>,
  since?: string,
  up = "",
): string {
  const all = numbered(records);
  if (all.length === 0) return index;
  const around = aroundList(index);
  const changed = around.since ?? since ?? latestDate(records);
  const later = (one: Numbered) => (one.date > changed ? 1 : 0);
  const list = all
    .toSorted((a, b) => later(a) - later(b) || byNumber(a, b))
    .map((one) => itemOf(one, up));
  const before = trimmed(around.lines.slice(0, around.at));
  const after = trimmed(around.lines.slice(around.at));
  return [
    ...before,
    "",
    markerOf(changed),
    "",
    ...list,
    ...(after.length > 0 ? ["", ...after] : []),
    "",
  ].join("\n");
}

function trimmed(lines: string[]): string[] {
  const from = lines.findIndex((line) => line !== "");
  if (from < 0) return [];
  return lines.slice(from, lines.findLastIndex((line) => line !== "") + 1);
}

// Each record that has a number another has already: the earlier one keeps
// it, and the others are told the name to use.
export function sameNumbers(
  records: Map<string, string>,
): { file: string; message: string }[] {
  const all = numbered(records);
  const taken = new Set(all.map((one) => `${String(one.number)}${one.letter}`));
  const first = new Map<string, Numbered>();
  const problems: { file: string; message: string }[] = [];
  const oldest = all.toSorted(
    (a, b) => a.date.localeCompare(b.date) || a.file.localeCompare(b.file),
  );
  for (const one of oldest) {
    const key = `${String(one.number)}${one.letter}`;
    const holder = first.get(key);
    if (!holder) {
      first.set(key, one);
      continue;
    }
    let letter = "b";
    while (taken.has(`${String(one.number)}${letter}`))
      letter = String.fromCharCode(letter.charCodeAt(0) + 1);
    taken.add(`${String(one.number)}${letter}`);
    const slug = one.file.slice(one.file.indexOf("-"));
    problems.push({
      file: one.file,
      message: `Decision number ${one.digits}${one.letter} is taken by ${holder.file}: name this one ${one.digits}${letter}${slug}`,
    });
  }
  return problems;
}

// The records of a decisions folder, by name.
export function recordsIn(folder: string): Map<string, string> {
  return new Map(
    readdirSync(folder)
      .filter((name) => DECISION_NAME.test(name))
      .map((name) => [name, readFileSync(join(folder, name), "utf8")]),
  );
}

// The lists of a decisions folder as the records say them, by their path in
// it: its `index.md`, and any index in a folder below that names records.
export function writtenLists(
  lists: Map<string, string>,
  records: Map<string, string>,
  since = sinceOf(lists.get(DECISION_INDEX) ?? "") ?? latestDate(records),
): Map<string, string> {
  const kept = new Map(
    [...lists]
      .filter(([path]) => path !== DECISION_INDEX)
      .map(([path, text]) => [
        path,
        new Set(listedRecords(text).map(({ file }) => file)),
      ]),
  );
  const elsewhere = new Set([...kept.values()].flatMap((names) => [...names]));
  return new Map(
    [...lists].map(([path, text]) => {
      const names = kept.get(path);
      const own = [...records].filter(([file]) =>
        names ? names.has(file) : !elsewhere.has(file),
      );
      const up = names ? "../" : "";
      return [path, writtenList(text, new Map(own), since, up)];
    }),
  );
}

// The indexes of a decisions folder, by their path in it.
export function listsIn(folder: string): Map<string, string> {
  const below = readdirSync(folder, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => `${entry.name}/${DECISION_INDEX}`);
  return new Map(
    [DECISION_INDEX, ...below]
      .filter((path) => existsSync(join(folder, path)))
      .map((path) => [path, readFileSync(join(folder, path), "utf8")]),
  );
}

// One list of a folder, after a merge brought the records of both sides
// together: `text` is what stands around it, merged; `sides` are the list as
// each side had it. A list below the folder keeps the records any side named
// there.
export function listAfterMerge(
  folder: string,
  path: string,
  text: string,
  sides: string[],
  since: string,
): string | undefined {
  const records = recordsIn(folder);
  if (path === DECISION_INDEX)
    return writtenLists(listsIn(folder).set(path, text), records, since).get(
      path,
    );
  const named = new Set(
    sides.flatMap((side) => listedRecords(side).map(({ file }) => file)),
  );
  const own = new Map([...records].filter(([file]) => named.has(file)));
  return writtenList(text, own, since, "../");
}

// Writes the lists of a decisions folder again; whether one changed.
export function writeDecisionList(folder: string): boolean {
  const lists = listsIn(folder);
  let changed = false;
  for (const [path, written] of writtenLists(lists, recordsIn(folder)))
    if (written !== lists.get(path)) {
      writeFileSync(join(folder, path), written);
      changed = true;
    }
  return changed;
}
