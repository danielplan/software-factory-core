// What a card in Review or Done says, read back from its last note: the
// card's page as it was (its ticks read), and the word Try it ended with. It
// rides on the note as a hidden block, so a card shows it on every computer.
// A note from before pages holds a proof list or lines not proven: they are
// read as lines with ticks.

import type { Message } from "../../../code-host.ts";
import type {
  Page,
  PageLine,
  Proven,
  TryWord,
  Verdict,
} from "../../../page-view.ts";
import { VERDICTS } from "../../../page-view.ts";
import { provenOf } from "./page.ts";
import { readNote } from "./protocol.ts";

export type Reviewed = {
  page: Page;
  word: Verdict | null;
  // With "needs you": what the person should decide or look at.
  say?: string;
};

type Thread = readonly Pick<Message, "body">[];

const PAGE = /<!-- software-factory:page (\S+) -->/;
const PROOF = /<!-- software-factory:proof (\S+) -->/;
const NOT_PROVEN = /<!-- software-factory:not-proven (\S+) -->/;
// Every hidden mark of a review note, past and present.
const MARKS =
  /<!-- software-factory:(?:page|proof|not-proven|not-checked|learned|answer) \S+ -->/g;

export const withoutReviewMarks = (text: string) => text.replace(MARKS, "");

export function pageMark(reviewed: Reviewed): string {
  return `<!-- software-factory:page ${encodeURIComponent(JSON.stringify(reviewed))} -->`;
}

// What a mark holds; nothing when it is missing or damaged.
function marked(mark: RegExp, body: string): unknown {
  const found = mark.exec(body)?.[1];
  try {
    return found ? JSON.parse(decodeURIComponent(found)) : null;
  } catch {
    return null;
  }
}

const text = (value: unknown) => (typeof value === "string" ? value : "");
const listOf = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value)
    ? value.filter(
        (one): one is Record<string, unknown> =>
          typeof one === "object" && one !== null,
      )
    : [];

function lineOf(one: Record<string, unknown>): PageLine {
  return { ok: one.ok === true, text: text(one.text), body: text(one.body) };
}

function browserOnlyOf(value: unknown): Pick<Page, "browserOnly"> {
  const found = (["setup", "memory", "own-build"] as const).find(
    (one) => one === value,
  );
  return found ? { browserOnly: found } : {};
}

function read(value: unknown): Reviewed | null {
  const found = value as {
    page?: Record<string, unknown>;
    word?: unknown;
    say?: unknown;
  } | null;
  if (!found?.page) return null;
  const { page } = found;
  return {
    page: {
      title: text(page.title) || null,
      intro: text(page.intro),
      lines: listOf(page.lines).map(lineOf),
      after: text(page.after),
      ...browserOnlyOf(page.browserOnly),
    },
    word: VERDICTS.find((one) => one === found.word) ?? null,
    ...(text(found.say) ? { say: text(found.say) } : {}),
  };
}

// A line of an old proof list: why, how to try it and its pictures under it.
function oldLine(one: Record<string, unknown>): PageLine {
  const shots = listOf(one.screenshots).map(
    (shot) => `![${text(shot.name)}](${text(shot.url)})`,
  );
  return {
    ok: one.verdict === "proven",
    text: text(one.promise),
    body: [text(one.why), text(one.tryIt), ...shots]
      .filter(Boolean)
      .join("\n\n"),
  };
}

function oldPage(body: string): Reviewed | null {
  const proof = marked(PROOF, body) as { promises?: unknown } | null;
  const lines = proof
    ? listOf(proof.promises).map(oldLine)
    : ((marked(NOT_PROVEN, body) as unknown[] | null) ?? []).map((one) => ({
        ok: false,
        text: text(one),
        body: "",
      }));
  if (lines.length === 0) return null;
  return { page: { title: null, intro: "", lines, after: "" }, word: null };
}

export function reviewedOf(body: string): Reviewed | null {
  return read(marked(PAGE, body)) ?? oldPage(body);
}

// The last note that keeps a page: ready for review, or merged.
export function reviewedIn(thread: Thread): Reviewed | null {
  const note = thread.findLast((m) => {
    const kind = readNote(m.body);
    return kind === "review-ready" || (kind === "merged" && PAGE.test(m.body));
  });
  return note ? reviewedOf(note.body) : null;
}

// What a card shows of its last note: how much of its page is ticked, and
// Try it's word with its sentence.
export type Shown = { proven: Proven | null; verdict: TryWord | null };

export function shownOf(thread: Thread): Shown {
  const reviewed = reviewedIn(thread);
  return {
    proven: provenOf(reviewed?.page ?? null),
    verdict: reviewed?.word
      ? { word: reviewed.word, say: reviewed.say ?? "" }
      : null,
  };
}
