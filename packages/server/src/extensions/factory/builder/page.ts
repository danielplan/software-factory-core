// Reading a card's page. Kobble reads three things from an agent and nothing
// else: the word a step ends with, the ticks (`- [x]`, `- [ ]`) on the page,
// and a question asked with `ask` (ask.ts). The rest is shown as written and
// never judged.

import type {
  BrowserOnly,
  Page,
  PageLine,
  Proven,
} from "../../../page-view.ts";

const TICK = /^[-*] \[([ xX])\] (.*)$/;
const FENCE = /^\s*(```|~~~)/;
const HEADING = /^# (.*)$/;
// The factory's own note that the phone app was tried without a simulator.
export const PHONE_MARK =
  /\n*<!-- software-factory:phone-browser-only (setup|memory|own-build) -->/g;

type Part = { line: string; fenced: boolean };

// Each line of the text, and whether it is inside a code block, where a tick
// is an example and not one.
function partsOf(text: string): Part[] {
  let inside = "";
  return text.split(/\r?\n/).map((line) => {
    const mark = FENCE.exec(line)?.[1] ?? "";
    const fenced = inside !== "" || mark !== "";
    if (inside === "") inside = mark;
    else if (mark === inside) inside = "";
    return { line, fenced };
  });
}

const dedented = (line: string) => line.replace(/^ {1,4}|^\t/, "");

const joined = (lines: string[]) => lines.join("\n").trim();

type Found = { ok: boolean; text: string; body: string[] };

// A line that is under the one before it: blank, or indented.
const under = (line: string) => line.trim() === "" || /^\s/.test(line);

function tickOf({ line, fenced }: Part, open: Found | null): Found | null {
  const tick = fenced && !open ? null : TICK.exec(line);
  if (!tick) return null;
  return { ok: tick[1] !== " ", text: (tick[2] ?? "").trim(), body: [] };
}

// The lines with their ticks, and the text before and after them.
function sorted(text: string) {
  const intro: Part[] = [];
  const after: string[] = [];
  const found: Found[] = [];
  let open: Found | null = null;
  for (const part of partsOf(text)) {
    const tick = tickOf(part, open);
    if (tick) {
      found.push(tick);
      open = tick;
    } else if (open && under(part.line)) open.body.push(dedented(part.line));
    else if (found.length === 0) intro.push(part);
    else {
      open = null;
      after.push(part.line);
    }
  }
  return { intro, found, after };
}

export function readPage(written: string): Page {
  const browserOnly = [...written.matchAll(PHONE_MARK)].at(-1)?.[1];
  const { intro, found, after } = sorted(written.replace(PHONE_MARK, ""));
  const heading = intro.find((one) => !one.fenced && HEADING.test(one.line));
  const lines: PageLine[] = found.map((one) => ({
    ok: one.ok,
    text: one.text,
    body: joined(one.body),
  }));
  return {
    title: heading ? heading.line.slice(2).trim() : null,
    intro: joined(
      intro.filter((one) => one !== heading).map((one) => one.line),
    ),
    lines,
    after: joined(after),
    ...(browserOnly ? { browserOnly: browserOnly as BrowserOnly } : {}),
  };
}

// How much the page proves; null for one without ticks, which says nothing
// was proven and is shown without a number.
export function provenOf(page: Page | null): Proven | null {
  if (!page || page.lines.length === 0) return null;
  return {
    total: page.lines.length,
    open: page.lines.filter((one) => !one.ok).map((one) => one.text),
  };
}

// Whether at least one line is ticked: a card with no page, or with nothing
// ticked, is never merged by itself, whatever Try it's word is.
export function someProven(page: Page | null): boolean {
  const proven = provenOf(page);
  return proven !== null && proven.open.length < proven.total;
}
