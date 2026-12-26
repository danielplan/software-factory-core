// What is said about building a prototype: its commit, why Doodle stopped
// and where its work is, when the team cannot open it, Doodle's last words,
// and what Doodle is told of the prototypes it builds and those that do not
// start.

import { type Running, runningName } from "@software-factory/core";

type Made = Running;

// Why Doodle's turn stopped, and where its work is.
export function stopped(
  error: string | undefined,
  branch: string,
  unshared: string | null,
): string {
  return [
    `Doodle stopped: ${error ?? "Claude Code stopped"}. What it did so far is on ${branch}.`,
    unshared,
  ]
    .filter(Boolean)
    .join(" ");
}

// What the board says of a prototype the team cannot open; none when it was
// pushed.
export function notShared(why: string | null): string | null {
  return why
    ? `Only on this computer: it could not be shared with the team (${why}).`
    : null;
}

// The kobold's last words: the last paragraph of its answer, whole when it
// fits, else cut where a line or a sentence ends, never inside a word or a
// bold pair.
export function lastWords(text: string, most = 1500): string {
  const paragraphs = text.trim().split(/\n\s*\n/);
  return cutCleanly((paragraphs.at(-1) ?? "").trim(), most);
}

function cutCleanly(text: string, most: number): string {
  if (text.length <= most) return text;
  const head = text.slice(0, most);
  const kept = head.slice(0, cutAt(head)).trimEnd();
  // A bold pair the cut opened and never closed would show its stars.
  const open = (kept.match(/\*\*/g) ?? []).length % 2 === 1;
  return `${open ? kept.slice(0, kept.lastIndexOf("**")).trimEnd() : kept} …`;
}

// Where to cut: at a line's end in the second half, else after a sentence,
// else at any line's end, else before the last word.
function cutAt(head: string): number {
  const line = head.lastIndexOf("\n");
  if (line > head.length / 2) return line;
  const sentence = Math.max(
    head.lastIndexOf(". "),
    head.lastIndexOf("! "),
    head.lastIndexOf("? "),
  );
  if (sentence > 0) return sentence + 1;
  if (line > 0) return line;
  const space = head.lastIndexOf(" ");
  return space > 0 ? space : head.length;
}

// The version's commit: which prototype, made or what was changed, and
// Doodle's last words.
export function commitWords(
  exploration: string,
  made: Made,
  change: string | undefined,
  answer: string,
): string {
  const title = change
    ? `Prototype ${made.key} of ${exploration}, changed: ${change}`
    : `Prototype ${made.key} of ${exploration}: ${runningName(made)}`;
  return [title, lastWords(answer)].filter(Boolean).join("\n\n");
}

// The line the kobold reads with its turn about the prototypes being made
// now, or nothing when none is.
export function makingNow(making: string[]): string[] {
  return making.length > 0
    ? ["", `(Prototypes you are building now: ${making.join("; ")}.)`]
    : [];
}

// The prototypes that do not start now, with what went wrong: Doodle says
// it in plain words and offers to fix it.
export function notStartingNow(troubles: string[]): string[] {
  return troubles.length > 0
    ? [
        "",
        `(Prototypes that do not start now, each with what its start printed:\n${troubles.join("\n\n")}\nWhen it matters for what the team asks, say in plain words what is wrong (no code, no log lines), and offer to fix it (prototype, start again, then build).)`,
      ]
    : [];
}

// What Doodle is told of the made-up data at each turn: where it writes it,
// or that the product's own demo makes it.
export function situationsNote(situations: {
  kind: "world" | "own";
  blank: boolean;
}): string {
  if (situations.kind === "own")
    return "(Made-up data: the app's own demo makes it, and you cannot change it.)";
  return situations.blank
    ? "(Made-up data: there is none yet. Before you run the app, write a few rows in the product's own tables with `run_app`, data.)"
    : "(Made-up data: there is some, in this exploration's world.json; change it with `run_app`, data.)";
}
