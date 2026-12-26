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
  text.replace(TRY, "").replace(PHONE_MARK, "").trimEnd();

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
