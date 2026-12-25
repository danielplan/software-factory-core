// Reading a card's page. Kobble reads three things from an agent and nothing
// else: the word a step ends with, the ticks (`- [x]`, `- [ ]`) on the page,
// and a question asked with `ask` (ask.ts). The rest is shown as written and
// never judged.

import type { Page, PageLine, Proven } from "../../../page-view.ts";

const TICK = /^[-*] \[([ xX])\] +(.*)$/;
const FENCE = /^\s*(```|~~~)/;
const HEADING = /^# +(.*)$/;

type Part = { line: string; fenced: boolean };

// Each line of the text, and whether it is inside a code block, where a tick
// is an example and not one.
function partsOf(text: string): Part[] {
  let fence: string | null = null;
  return text.split(/\r?\n/).map((line) => {
    const mark = FENCE.exec(line)?.[1];
    const fenced = fence !== null || mark !== undefined;
    if (mark && fence === null) fence = mark;
    else if (mark === fence) fence = null;
    return { line, fenced };
  });
}

const dedented = (line: string) => line.replace(/^ {1,4}|^\t/, "");

const joined = (lines: string[]) => lines.join("\n").trim();

export function readPage(text: string): Page {
  const intro: string[] = [];
  const after: string[] = [];
  const found: { ok: boolean; text: string; body: string[] }[] = [];
  let open: { body: string[] } | null = null;
  let title: string | null = null;
  for (const { line, fenced } of partsOf(text)) {
    const tick = fenced && !open ? null : TICK.exec(line);
    if (tick) {
      const one = {
        ok: tick[1] !== " ",
        text: (tick[2] ?? "").trim(),
        body: [] as string[],
      };
      found.push(one);
      open = one;
    } else if (open && (line.trim() === "" || /^\s/.test(line))) {
      open.body.push(dedented(line));
    } else if (found.length > 0) {
      open = null;
      after.push(line);
    } else {
      const heading = !fenced && title === null ? HEADING.exec(line) : null;
      if (heading) title = (heading[1] ?? "").trim();
      else intro.push(line);
    }
  }
  const lines: PageLine[] = found.map((one) => ({
    ok: one.ok,
    text: one.text,
    body: joined(one.body),
  }));
  return { title, intro: joined(intro), lines, after: joined(after) };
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

// Whether every line is ticked: what a card needs, with "works" and
// Auto-merge on, to be merged by itself.
export function allProven(page: Page | null): boolean {
  return provenOf(page)?.open.length === 0;
}
