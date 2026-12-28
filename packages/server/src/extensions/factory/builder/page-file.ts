// The card's one page, saved with the card's run on its branch
// (factory/runs/issue-7.md): written by the agent with `note`, shown in
// Review and used for the pull request.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";

import type { BrowserOnly, Page } from "../../../page-view.ts";
import { PHONE_MARK, readPage } from "./page.ts";
import { pageName, runsFolderOf } from "./run-folder.ts";

export function pageFileOf(copy: string, card: number): string {
  return join(runsFolderOf(copy), pageName(card));
}

export function pageText(copy: string, card: number): string {
  const file = pageFileOf(copy, card);
  return existsSync(file) ? readFileSync(file, "utf8").trim() : "";
}

export function pageOf(copy: string, card: number): Page {
  return readPage(pageText(copy, card));
}

// A picture named by its full path is named from the page's folder, so the
// link opens wherever the page is read.
const inFolder = (text: string, folder: string): string =>
  text.replace(/\]\((\/[^)\s]+)\)/g, (all, path: string) => {
    const from = relative(folder, path).split(sep).join("/");
    return from.startsWith("..") ? all : `](${from})`;
  });

export function writePage(copy: string, card: number, text: string): void {
  const file = pageFileOf(copy, card);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${inFolder(text.trim(), dirname(file))}\n`);
}

// What Try it told the product's own command about the situation to make and
// the page to open (Try it, try-it/run.ts): passed on as it is, unread. Kept
// hidden on the page, so it travels with the card's branch.
export type TryWith = { open: string; setUp: string };

const TRY = /<!-- software-factory:try-it (\S+) -->/g;

export const withoutTryMark = (text: string) =>
  withoutUntestedDatabase(
    withoutUntried(text.replace(TRY, "").replace(PHONE_MARK, "")),
  ).trimEnd();

// The factory's own line that the database part was not tested, because no
// test database could be started (card 804).
const NO_DATABASE = "<!-- software-factory:no-database -->";
const NO_DATABASE_END = "<!-- /software-factory:no-database -->";

function untestedDatabaseOn(text: string): string {
  const from = text.indexOf(NO_DATABASE);
  const to = text.indexOf(NO_DATABASE_END);
  return from < 0 || to < from
    ? ""
    : text.slice(from, to + NO_DATABASE_END.length);
}

function withoutUntestedDatabase(text: string): string {
  const section = untestedDatabaseOn(text);
  if (!section) return text;
  const [before = "", after = ""] = text.split(section);
  return `${before.trimEnd()}${after}`;
}

// Put on the page when the step got no database, taken off when it got one.
export function writeUntestedDatabase(
  copy: string,
  card: number,
  problem: string | null,
): void {
  const text = pageText(copy, card);
  const rest = withoutUntestedDatabase(text).trim();
  if (!withoutTryMark(rest)) return;
  const section = problem
    ? `\n\n${NO_DATABASE}\n**The database part was not tested:** Kobble could not start a test database, because ${problem}.\n${NO_DATABASE_END}`
    : "";
  if (`${rest}${section}` !== text) writePage(copy, card, `${rest}${section}`);
}

// The agent's page, keeping the factory's line: the agent's words replace
// its own, never that one.
export function writeAgentPage(copy: string, card: number, words: string) {
  const kept = untestedDatabaseOn(pageText(copy, card));
  const own = withoutUntestedDatabase(words).trim();
  writePage(copy, card, kept ? `${own}\n\n${kept}` : own);
}

// The factory's own part of the page: the changed products that were never
// started while the card was tried (card 968).
const UNTRIED = /<!-- software-factory:untried (\S*) -->/;
const UNTRIED_END = "<!-- /software-factory:untried -->";

function withoutUntried(text: string): string {
  const from = UNTRIED.exec(text)?.index;
  const to = text.indexOf(UNTRIED_END);
  if (from === undefined || to < from) return text;
  return text.slice(0, from).trimEnd() + text.slice(to + UNTRIED_END.length);
}

export const untriedOn = (text: string): string[] =>
  UNTRIED.exec(text)?.[1]?.split(",") ?? [];

// Added to the page the agent wrote, or taken off when all ran; a page that
// says nothing stays empty.
export function writeUntried(
  copy: string,
  card: number,
  products: { id: string; name: string }[],
): void {
  const text = pageText(copy, card);
  const rest = withoutUntried(text);
  if (!withoutTryMark(rest)) return;
  const ids = products.map((one) => one.id).join(",");
  const names = products.map((one) => `- ${one.name}`).join("\n");
  const section =
    products.length > 0
      ? `\n\n<!-- software-factory:untried ${ids} -->\n## Changed, but not tried running\n\nThe card changes these, and they were never started while it was tried:\n\n${names}\n${UNTRIED_END}`
      : "";
  if (`${rest}${section}` !== text) writePage(copy, card, `${rest}${section}`);
}

// Added to the page the agent wrote; a page that says nothing stays empty.
export function writePhoneMark(
  copy: string,
  card: number,
  why: BrowserOnly,
): void {
  const text = pageText(copy, card);
  if (!withoutTryMark(text)) return;
  writePage(
    copy,
    card,
    `${text.replace(PHONE_MARK, "").trimEnd()}\n\n<!-- software-factory:phone-browser-only ${why} -->`,
  );
}

// Takes the page's words out; what Try it's button makes stays.
export function emptyPage(copy: string, card: number): void {
  const tryWith = tryWithOf(copy, card);
  writePage(copy, card, "");
  if (tryWith) writeTryWith(copy, card, tryWith);
}

export function writeTryWith(copy: string, card: number, tryWith: TryWith) {
  const mark = encodeURIComponent(JSON.stringify(tryWith));
  writePage(
    copy,
    card,
    `${pageText(copy, card).replace(TRY, "").trimEnd()}\n\n<!-- software-factory:try-it ${mark} -->`,
  );
}

export function tryWithOf(copy: string, card: number): TryWith | null {
  const found = [...pageText(copy, card).matchAll(TRY)].at(-1)?.[1];
  try {
    const value = found
      ? (JSON.parse(decodeURIComponent(found)) as Partial<TryWith>)
      : null;
    return value ? { open: value.open ?? "", setUp: value.setUp ?? "" } : null;
  } catch {
    return null;
  }
}
