// A question asked with `ask`: the first paragraph is the question, the
// second says why, the rest is behind Read more; a numbered list, if there is
// one, is the ready answers, each with one short line, the asker's own pick
// first. Nothing else is read into it.

import type { Ask } from "./protocol.ts";

const ITEM = /^ {0,3}\d{1,2}[.)] +(.*)$/;
const HEADING = /^#{1,4} +/;

export const ASK_KINDS = ["decide", "need", "cant"] as const;
export type AskKind = (typeof ASK_KINDS)[number];

type Answer = Ask["answers"][number];

const paragraphs = (text: string) =>
  text
    .split(/\n[ \t]*\n/)
    .map((one) => one.trim())
    .filter(Boolean);

// The list's items, and the lines that are no part of it.
function listed(lines: string[]) {
  const from = lines.findIndex((line) => ITEM.test(line));
  if (from === -1) return { items: [], before: lines, after: [] };
  const items: string[][] = [];
  let at = from;
  for (; at < lines.length; at++) {
    const line = lines[at] ?? "";
    const item = ITEM.exec(line);
    if (item) items.push([item[1] ?? ""]);
    else if (line.trim() === "" || /^\s/.test(line)) items.at(-1)?.push(line);
    else break;
  }
  return { items, before: lines.slice(0, from), after: lines.slice(at) };
}

// "1. Name" with its line under it, or "1. Name: its line".
function answerOf([first = "", ...rest]: string[], at: number): Answer {
  const under = rest
    .map((line) => line.trim())
    .filter(Boolean)
    .join(" ");
  const split = under ? null : /^(.+?)(?:: | [–—-] )(.+)$/.exec(first);
  return {
    key: String.fromCharCode(65 + at),
    answer: (split?.[1] ?? first).replaceAll("**", "").trim(),
    means: (split?.[2] ?? under).trim(),
  };
}

export function readQuestion(text: string, kind: AskKind): Ask {
  const { items, before, after } = listed(text.trim().split(/\r?\n/));
  const [first = "", why = "", ...more] = paragraphs(before.join("\n"));
  const answers = items.map(answerOf);
  const rest = [...more, ...paragraphs(after.join("\n"))].join("\n\n");
  return {
    about: "",
    where: why,
    question: first.replace(HEADING, ""),
    answers,
    suggested: answers[0]?.key ?? null,
    kind,
    ...(rest ? { more: rest } : {}),
  };
}
