// What a ticket says on the team's board: Sieve's own words, how often it was
// heard and from where, the issues it came from and a hidden mark. What
// people said never goes there: a text that repeats it, or names a customer,
// is left out. A public issue's own words are public already, and a test's
// are a made-up persona's, not anybody's.

import type { KobbleSignal } from "@software-factory/core";

import { cardSource } from "./card-words.ts";
import { recurringLine } from "./recurring.ts";
import type { SortGroup } from "./sorter-helpers.ts";

// Marks an issue as Sieve's own ticket, so it is never read as a signal.
export const TICKET_MARK = "<!-- factory:sieve-ticket -->";

const GROUP = "group: ";
// GitHub's longest label.
const LABEL_MOST = 50;
export const groupLabel = (topic: string): string =>
  `${GROUP}${topic.replaceAll(",", " ")}`.slice(0, LABEL_MOST).trim();
export const isGroupLabel = (label: string): boolean => label.startsWith(GROUP);
export const topicOf = (label: string): string => label.slice(GROUP.length);

// This many words in a row are somebody's words, not a chance: fewer is how
// any two people describe the same button.
const RUN = 8;

const wordsIn = (text: string): string[] =>
  text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

export function repeats(text: string, signals: KobbleSignal[]): boolean {
  const hidden = signals.filter(
    (one) => one.source !== "backlog" && one.source !== "test",
  );
  if (hidden.some((one) => one.customer && text.includes(one.customer)))
    return true;
  const mine = ` ${wordsIn(text).join(" ")} `;
  return hidden.some((one) => {
    const said = wordsIn(one.text);
    return said.some(
      (_word, at) =>
        at + RUN <= said.length &&
        mine.includes(` ${said.slice(at, at + RUN).join(" ")} `),
    );
  });
}

export type Written = { title: string; body: string; group: string | null };

function heardLine(signals: KobbleSignal[]): string {
  const times = signals.length === 1 ? "time" : "times";
  const from = [...new Set(signals.map(cardSource))].join(", ");
  return `Heard ${String(signals.length)} ${times}: ${from}.`;
}

// The ticket for one of Sieve's things; null: even its title repeats what
// somebody said, so it stays on this computer.
export function ticketOf(
  group: Pick<SortGroup, "title" | "about" | "detail" | "topic" | "recurs">,
  signals: KobbleSignal[],
): Written | null {
  if (repeats(group.title, signals)) return null;
  const text = [group.detail, group.about].find(
    (one) => one !== "" && !repeats(one, signals),
  );
  const issues = signals.flatMap((one) =>
    one.issue ? [`#${String(one.issue.number)}`] : [],
  );
  return {
    title: group.title,
    body: [
      text ?? "",
      "---",
      heardLine(signals),
      recurringLine(group),
      ...(issues.length > 0 ? [`From: ${issues.join(", ")}`] : []),
      TICKET_MARK,
    ]
      .filter(Boolean)
      .join("\n\n"),
    group: group.topic ? groupLabel(group.topic) : null,
  };
}
