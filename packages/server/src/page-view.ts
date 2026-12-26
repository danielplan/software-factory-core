// A card's one page, as the server and the dashboard both know it: what
// whoever tried it wrote, with its ticked and open lines read apart. Kobble
// reads nothing else in it (extensions/factory/builder/page.ts).

export type PageLine = {
  ok: boolean;
  // The words of the line.
  text: string;
  // What is written under it, in Markdown: shown when it is opened.
  body: string;
};

// Why a phone app was tried in the browser only.
export type BrowserOnly = "setup" | "memory" | "own-build";

export type Page = {
  // The first heading, without its mark; none when it has none.
  title: string | null;
  // What comes before the first line, in Markdown.
  intro: string;
  lines: PageLine[];
  // What comes after the lines, in Markdown.
  after: string;
  // Said when a phone app was tried without a simulator.
  browserOnly?: BrowserOnly;
};

// How much of a page was tried: its lines, and the ones left open.
export type Proven = {
  total: number;
  // The open lines, by their words.
  open: string[];
};

// The word Try it ends with.
export const VERDICTS = ["works", "broken", "needs you"] as const;
export type Verdict = (typeof VERDICTS)[number];

// Try it's word as a card shows it; `say`: with "needs you", what the person
// should decide or look at ("" when it said nothing).
export type TryWord = { word: Verdict; say: string };
